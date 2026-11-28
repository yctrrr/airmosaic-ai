# v35l factory GEMM adjoint with aerosol feedback

**English** | [中文](factory_gemm_ZH.md)

This optional profile combines the v35l chemistry component with three synthetic factories, four emission controls per factory and a GEMM mortality objective. The tested interval is **2026-10-26 03:00–06:00 UTC**, GEOS-FP, global 4° × 5°, 47 layers and 43 tracers. The example uses an artificial restart and a terminal surface PM₂.₅ proxy. Follow the separate [initial-NOₓ guide](adjoint.md) for the original profile.

## 1. Prepare and compile

Use the public v35l source, inputs and Intel Fortran / NetCDF setup from [sections 1–3 of the v35l guide](adjoint.md). Set `AIRMOSAIC_REPO` to this repository, `GC_ROOT` to an existing experimental root outside Git, `GC_SOURCE` to the upstream checkout under that root, and `GC_SETTINGS` to the adjoint settings JSON from the original guide. The health step also requires `Rscript`, `data.table`, `readxl` and an authorized external `GEMM_lookup.xlsx` in `RR_LOOKUP_DIR`.

```bash
export GC_SKILL="$AIRMOSAIC_REPO/skills/model/03_atmospheric_transport/geos-chem"
export GC_BUILD="$GC_ROOT/results/v35l_factory_build"
export GC_PREPARED="$GC_ROOT/results/v35l_factory_prepared"
export GC_WORK="$GC_ROOT/results/v35l_factory_gemm"

python "$GC_SKILL/scripts/prepare_v35l.py" --root "$GC_ROOT" --source "$GC_SOURCE" \
  --output "$GC_BUILD" --version v35l --profile factory-gemm --execute
(
  cd "$GC_BUILD" || exit
  make -f Makefile -f airmosaic_module_dependencies.mk -j1 gckpp_adj_Global.o geos \
    HDF=no SAT_NETCDF=no LIDORT=no USE_MKL=no \
    "GC_BIN=$(dirname "$(command -v nf-config)")" \
    "GC_INCLUDE=$(nf-config --includedir)" "GC_LIB=$(nf-config --prefix)/lib" \
    'FFLAGS=-mcmodel=large -cpp -w -O2 -auto -noalign -convert big_endian -fp-model precise -qopenmp -Dmultitask -DAIRMOSAIC_CHEM_COMPONENT'
) > "$GC_BUILD/build.log" 2>&1
test -s "$GC_BUILD/geos"
```

Select fresh paths for each build, seed and experiment. `--profile factory-gemm` applies the existing chemistry-component patch first, then the factory hooks and aerosol-feedback patch. The profile receipt records the selected source identity and which patches applied. Keep this build separate from the original v35l executable.

## 2. Configure and run

Use start/end `2026-10-26T03:00:00Z` / `2026-10-26T06:00:00Z` and the demonstrated v35l input set. Retain the three preset `fd_steps` including 0.1 in the seed settings so the controller can copy `step_0p1`. That seed supplies native inputs. The factory driver disables `FD_GLOB`, activates the 05:00 UTC forcing marker and writes the proper `ITER` separately for each case. Baseline runs forward then reverse. The other 16 cases run forward only and retain the native forward aerosol feedback.

```bash
python "$GC_SKILL/scripts/configure_run.py" --mode adjoint --root "$GC_ROOT" \
  --source "$GC_SOURCE" --settings "$GC_SETTINGS" --run "$GC_PREPARED" --execute
python "$GC_SKILL/scripts/run_factory_gemm.py" prepare --root "$GC_ROOT" \
  --work "$GC_WORK" --lookup-dir "$RR_LOOKUP_DIR" --execute

ulimit -s unlimited
export OMP_STACKSIZE=256M
python "$GC_SKILL/scripts/run_factory_gemm.py" run --root "$GC_ROOT" \
  --work "$GC_WORK" --prepared "$GC_PREPARED" --binary "$GC_BUILD/geos" \
  --feedback both --feedback-step 0.001
python "$GC_SKILL/scripts/run_factory_gemm.py" run --root "$GC_ROOT" \
  --work "$GC_WORK" --prepared "$GC_PREPARED" --binary "$GC_BUILD/geos" \
  --feedback both --feedback-step 0.001 --execute
```

