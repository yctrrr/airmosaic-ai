"""Solve two fictional four-hour networks and prepare stage-02 inputs."""
import argparse
import json
from math import isfinite
from pathlib import Path

import highspy
import numpy as np
import pandas as pd
import pypsa


def validate(config):
    load = np.array(config["load_mw"], dtype=float)
    wind = np.array(config["wind_availability"], dtype=float)
    if load.shape != (4,) or wind.shape != (4,):
        raise ValueError("The example expects four one-hour load and availability values.")
    if not (np.isfinite(load).all() and np.all(load >= 0)
            and np.isfinite(wind).all() and np.all((wind >= 0) & (wind <= 1))):
        raise ValueError("Load must be finite and nonnegative; wind availability must be in [0, 1].")
    for name in ("wind_capacity_mw", "gas_plant_output_capacity_mw", "gas_cost_per_mwh_thermal"):
        if not isfinite(config[name]) or config[name] <= 0:
            raise ValueError(f"{name} must be positive and finite.")
    if not 0 < config["gas_efficiency"] <= 1:
        raise ValueError("Invalid gas conversion efficiency.")
    transmission = config["transmission_capacity_mw"]
    if set(transmission) != {"base", "expanded"} or any(not isfinite(x) for x in transmission.values()):
        raise ValueError("Set both fictional transmission limits.")
    if not 0 <= transmission["base"] <= transmission["expanded"]:
        raise ValueError("Use nonnegative, increasing transmission limits.")
    if not (isfinite(config["nox_uncontrolled_kg_per_gj"]) and config["nox_uncontrolled_kg_per_gj"] >= 0
            and 0 <= config["nox_removal_fraction"] <= 1):
        raise ValueError("Invalid fictional emission parameters.")
    if type(config["year"]) is not int or not 1900 <= config["year"] <= 2200:
        raise ValueError("Enter a valid integer year.")
    return load, wind


def solve(config, load, wind, transfer_limit):
    network = pypsa.Network()
    network.set_snapshots(pd.date_range(f"{config['year']}-01-01", periods=4, freq="h"))
    for carrier in ("electricity", "gas", "wind", "transmission", "gas_turbine"):
        network.add("Carrier", carrier)
    for name, carrier in (("toy_west", "electricity"), ("toy_east", "electricity"), ("gas", "gas")):
        network.add("Bus", name, carrier=carrier)
    efficiency = config["gas_efficiency"]
    thermal_capacity = config["gas_plant_output_capacity_mw"] / efficiency
    network.add("Load", "demand", bus="toy_east", carrier="electricity", p_set=load)
    network.add("Generator", "wind", bus="toy_west", carrier="wind",
                p_nom=config["wind_capacity_mw"], p_max_pu=wind)
    network.add("Generator", "gas_supply", bus="gas", carrier="gas", p_nom=thermal_capacity,
                marginal_cost=config["gas_cost_per_mwh_thermal"])
    network.add("Link", "gas_plant", bus0="gas", bus1="toy_east", carrier="gas_turbine",
                p_nom=thermal_capacity, efficiency=efficiency)
    network.add("Link", "west_to_east", bus0="toy_west", bus1="toy_east", carrier="transmission",
                p_nom=transfer_limit, efficiency=1)
    status, condition = network.optimize(solver_name="highs", threads=1, log_to_console=False)
    if (status, condition) != ("ok", "optimal"):
        raise RuntimeError(f"Expected an optimal solve, got {status}, {condition}.")

    p0, p1 = network.links_t.p0, network.links_t.p1
    dispatch = pd.DataFrame({
        "snapshot": network.snapshots,
        "duration_h": 1.0,
        "load_mw_electric": load,
        "wind_mw_electric": network.generators_t.p["wind"].to_numpy(),
        "west_to_east_sent_mw": p0["west_to_east"].to_numpy(),
        "west_to_east_received_mw": -p1["west_to_east"].to_numpy(),
        "gas_mw_thermal": p0["gas_plant"].to_numpy(),
        "gas_mw_electric": -p1["gas_plant"].to_numpy(),
    })
    expected_wind = np.minimum(np.minimum(load, config["wind_capacity_mw"] * wind), transfer_limit)
    # Independent checks for the four-hour network, which has no storage or losses.
    checks = {
        "wind_merit_order": dispatch.wind_mw_electric - expected_wind,
        "west_bus_balance": dispatch.wind_mw_electric - dispatch.west_to_east_sent_mw,
        "transmission_balance": dispatch.west_to_east_sent_mw - dispatch.west_to_east_received_mw,
        "east_bus_balance": dispatch.west_to_east_received_mw + dispatch.gas_mw_electric - load,
        "fuel_bus_balance": network.generators_t.p["gas_supply"].to_numpy() - dispatch.gas_mw_thermal,
        "gas_conversion": dispatch.gas_mw_thermal * efficiency - dispatch.gas_mw_electric,
    }
    errors = {name: float(np.max(np.abs(value))) for name, value in checks.items()}
    if any(not isfinite(error) or error > 1e-7 for error in errors.values()):
        raise RuntimeError(f"Physical check failed: {errors}")
    return network, dispatch, errors


