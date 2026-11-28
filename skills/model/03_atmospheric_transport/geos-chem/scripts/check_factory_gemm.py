"""Check the native emission transpose and centered differences using separate R objectives."""
import argparse
import csv
from collections import defaultdict
import json
from math import isclose, isfinite
from pathlib import Path
import subprocess

from gc_paths import digest, sandbox_root, within
from run_factory_gemm import CASES, CHECK_PAIRS, POLLUTANTS, ROOT, load_schedule

FACTORIES = {1:"A", 2:"B", 3:"C"}
ABS_LIMIT = .02
REL_LIMIT = .05

def rows(path):
    with path.open(newline="") as stream:
        return list(csv.DictReader(stream))

def write_rows(path, records):
    with path.open("x",newline="",encoding="ascii") as stream:
        writer=csv.DictWriter(stream,fieldnames=list(records[0]))
        writer.writeheader()
        writer.writerows(records)

def read_markers(path):
    markers=defaultdict(list)
    for line in path.read_text().splitlines():
        marker,*values=line.split()
        markers[marker].append(values)
    return markers

def one(values):
    value,=values
    return value

def collect(work):
    locations={(int(row["i"]),int(row["j"])):row
               for row in rows(work/"inputs/cells.csv")}
    schedule=load_schedule(work)
    states, grads, injection_gradients = [], [], []
    forward_count, reverse_count, max_obj_diff = 0, 0, 0.
    for case,(plant,pollutant,change) in CASES.items():
        directory=work/"native"/case
        native=json.loads((directory/"run.json").read_text())
        assert native["complete"] and native["perturbation"]==[plant,pollutant,change]
        if case == "baseline":
            feedback_mode = native["feedback_mode"]
            feedback_step = native["feedback_step"]
        marks=read_markers(directory/"diagnostics.log")
        case_states={}
        for entry in marks["HEALTH_FWD"]:
            i,j=map(int,entry[:2])
            c,deaths,slope,volume,so4,nit,nh4,bcpi,bcpo,ocpi,ocpo=map(float,entry[2:])
            cell=locations[(i,j)]
            expected=float(cell["pm_background"])+1e9*(so4+nit+nh4+bcpi+bcpo+
                                                      1.8*(ocpi+ocpo))/volume
            assert all(map(isfinite,(c,deaths,slope,volume,expected))) and volume>0
            assert isclose(c,expected,abs_tol=1e-11)
            assert (i,j) not in case_states
            case_states[i,j]=deaths
            states.append(dict(case=case,location_id=cell["location_id"],
                concentration=c,native_mortality=deaths,dJ_dC=slope,volume_m3=volume,
                SO4_kg=so4,NIT_kg=nit,NH4_kg=nh4,BCPI_kg=bcpi,BCPO_kg=bcpo,
                OCPI_kg=ocpi,OCPO_kg=ocpo))
        assert set(case_states)==set(locations)
        objective=float(one(one(marks["HEALTH_J_FORWARD"])))
        assert isclose(sum(case_states.values()),objective,abs_tol=1e-9)
        forward = {int(entry[0]):entry[1:] for entry in marks["FACTORY_FORWARD"]}
        assert len(forward)==len(marks["FACTORY_FORWARD"])==len(schedule)
        for k,row in enumerate(schedule,1):
            fields=("time_hhmmss","factory","pollutant","tracer","i","j","l")
            assert list(map(int,forward[k][:-1]))==[int(row[field]) for field in fields]
            f,p=int(row["factory"]),int(row["pollutant"])
            changed = f == plant and (pollutant == 0 or p == pollutant)
            factor = 1 + change if changed else 1
            assert isclose(float(forward[k][-1]),factor*float(row["base_mass_kg"]),
                           rel_tol=1e-12)
        forward_count+=1
        if case=="baseline":
            reverse_count+=1
            reverse={int(entry[0]):entry[1:] for entry in marks["FACTORY_REVERSE"]}
            assert len(reverse)==len(marks["FACTORY_REVERSE"])==len(schedule)
            accumulated=defaultdict(float)
            masses=defaultdict(float)
            for k,entry in reverse.items():
                assert entry[:-1]==forward[k],(k,entry,forward[k])
                f,p=map(int,entry[1:3])
                mass,grad=map(float,entry[-2:])
                assert isfinite(grad)
                accumulated[f,p]+=mass*grad
                masses[f,p]+=mass
                time,_,_,tr,i,j,l=map(int,entry[:7])
                injection_gradients.append(dict(record=k,time_hhmmss=time,
                    factory=FACTORIES[f],pollutant=POLLUTANTS[p],tracer_id=tr,
                    i=i,j=j,l=l,mass_kg=mass,dJ_dkg_at_injection=grad,
                    dJ_dscale_increment=mass*grad))
            emitted=set()
            for row in marks["FACTORY_GRAD"]:
                f,p=map(int,row[:2]); value=float(row[2])
                assert (f,p) not in emitted
                emitted.add((f,p))
                assert isclose(value,accumulated[f,p],abs_tol=1e-9)
                grads.append(dict(factory=FACTORIES[f],pollutant=POLLUTANTS[p],
                    baseline_mass_kg=masses[f,p],dJ_dscale=value,
                    response_for_10pct_reduction=value*.1))
            assert emitted=={(f,p) for f in FACTORIES for p in POLLUTANTS}
            assert {tuple(entry[:2]) for entry in marks["HEALTH_REV"]}=={
                tuple(entry[:2]) for entry in marks["HEALTH_FWD"]}
            end=float(one(one(marks["HEALTH_J_REVERSE"])))
            max_obj_diff=abs(end-objective)
            assert max_obj_diff<=1e-8
            assert all(abs(float(row[3])-case_states[tuple(map(int,row[:2]))])<=1e-8
                       for row in marks["HEALTH_REV"])
        else:
            assert not any(marks[key] for key in
                ("FACTORY_REVERSE","FACTORY_GRAD","HEALTH_REV","HEALTH_J_REVERSE"))
    assert forward_count==len(CASES) and reverse_count==1
    out=work/"evaluation"
    out.mkdir()
    write_rows(out/"native_terminal.csv",states)
    write_rows(out/"factory_gradients.csv",grads)
    write_rows(out/"injection_gradients.csv",injection_gradients)
    with (out/"native_verification.json").open("x") as f:
        json.dump(dict(forwards=forward_count,reverse_integrations=reverse_count,
            feedback_mode=feedback_mode,feedback_step=feedback_step,
            matched_forward_reverse_records=len(schedule),factory_species_gradients=len(grads),
            baseline_forward_vs_reverse_cost_abs_error=max_obj_diff),f,indent=2)

