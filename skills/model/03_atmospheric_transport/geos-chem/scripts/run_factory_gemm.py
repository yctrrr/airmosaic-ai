"""Prepare or run the three-hour v35l factory GEMM benchmark in external storage."""
import argparse
import csv
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import time

from configure_run import STATIC, update
from gc_paths import digest, sandbox_root, save_new, within
from prepare_v35l import FACTORY_RESOURCES

POLLUTANTS = {1: "SO2", 2: "NOx", 3: "BC", 4: "OC"}
CHECK_PAIRS = ((1, 1, 10), (1, 2, 10), (1, 3, 10), (1, 4, 10),
               (1, 0, 10), (1, 0, 3), (2, 0, 10), (3, 0, 10))
CASES = {"baseline": (0, 0, 0.)}
for factory, pollutant, percent in CHECK_PAIRS:
    name = f"f{factory}_{POLLUTANTS.get(pollutant, 'all')}_{percent}"
    CASES[name + "_up"] = (factory, pollutant, percent / 100)
    CASES[name + "_down"] = (factory, pollutant, -percent / 100)

ROOT = Path(__file__).resolve().parents[5]
MARKERS = ("FACTORY_FORWARD", "FACTORY_REVERSE", "FACTORY_GRAD", "HEALTH_FWD",
           "HEALTH_REV", "HEALTH_J_FORWARD", "HEALTH_J_REVERSE")
FEEDBACK_MODES = {"off": 0, "photolysis": 1, "heterogeneous": 2, "both": 3}
BENCHMARK = {"start_utc": "2026-10-26T03:00:00Z", "end_utc": "2026-10-26T06:00:00Z",
             "control_tracer": 1, "response_tracer": 2}
SEED_FILES = (*STATIC, "input.geos", "input.gcadj")
RESTART = "restart.output.component.2026102606"


def load_schedule(work):
    with (work/"inputs/factory_emissions.csv").open(encoding="ascii", newline="") as stream:
        return list(csv.DictReader(stream))


def prepare_health(root, work, lookup, execute):
    work = within(root, work)
    if work.exists():
        raise ValueError("fresh_factory_work_directory_required")
    lookup = Path(lookup).expanduser().resolve(strict=True)
    if not (lookup/"GEMM_lookup.xlsx").is_file():
        raise ValueError("GEMM_lookup.xlsx_required")
    if not execute:
        return {"status": "plan_only", "stage": "prepare", "model_executed": False}
    inputs = work/"inputs"
    inputs.mkdir(parents=True)
    for name in ("factory_emissions.csv", "cells.csv"):
        shutil.copyfile(FACTORY_RESOURCES/name, inputs/name)
    subprocess.run(["Rscript", str(Path(__file__).with_name("factory_gemm_health.R")),
                    "prepare", str(ROOT), str(lookup), str(work)], check=True, timeout=180)
    hashes = {path.name: digest(path) for path in sorted(inputs.iterdir())}
    save_new(work/"factory-inputs.json", {"files": hashes, "lookup_sha256": digest(lookup/"GEMM_lookup.xlsx")})
    return {"status": "prepared", "stage": "prepare", "model_executed": False}


def load_seed(root, prepared):
    receipt = json.loads((prepared/"configuration-receipt.json").read_text(encoding="utf-8"))
    settings = receipt["settings"]
    if (receipt["model"] != "adjoint" or receipt["mode"] != "prepared"
        or any(settings.get(key) != value for key, value in BENCHMARK.items())):
        raise ValueError("prepared_three_hour_adjoint_benchmark_required")
    files = {item["path"]: item["sha256"] for item in receipt["files"]}
    seed = []
    for name in SEED_FILES:
        path = within(root, prepared/"step_0p1"/name, must_exist=True)
        if digest(path) != files.get("step_0p1/" + name):
            raise ValueError("prepared_seed_changed:" + name)
        seed.append(path)
    return dict(zip(SEED_FILES, seed))


def setup(case, name, seed, schedule, objective):
    case.mkdir()
    for directory in ("OptData", "adjtmp", "diagadj", "TMP"):
        (case/directory).mkdir()
    for filename, source in seed.items():
        shutil.copyfile(source, case/filename)
    config = case/"input.gcadj"
    text = config.read_text(encoding="utf-8")
    for key, value in {
        "=> global finite diff FD_GLOB": "F",
        "Limit number of observations?": "T",
        "=>  Forcing time till": "20261026 050000",
    }.items():
        text = update(text, key, value)
    config.write_text(text, encoding="utf-8", newline="\n")
    (case/"ITER").write_text(("1" if name == "baseline" else "0")+"\n1\n",
                             encoding="ascii", newline="\n")
    shutil.copyfile(objective, case/"objective.dat")
    factory, pollutant, change = CASES[name]
    with (case/"factory_emissions.dat").open("x", encoding="ascii", newline="\n") as stream:
        print(len(schedule), len({x["factory"] for x in schedule}), file=stream)
        for row in schedule:
            keys = ("time_hhmmss","factory","pollutant","tracer","i","j","l")
            applies = int(row["factory"]) == factory and (pollutant == 0 or int(row["pollutant"]) == pollutant)
            mass = float(row["base_mass_kg"]) * (1 + change if applies else 1)
            print(*(row[key] for key in keys), format(mass,".17g"), file=stream)


