"""Exercise both direct R CLIs using only fictional external project inputs."""
import csv
from itertools import permutations
import json
import math
import os
from pathlib import Path
import shutil
import subprocess

import pytest


STAGE = Path(__file__).resolve().parents[2] / "skills/model/04_integrated_impacts"
HEALTH = STAGE / "health_impact_analysis"
INEQUALITY = STAGE / "exposure_inequality"
BURDEN_ENTRY = HEALTH / "scripts/run_burden_decomposition.R"
INEQUALITY_ENTRY = INEQUALITY / "scripts/run_exposure_inequality.R"


@pytest.fixture(scope="module")
def rscript():
    command = shutil.which("Rscript")
    if not command:
        pytest.skip("Rscript is unavailable")
    return command


def rproc(command, *arguments):
    env = {**os.environ, "LC_ALL": "C"}
    return subprocess.run([command, "--vanilla", *map(str, arguments)],
                          capture_output=True, text=True, encoding="utf-8", env=env, timeout=30)


def require_r(rscript, expression):
    process = rproc(rscript, "-e", "quit(status=if(" + expression + ") 0 else 1)")
    if process.returncode:
        pytest.skip("R dependencies are unavailable")


def csv_rows(path):
    with path.open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def write_csv(path, rows):
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def invoke(rscript, entry, root, config, execute=True, expected="complete"):
    path = root / "task.json"
    path.write_text(json.dumps(config, ensure_ascii=False), encoding="utf-8")
    args = ["--execute"] if execute else []
    process = rproc(rscript, entry, "--config", path, *args)
    if expected == "failed":
        assert process.returncode == 2, process.stdout + process.stderr
        assert json.loads(process.stderr)["status"] == "failed"
        assert not process.stdout and str(root) not in process.stderr
        return process
    assert process.returncode == 0, process.stderr
    assert json.loads(process.stdout)["status"] == expected
    return process


@pytest.fixture
def health_project(tmp_path, rscript):
    require_r(rscript, "all(vapply(c('data.table','fs','jsonlite','readxl','writexl'),"
                        "requireNamespace,logical(1),quietly=TRUE))")
    project = tmp_path / "health"
    created = rproc(rscript, HEALTH / "examples/make_burden_example.R", project)
    assert created.returncode == 0, created.stderr
    return project, json.loads((project / "task.json").read_text(encoding="utf-8"))


@pytest.fixture
def exposure_project(tmp_path, rscript):
    require_r(rscript, "capabilities('cairo') && "
                        "all(vapply(c('data.table','fs','jsonlite'),requireNamespace,logical(1),quietly=TRUE))")
    project = tmp_path / "inequality"
    shutil.copytree(INEQUALITY / "examples", project)
    config = json.loads((project / "task.json").read_text(encoding="utf-8"))
    config["project_root"] = str(project)
    return project, config


def test_burden_closes_against_independent_permutation_calculation(rscript, health_project):
    project, config = health_project
    out = project / config["output_dir"]
    files = [project / config[name] for name in ("exposure_csv", "population_csv", "mortality_csv")]
    originals = [path.read_bytes() for path in files]
    invoke(rscript, BURDEN_ENTRY, project, config, execute=False, expected="plan_only")
    assert not out.exists()
    invoke(rscript, BURDEN_ENTRY, project, config)

    start = [(100000, 0.5, 80 / 100000, 0.2), (100000, 0.5, 120 / 100000, 0.2)]
    end = [(150000, 1 / 3, 120 / 100000, 0.5), (150000, 2 / 3, 180 / 100000, 0.5)]
    expected = [0.0] * 4
    for ordering in permutations(range(4)):
        inputs = list(map(list, start))
        previous = sum(map(math.prod, inputs))
        for index in ordering:
            for state, final in zip(inputs, end):
                state[index] = final[index]
            current = sum(map(math.prod, inputs))
            expected[index] += (current - previous) / 24
            previous = current

    totals = csv_rows(out / "model-total.csv")
    assert {row["branch"] for row in totals} == {"LOW", "MEAN", "UP"}
    for row in totals:
        assert [float(row[key]) for key in ("burden_start", "burden_end", "change", "closure_error")] == pytest.approx(
            [20, 120, 100, 0], abs=1e-12)
        factors = ("population_scale", "population_structure", "mortality_rate", "exposure")
        assert [float(row[key]) for key in factors] == pytest.approx(expected)
    assert {row["location_id"] for row in csv_rows(out / "stratum-contributions.csv")} == {"001"}
    assert json.loads((out / "run-receipt.json").read_text())["factor_combinations"] == 16
    sealed = (out / "model-total.csv").read_bytes()
    invoke(rscript, BURDEN_ENTRY, project, config, expected="failed")
    assert (out / "model-total.csv").read_bytes() == sealed
    assert [path.read_bytes() for path in files] == originals