def compare(work):
    out=work/"evaluation"
    native=json.loads((out/"native_verification.json").read_text())
    grid=rows(out/"native_terminal.csv")
    mortality={(row["case"],row["location_id"]):float(row["attributable_scenario"])
               for row in rows(out/"r_mortality.csv")}
    totals={case:sum(value for (label,_),value in mortality.items() if label==case)
            for case in CASES}
    assert len(mortality)==len(grid)
    base_vs_r=max(abs(mortality[row["case"],row["location_id"]]
                      -float(row["native_mortality"])) for row in grid)
    r_slope={row["location_id"]:float(row["r_dJ_dC"])
             for row in rows(out/"r_risk_slope.csv")}
    risk_slope_error=max(abs(r_slope[row["location_id"]]-float(row["dJ_dC"]))
             for row in grid if row["case"]=="baseline")
    grad={(row["factory"],row["pollutant"]):float(row["dJ_dscale"])
          for row in rows(out/"factory_gradients.csv")}
    comparisons=[]
    for factory,poll,percent in CHECK_PAIRS:
        label=FACTORIES[factory]
        species=POLLUTANTS.get(poll,"all")
        prefix="f{}_{}_{}".format(factory,species,percent)
        up,down=totals[prefix+"_up"],totals[prefix+"_down"]
        estimated=(up-down)/(2*percent/100)
        predicted=grad[label,species] if poll else sum(
            grad[label,name] for name in POLLUTANTS.values())
        absolute=abs(predicted-estimated)
        relative=absolute/abs(estimated) if abs(estimated)>0 else None
        passed=absolute<=max(ABS_LIMIT,REL_LIMIT*abs(estimated))
        comparisons.append(dict(factory=label,pollutant=species,step=percent/100,
            adjoint=predicted,central_R_fd=estimated,abs_error=absolute,
            rel_error=relative,passed=passed))
    write_rows(out/"finite_difference_comparison.csv",comparisons)
    cases=[dict(case=name,death_objective=value,
                difference_from_baseline=value-totals["baseline"])
           for name,value in totals.items()]
    write_rows(out/"case_objectives.csv",cases)
    summary=dict(native,scientific_acceptance=False,forward_vs_R_max_deaths_abs_error=base_vs_r,
        native_vs_R_gradient_risk_max_abs_error=risk_slope_error,
        numerical_acceptance=bool(base_vs_r<=1e-8 and risk_slope_error<=1e-4
            and all(row["passed"] for row in comparisons)),
        comparisons=comparisons)
    with (out/"verification.json").open("x",encoding="ascii") as f:
        json.dump(summary,f,indent=2,allow_nan=False)
    print(json.dumps(summary,indent=2,allow_nan=False))
    if not summary["numerical_acceptance"]:
        raise SystemExit(2)


def verify(work, lookup):
    receipt = json.loads((work/"factory-inputs.json").read_text(encoding="utf-8"))
    if digest(lookup/"GEMM_lookup.xlsx") != receipt["lookup_sha256"]:
        raise ValueError("GEMM_workbook_differs_from_objective_preparation")
    for filename, expected in receipt["files"].items():
        if digest(within(work, work/"inputs"/filename, must_exist=True)) != expected:
            raise ValueError("factory_input_changed:" + filename)
    collect(work)
    subprocess.run(["Rscript", str(Path(__file__).with_name("factory_gemm_health.R")),
                    "verify", str(ROOT), str(lookup), str(work)], check=True, timeout=180)
    compare(work)


if __name__=="__main__":
    if not __debug__:
        raise RuntimeError("Gradient validation requires Python assertions")
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode",choices=("verify","collect","compare"))
    parser.add_argument("--root",required=True,type=Path)
    parser.add_argument("--work",required=True,type=Path)
    parser.add_argument("--lookup-dir",type=Path)
    args=parser.parse_args()
    work=within(sandbox_root(args.root),args.work,must_exist=True)
    if args.mode == "verify":
        if args.lookup_dir is None:
            parser.error("--lookup-dir is required in verify mode")
        verify(work,args.lookup_dir.resolve(strict=True))
    else:
        (collect if args.mode=="collect" else compare)(work)
