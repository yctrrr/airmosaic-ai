---
name: pypsa
description: Configure and solve a small PyPSA electricity network, check dispatch and fuel flows, and prepare combustion activity for a downstream emission inventory.
compatibility: "Direct Python; tiny case tested with Python 3.12, PyPSA 1.2.4 and HiGHS 1.16.0"
metadata:
  version: "1.0.0"
---

# Build and run a PyPSA network

<!-- README-I18N:START -->

**English** | [中文](SKILL_ZH.md)

<!-- README-I18N:END -->

Use this skill for a transparent network model with explicit buses, dispatch and optional investment. For the regional data and workflow use [PyPSA-China](../pypsa-china/SKILL.md). The [energy system method](../../../../methods/01_socioeconomic_natural_change/energy_system_models.md) covers comparison and inventory conventions.

## Obtain and configure inputs

| Input | Where to obtain it and what to check |
|---|---|
| Weather and renewable availability | Retrieve the authorized time and area range from [Copernicus ERA5](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels). Apply [atlite](https://atlite.readthedocs.io/) resource and technology assumptions to obtain wind and solar availability, and record weather year, turbine/PV configuration, land eligibility and conversion. |
| Installed assets and topology | Obtain plant vintages and locations from the [Global Integrated Power Tracker](https://globalenergymonitor.org/projects/global-integrated-power-tracker/download-data/) and check coverage and licence. Use published grid topology and link limits, with [OpenStreetMap](https://www.openstreetmap.org/copyright) geometry as one possible starting point. Verify transfer limits independently of line geometry. |
| Demand, technology and costs | Use published load by node and hour. Match annual fuel and electricity to an [energy balance](../../../../methods/01_socioeconomic_natural_change/energy_balance.md). For generic cost assumptions inspect [PyPSA technology-data](https://github.com/PyPSA/technology-data) and adapt the units, price year, regional costs, lifetime and efficiencies. |

Build a `Network`; set snapshots and their represented hours; define carrier and bus IDs; assign demand MW to `Load`; set `Generator` capacity in MW and availability as `p_max_pu`. Use `Line` for lines with electrical parameters or `Link` for controllable transfer and conversion. Set the initial capacity, expansion switch, upper bounds and costs explicitly. In an illustrative custom case use `n.optimize(solver_name="highs")` and review status and termination condition before exporting a solved network.

## Run the fictional example

Use an isolated Python environment and a fresh external output directory whose parent exists. The tested dependency versions are shown below. The [example configuration](examples/two_node.synthetic.json) defines four one-hour load and wind values, installed power, two transfer limits, gas efficiency, and fictional fuel cost and NOₓ parameters. The [Python model](scripts/run_two_node_example.py) builds and solves both networks.

```sh
python -m pip install "pypsa==1.2.4" "highspy==1.16.0"
python skills/model/01_socioeconomic_natural_change/pypsa/scripts/run_two_node_example.py --config skills/model/01_socioeconomic_natural_change/pypsa/examples/two_node.synthetic.json --output-dir "<external-run>/pypsa"
```

The output contains both solved NetCDF networks, hourly dispatch, a scenario summary, balance checks and inventory inputs. The 20→40 MW transfer change shifts wind from 60→110 MWh, gas generation from 140→90 MWh and gas fuel from 1,008→648 GJ in the four hours. These values verify the toy calculation on PyPSA/HiGHS.

## Extract and hand off

For offline inspection with the tested PyPSA version, set `pypsa.options.set_option("general.allow_network_requests", False)` before opening a solved file with `pypsa.Network(path)`. This disables PyPSA's GitHub release check on import. Use `generators_t.p` for generator dispatch, `links_t.p0` for a fuel-withdrawal port and `-links_t.p1` for the electricity supplied by its conversion link. Verify signs and carriers on every relevant port. Multiply MW by represented hours for MWh; audit the time weighting used by reported statistics and the objective separately. Capacity in MW is a stock.

For this case the JSON inputs already match the [stage-02 calculator](../../02_emission_inventory/emission-inventory-methods/SKILL.md). Create the external inventory output root before running this command. Use distinct run names for the two scenarios and check the dry-run before executing.

```sh
python skills/model/02_emission_inventory/emission-inventory-methods/scripts/calculate_inventory.py --input-root "<external-run>/pypsa" --input-json base-inventory-input.json --output-root "<external-run>/inventory" --dry-run
python skills/model/02_emission_inventory/emission-inventory-methods/scripts/calculate_inventory.py --input-root "<external-run>/pypsa" --input-json base-inventory-input.json --output-root "<external-run>/inventory" --run-name base
```

Repeat with `expanded-inventory-input.json` and `expanded`. The synthetic residual NOₓ totals are 50.4 and 32.4 kg respectively. For another model, prepare activity, technology, factor and control tables using the scientific method and document the regional and technology mapping. Real data require authorization and separate validation. The example runs locally after dependency setup and uses no external data. It has no registered run-tool or MCP adapter.