@pytest.mark.parametrize("case", ["identical", "exposure_only", "unmatched_population"])
def test_burden_factor_and_support_cases(rscript, health_project, case):
    project, config = health_project
    for filename, value_keys in (
        ("population.csv", ["population"]),
        ("mortality.csv", ["mortality_rate"]),
        ("exposure.csv", ["concentration"]),
    ):
        path = project / filename
        rows = csv_rows(path)
        early = [row for row in rows if row["year"] == "2020"]
        late = [row for row in rows if row["year"] == "2021"]
        for a, b in zip(early, late):
            if case != "exposure_only" or filename != "exposure.csv":
                b.update({key: a[key] for key in value_keys})
        if case == "unmatched_population" and filename == "population.csv":
            rows.pop()
        write_csv(path, rows)

    failure = case == "unmatched_population"
    process = invoke(rscript, BURDEN_ENTRY, project, config, expected="failed" if failure else "complete")
    out = project / config["output_dir"]
    if failure:
        assert "population_support_mismatch" in process.stderr
        assert not out.exists()
        return
    row = csv_rows(out / "model-total.csv")[0]
    expected = 0 if case == "identical" else 30
    assert float(row["change"]) == pytest.approx(expected, abs=1e-12)
    assert float(row["exposure"]) == pytest.approx(expected, abs=1e-12)
    assert [float(row[factor]) for factor in ("population_scale", "population_structure", "mortality_rate")] == [0] * 3


def test_exposure_gaps_ci_and_common_support(rscript, exposure_project):
    project, config = exposure_project
    out = project / config["output_dir"]
    invoke(rscript, INEQUALITY_ENTRY, project, config, execute=False, expected="plan_only")
    assert not out.exists()
    invoke(rscript, INEQUALITY_ENTRY, project, config)
    area = {(row["year"], row["source"]): row for row in csv_rows(out / "area-exposure.csv")}
    groups = {(row["year"], row["source"], row["group"]): row for row in csv_rows(out / "group-exposure.csv")}
    assert float(area["2020", "sector_a"]["population_weighted_exposure"]) == 5
    assert float(area["2020", "sector_a"]["concentration_index"]) == pytest.approx(-0.15)
    assert float(area["2020", "sector_b"]["concentration_index"]) == 0
    assert float(groups["2020", "sector_a", "1"]["edi"]) == pytest.approx(3 / 7)
    assert float(groups["2020", "sector_a", "2"]["edi"]) == pytest.approx(-1 / 7)
    assert float(groups["2020", "sector_b", "1"]["absolute_gap"]) == 0
    assert all(float(row["population_coverage"]) == pytest.approx(2 / 3)
               for row in csv_rows(out / "population-coverage.csv"))
    assert {row["grid_id"] for row in csv_rows(out / "group-assignments.csv")} == {"001", "002"}
    assert (out / "group-exposure-gaps.pdf").read_bytes().startswith(b"%PDF-")

    config["rank_order"] = "high_to_low"
    config["output_dir"] = "reverse"
    invoke(rscript, INEQUALITY_ENTRY, project, config)
    reverse = csv_rows(project / "reverse/area-exposure.csv")
    for row in reverse:
        original = area[row["year"], row["source"]]
        assert float(row["concentration_index"]) == pytest.approx(-float(original["concentration_index"]))

    config.update(group_basis="population", group_count=3, output_dir="population-groups", rank_order="low_to_high")
    invoke(rscript, INEQUALITY_ENTRY, project, config)
    groups = csv_rows(project / "population-groups/group-exposure.csv")
    assert all(row["population"] == "0" and row["edi"] == "NA" for row in groups if row["group"] == "3")


@pytest.mark.parametrize("case", ["ties", "annual_rank", "signed", "zero", "missing_roster", "duplicate_key"])
def test_exposure_rank_and_input_edge_cases(rscript, exposure_project, case):
    project, config = exposure_project
    path = project / ("grid.csv" if case in {"ties", "annual_rank", "missing_roster"} else "exposure.csv")
    rows = csv_rows(path)
    if case == "ties":
        for row in rows:
            row["rank_value"] = "10"
    elif case == "annual_rank":
        config.update(rank_mode="year_specific", group_reference_year=None)
        for row in rows:
            if row["year"] == "2021" and row["grid_id"] == "001":
                row["rank_value"] = "25"
    elif case == "signed":
        rows[0]["concentration"] = "-8"
    elif case == "zero":
        for row in rows:
            if row["concentration"] != "NA":
                row["concentration"] = "0"
    elif case == "missing_roster":
        rows.pop()
    else:
        rows.append(rows[0])
    write_csv(path, rows)

    failure = case in {"missing_roster", "duplicate_key"}
    invoke(rscript, INEQUALITY_ENTRY, project, config, expected="failed" if failure else "complete")
    out = project / config["output_dir"]
    if failure:
        assert not out.exists()
        return
    area = csv_rows(out / "area-exposure.csv")
    groups = csv_rows(out / "group-exposure.csv")
    if case == "ties":
        assert all(float(row["concentration_index"]) == 0 for row in area)
    elif case == "annual_rank":
        assignment = {row["year"]: row["group"] for row in csv_rows(out / "group-assignments.csv")
                      if row["grid_id"] == "001"}
        assert assignment == {"2020": "1", "2021": "2"}
    elif case == "signed":
        assert all(row["edi"] == "NA" for row in groups if row["year"] == "2020")
        assert any(row["absolute_gap"] != "NA" for row in groups if row["year"] == "2020")
        assert next(row for row in area if row["year"] == "2020" and row["source"] == "sector_a")[
            "concentration_index"] == "NA"
    else:
        assert all(row["edi"] == "NA" and float(row["absolute_gap"]) == 0 for row in groups)
        assert all(row["concentration_index"] == "NA" for row in area)