def inventory_input(config, case, amount_gj):
    activity_id = f"{case}_toy_gas_power"
    basis = "toy_natural_gas_gj_lhv"
    keys = {"activity_id": activity_id, "technology_id": "toy_gas_turbine"}
    return {
        "schema_version": 1,
        "dataset_kind": "synthetic",
        "inventory_id": f"{case}_toy_power",
        "pollutants": ["NOx"],
        "activities": [{
            "activity_id": activity_id, "region": "toy_east", "year": config["year"],
            "sector": "power", "process": "fuel_combustion", "amount": amount_gj, "unit": "GJ",
            "activity_basis": basis, "source_ref": "synthetic_pypsa_four_hour_gas_input",
        }],
        "technologies": [{**keys, "activity_share": 1, "source_ref": "synthetic_single_technology"}],
        "factors": [{
            **keys, "pollutant": "NOx", "value": config["nox_uncontrolled_kg_per_gj"],
            "mass_unit": "kg", "activity_unit": "GJ", "activity_basis": basis, "control_basis": "uncontrolled",
            "source_ref": "synthetic_nox_factor",
        }],
        "control_routes": [{
            **keys, "pollutant": "NOx", "route_id": "toy_control", "route_share": 1,
            "operating_fraction": 1, "capture_fraction": 1, "removal_efficiency": config["nox_removal_fraction"],
            "source_ref": "synthetic_control_route",
        }],
    }


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2, allow_nan=False) + "\n", encoding="utf-8")


def run(config_path, output_dir):
    config = json.loads(config_path.read_text(encoding="utf-8"))
    load, wind = validate(config)
    output = output_dir.resolve()
    if any((parent / ".git").exists() for parent in (output, *output.parents)):
        raise ValueError("Choose a fresh output directory outside Git.")
    output.mkdir(exist_ok=False)

    summaries, all_errors = [], {}
    for case, limit in config["transmission_capacity_mw"].items():
        network, dispatch, all_errors[case] = solve(config, load, wind, limit)
        weights = dispatch.duration_h
        totals = {column: float((dispatch[column] * weights).sum()) for column in (
            "load_mw_electric", "wind_mw_electric", "gas_mw_electric", "gas_mw_thermal",
        )}
        fuel_gj = totals["gas_mw_thermal"] * 3.6
        expected_cost = totals["gas_mw_thermal"] * config["gas_cost_per_mwh_thermal"]
        if not np.isclose(network.objective, expected_cost, rtol=0, atol=1e-7):
            raise RuntimeError("The reported objective differs from recomputed fuel cost.")
        summaries.append({
            "scenario": case, "region": "toy_east", "year": config["year"], "hours": float(weights.sum()),
            "transmission_limit_mw": limit, "load_mwh_electric": totals["load_mw_electric"],
            "wind_mwh_electric": totals["wind_mw_electric"], "gas_mwh_electric": totals["gas_mw_electric"],
            "gas_mwh_thermal": totals["gas_mw_thermal"], "gas_fuel_gj_lhv": fuel_gj,
            "dispatch_cost_toy_currency": float(network.objective),
        })
        dispatch.to_csv(output / f"{case}-dispatch.csv", index=False)
        network.export_to_netcdf(output / f"{case}-network.nc")
        write_json(output / f"{case}-inventory-input.json", inventory_input(config, case, fuel_gj))

    pd.DataFrame(summaries).to_csv(output / "scenario-summary.csv", index=False)
    write_json(output / "run-receipt.json", {
        "status": "complete", "scope": "synthetic_four_hours_no_annual_scaling",
        "pypsa_version": pypsa.__version__, "highs_version": highspy.Highs().version(),
        "max_abs_residuals_mw": all_errors,
    })


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()
    run(args.config, args.output_dir)
