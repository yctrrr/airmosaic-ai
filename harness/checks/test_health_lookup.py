"""Run isolated R health cases on temporary synthetic workbooks and CSVs."""
import json
from pathlib import Path
import shutil
import subprocess

import pytest

ROOT = Path(__file__).resolve().parents[2]
SCRIPTS = ROOT / "skills/model/04_integrated_impacts/health_impact_analysis/scripts"


def test_r_lookup_and_health_cases(tmp_path):
    rscript = shutil.which("Rscript")
    if not rscript:
        pytest.skip("Explicit R runtime unavailable")
    packages = subprocess.run(
        [rscript, "--vanilla", "-e",
         "quit(status=if(all(vapply(c('data.table','readxl','jsonlite','fs','writexl'), requireNamespace, logical(1), quietly=TRUE))) 0 else 1)"],
        capture_output=True, text=True, timeout=30,
    )
    if packages.returncode:
        pytest.skip("R health test dependencies unavailable")
    result = subprocess.run(
        [rscript, "--vanilla", str(ROOT / "harness/checks/health_lookup_cases.R"), str(SCRIPTS), str(tmp_path / "health")],
        capture_output=True, text=True, timeout=90,
    )
    assert result.returncode == 0, result.stdout + result.stderr
    report = json.loads(result.stdout.splitlines()[-1])
    assert report["passed"] >= 40 and report["failed"] == 0
    assert report["original_data_read"] is False
    # Exercise the actual process boundary, including stderr and exit status.
    config = tmp_path / "health/parser_failure.json"
    failed = subprocess.run(
        [rscript, "--vanilla", str(SCRIPTS / "run_health_impact.R"),
         "--config", str(config), "--execute"],
        capture_output=True, text=True, timeout=30,
    )
    assert failed.returncode == 2
    assert "health_input_or_execution_failed" in failed.stderr
    assert "SYNTHETIC_PRIVATE" not in failed.stdout + failed.stderr
    assert str(tmp_path) not in failed.stdout + failed.stderr
    assert not (tmp_path / "health/parser_failure").exists()