The run uses four model threads and a 480-second per-case timeout by default. Allow for serial execution of one baseline and 16 perturbations, and budget each case's restarts and checkpoints in external storage. Use a fresh work directory for a different mode, perturbation check or retry.

| Setting | Meaning |
| --- | --- |
| `inputs/factory_emissions.csv` | Synthetic schedule in kg of tracer per injection. Each row preserves UTC time, factory, pollutant, tracer and native 1-based `i,j,l`. NOₓ mass uses NO₂ equivalents. Rows belonging to the same factory/pollutant share one scale. |
| `inputs/cells.csv` | Four synthetic receptors, native grid indices and added PM₂.₅ background in µg/m³. |
| `inputs/population.csv`, `inputs/mortality.csv` | Synthetic counts and reference baseline mortality rates per 100,000 by receptor, age and sex. |
| `inputs/objective.dat` | R-produced native input with GEMM-total (NCD+LRI) mean risk nodes, reference 2.4 µg/m³ and baseline deaths per stratum. |
| `--feedback` | `both`, `photolysis`, `heterogeneous` or `off` changes the baseline reverse calculation. The forward configuration is the same across these modes. |
| `--feedback-step` | Relative step for differentiating the local feedback rates. Default 0.001. Use 0.0005 in a separate run to check numerical stability. |
| `--case` | Repeat to select specific cases. For a path or step comparison, use `--case baseline` in a fresh work directory. The end-to-end verifier consumes all 17 cases. |

The benchmark keeps native sulfate and carbon chemistry enabled. It keeps the conventional inventory, transport, convection, boundary-layer mixing and dry/wet deposition switches in their component setting. Dust, sea salt, meteorology and direct dependencies outside RDAER are fixed for the feedback derivative. PM₂.₅ at the last chemistry step uses fixed background + SO₄ + NO₃ + NH₄ + BC + 1.8 × OC, with masses converted to concentration. Choosing another date, grid, exposure window or control requires a new matched experiment.

## 3. Validate the derivatives

```bash
python "$GC_SKILL/scripts/check_factory_gemm.py" verify --root "$GC_ROOT" \
  --work "$GC_WORK" --lookup-dir "$RR_LOOKUP_DIR"
```

The checker confirms one paired baseline, 54 matching injection records and their independent sum into 12 factory gradients. R evaluates GEMM from the forward concentrations independently of the native cost function. For each direction it computes `(J_plus - J_minus)/(2*h)` and compares this with the relevant gradient or sum. Numerical tolerance in this example is an absolute difference ≤0.02 deaths per unit scale or a relative difference ≤5% against the centered difference.

| Output | What it records |
| --- | --- |
| `native/<case>/run.json`, `diagnostics.log`, `feedback.log` | Case completion, native objective and injections, and three feedback-step checks for the enabled baseline. |
| `evaluation/factory_gradients.csv`, `injection_gradients.csv` | 12 scale gradients and their per-record mass-times-adjoint contributions. |
| `evaluation/r_mortality.csv`, `finite_difference_comparison.csv`, `verification.json` | Independent R reconstruction, all eight gradient comparisons and the numerical acceptance result. |

The previous three-hour sandbox passed 8/8 comparisons with both paths and 4/8 with the legacy adjoint. The maximum relative discrepancy with both paths was 0.50%. Follow the [scientific method](../../../../../methods/03_atmospheric_transport/geos_chem.md#aerosol-feedback-in-the-factory-gemm-experiment) for the forward and reverse formulas and the [workflow](../../../../../workflows/v35l_factory_gemm/README.md) for input-to-output handoffs. Numerical acceptance here applies to this synthetic chemistry benchmark.