def read_diagnostics(path):
    records, feedback = [], []
    with path.open(encoding="utf-8", errors="replace") as stream:
        for line in stream:
            key = line.lstrip().split(maxsplit=1)[0] if line.strip() else ""
            if key in MARKERS:
                records.append(line.strip())
            elif key == "AERO_FEEDBACK_VJP":
                fields = line.split()
                while len(fields) < 7:
                    continuation = next(stream, "").split()
                    if not continuation:
                        raise ValueError("incomplete_native_feedback_marker")
                    fields.extend(continuation)
                if len(fields) != 7:
                    raise ValueError("invalid_native_feedback_marker")
                feedback.append(fields)
    return records, feedback


def run_case(work, binary, seed, name, schedule, feedback_mode, feedback_step, seconds):
    case = work/"native"/name
    setup(case, name, seed, schedule, work/"inputs/objective.dat")
    mode = feedback_mode if name == "baseline" else 0
    if mode:
        (case/"aerosol_feedback.dat").write_text(f"{mode} {feedback_step}\n",
                                                 encoding="ascii", newline="\n")
    started = time.monotonic()
    exit_code, timed_out = None, False
    env = dict(os.environ, OMP_NUM_THREADS="4", OPENBLAS_NUM_THREADS="1", MKL_NUM_THREADS="1")
    log = case/"model.log"
    with log.open("xb") as stream:
        try:
            exit_code = subprocess.run([str(binary)], cwd=case, stdout=stream,
                                       stderr=subprocess.STDOUT, timeout=seconds, env=env).returncode
        except subprocess.TimeoutExpired:
            timed_out = True
    records, feedback = read_diagnostics(log)
    counts = {key: sum(line.startswith(key+" ") for line in records) for key in MARKERS}
    expected = ([len(schedule),len(schedule),12,4,4,1,1] if name == "baseline"
                else [len(schedule),0,0,4,0,1,0])
    checked = not feedback if not mode else (
        len(feedback) == 3 and {int(row[1]) for row in feedback} == {30000,40000,50000}
        and all(int(row[2]) == mode and math.isfinite(float(row[5]))
                and 0 <= float(row[5]) <= 1e-10 and math.isfinite(float(row[6])) for row in feedback))
    restart = (case/RESTART).is_file() and (case/RESTART).stat().st_size > 0
    complete = exit_code == 0 and restart and list(counts.values()) == expected and checked
    (case/"diagnostics.log").write_text("\n".join(records)+"\n",encoding="ascii")
    (case/"feedback.log").write_text("\n".join(" ".join(row) for row in feedback)+"\n",encoding="ascii")
    save_new(case/"run.json", dict(case=name, perturbation=CASES[name], exit_code=exit_code,
             timed_out=timed_out, elapsed_seconds=time.monotonic()-started, restart=restart,
             markers=counts, feedback_mode=mode, feedback_step=feedback_step if mode else None,
             complete=complete))
    if not complete:
        raise RuntimeError("factory_case_incomplete:" + name)


def run(root, work, binary, prepared, names, mode, step, seconds, execute):
    work = within(root, work, must_exist=True)
    prepared = within(root, prepared, must_exist=True)
    binary = within(root, binary, must_exist=True)
    if not binary.is_file():
        raise ValueError("factory_binary_required")
    profile = json.loads((binary.parent/"profile-receipt.json").read_text(encoding="utf-8"))
    if profile["mode"] != "prepared" or not profile["profile"].endswith("+factory-gemm"):
        raise ValueError("prepared_factory_gemm_binary_required")
    if (work/"native").exists() or (work/"native").is_symlink():
        raise ValueError("fresh_native_directory_required")
    receipt = json.loads((work/"factory-inputs.json").read_text(encoding="utf-8"))
    for filename in ("objective.dat", "factory_emissions.csv", "cells.csv","population.csv","mortality.csv"):
        if digest(within(root, work/"inputs"/filename, must_exist=True)) != receipt["files"][filename]:
            raise ValueError("factory_input_changed:" + filename)
    seed = load_seed(root, prepared)
    if not math.isfinite(step) or not 0 < step < 0.1 or not 1 <= seconds <= 480:
        raise ValueError("invalid_feedback_step_or_case_time")
    result = {"status": "plan_only", "stage": "run", "cases": names,
              "feedback_mode": mode, "feedback_step": step, "model_executed": False}
    if not execute:
        return result
    (work/"native").mkdir()
    schedule = load_schedule(work)
    if len(schedule) != 54:
        raise ValueError("expected_54_benchmark_injections")
    for name in names:
        run_case(work, binary, seed, name, schedule, FEEDBACK_MODES[mode], step, seconds)
    result.update(status="completed", model_executed=True)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="stage", required=True)
    prep = sub.add_parser("prepare")
    prep.add_argument("--lookup-dir", required=True)
    simulation = sub.add_parser("run")
    simulation.add_argument("--binary", required=True)
    simulation.add_argument("--prepared", required=True)
    simulation.add_argument("--case", action="append", choices=CASES)
    simulation.add_argument("--feedback", choices=FEEDBACK_MODES, default="both")
    simulation.add_argument("--feedback-step", type=float, default=0.001)
    simulation.add_argument("--case-seconds", type=int, default=480)
    for command in (prep, simulation):
        command.add_argument("--root", required=True)
        command.add_argument("--work", required=True)
        command.add_argument("--execute", action="store_true")
    args = parser.parse_args()
    root = sandbox_root(args.root)
    if args.stage == "prepare":
        result = prepare_health(root, args.work, args.lookup_dir, args.execute)
    else:
        result = run(root,args.work,args.binary,args.prepared,
                     list(dict.fromkeys(args.case or CASES)),args.feedback,
                     args.feedback_step,args.case_seconds,args.execute)
    print(json.dumps(result, allow_nan=False))


if __name__ == "__main__":
    main()
