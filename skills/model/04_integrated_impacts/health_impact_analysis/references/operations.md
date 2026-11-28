# Run the model-selectable health workflow

**English** | [中文](operations_ZH.md)

## Prepare a task and run

Use R >=4.1 with `data.table`, `readxl`, `jsonlite`, `fs` available to the selected `Rscript --vanilla`. Installation is a separate environment action. No packages or data are downloaded by this workflow.

Create an external project directory with `inputs/`, outside Git and configuration/authentication stores. Copy the explicitly **synthetic** [exposure](../examples/exposure.csv), [population](../examples/population.csv), [mortality](../examples/mortality.csv) examples there for a demonstration; they are not research data. Keep the real lookup workbooks in a separate external directory, using the [simplified names](exposure_response.md). Copy [lookup_task.json](../examples/lookup_task.json) to a non-secret task configuration file and replace both directory placeholders and the source version. Paths are literal; no environment-variable expansion is performed.

From the repository root, with `health-task.json` replaced by the actual configuration path:

```sh
Rscript --vanilla skills/model/04_integrated_impacts/health_impact_analysis/scripts/run_health_impact.R --config health-task.json
Rscript --vanilla skills/model/04_integrated_impacts/health_impact_analysis/scripts/run_health_impact.R --config health-task.json --execute
```

The first command checks configuration, dependencies and input presence, without reading their contents or creating outputs. The second validates actual tables and calculates before creating a fresh output directory. Do not reuse an existing output directory. Inputs may be absolute or relative to `project_root`, and must remain inside it; `lookup_dir` is an explicit external directory. Linked paths, Git ancestors and named credential/authentication directories are refused. These checks are not OS isolation or a general credential detector. Each input is bounded to 256 MiB; configuration to 64 KiB. Execution uses one data.table thread.

## Configuration fields

Every field below is required; unknown fields are rejected.

| Field | Meaning / accepted value |
|---|---|
| `schema_version` | `1` |
| `project_root` | Existing external task directory; owns the three prepared inputs and fresh outputs |
| `lookup_dir`, `lookup_version` | Existing external lookup directory and explicit source/version identifier; the identifier is recorded, not inferred from a filename |
| `model` | `GEMM-5COD`, `GEMM-total` or `MRBRT2019` |
| `exposure_csv`, `population_csv`, `mortality_csv` | Prepared tables under project root; see [schemas](data_requirements.md) |
| `output_dir` | New directory under project root; no overwriting or overlap with inputs |
| `reference_concentration` | Task-selected reference in µg/m³ within the lookup domain; **2.4 in the example is a demonstration assumption**, not a universal threshold |
| `estimand` | `fixed_rate_attributable_difference` or `risk_scaled_avoided`; see [formulas](../../../../../methods/04_integrated_impacts/health_impacts.md) |
| `below_reference` | `floor_at_reference`: evaluate exposures below reference at the reference |
| `interpolation` | `linear`: interpolate RR at the requested concentration; no rounding, capping or extrapolation |
| `age_scheme` | `five_year_lower_bounds_0_to_95`: 0 means 0–4, 25 means 25–29, 95 means 95+ |
| `gemm_age_mapping` | `80plus_use_80` for either GEMM model; `not_applicable` for MRBRT2019 |
| `baseline_rate_basis` | `observed_at_baseline_exposure`; standardized or reference-exposure rates are unsupported |
| `pollutant`, `exposure_metric`, `concentration_unit` | `PM2.5`, `annual_mean`, `ug/m3` |
| `population_unit`, `mortality_rate_unit` | `persons`, `deaths_per_100000_person_year` |

Switch models by changing `model`, `gemm_age_mapping` and a fresh `output_dir`, and supplying the complete matching baseline causes. MRBRT2019 adds `dm` and eligible child LRI; GEMM-total needs a matching `ncd+lri` rate rather than the sum of five causes. Extra valid mortality rows are counted as unused in checks; they do not expand the selected model. Different models have different endpoints and age support, so their raw totals are not an isolated comparison of curve shape.

## R function interface

Sourcing these new files defines functions only. It does not read a workbook, source the historical project's `assign_CR`/`RR_std`, or run its calculations.

```r
source("skills/model/04_integrated_impacts/health_impact_analysis/scripts/health_risk.R")
lookup <- read_rr_lookup(lookup_dir, model = "GEMM-5COD", gemm_age_mapping = "80plus_use_80")
rr <- evaluate_rr(lookup, endpoint = "ihd", agegroup = 25,
                  concentration = c(10, 20), branch = "MEAN", interpolation = "linear")
result <- calculate_health_impact(exposure, population, mortality, lookup,
  reference_concentration = 2.4, estimand = "fixed_rate_attributable_difference",
  below_reference = "floor_at_reference", interpolation = "linear",
  age_scheme = "five_year_lower_bounds_0_to_95",
  baseline_rate_basis = "observed_at_baseline_exposure")
```

`lookup_dir` and the three data frames are caller-supplied. The function returns `details`, `grid`, `summary`, `coverage`, `checks` without saving; use the CLI for path checks, versioned configuration and receipts. `lookup$data` retains the source column, age, concentration and three RR branches.

## Outputs and verification

| File | Content |
|---|---|
| `stratum_results.csv` | Fine-age/sex/cause baseline deaths, paired RR, attributable deaths and avoided deaths per branch |
| `location_results.csv` | Location/year/model/branch sums with population coverage |
| `summary.csv` | Year/model/branch totals and the selected estimand |
| `population_coverage.csv` | Population included/excluded by location; people counted once across causes |
| `settings.json` | Scientific choices, units, source label and input basenames; external directory paths omitted |
| `checks.json` | Matching counts, unused mortality rows, eligibility and uncertainty interpretation |
| `run-receipt.json` | Input MD5 identities, R/package versions and completion; scientific acceptance remains false |

Check stratum-to-location-to-summary closure, coverage and expected causes independently. An excluded age has zero modeled burden, not evidence of zero true risk. Parser warnings (including discarded CSV footers), missing joins, duplicate keys and out-of-domain exposures stop. CLI failures exit 2 with a generic category and no raw parser excerpts. A later output-writing failure can leave partial files; keep them as failure evidence and retry only into a new directory. No result is promoted to a shared scientific asset automatically.

## Legacy and separate functions

`pm25_hia_calculate_template` and `pm25_hia_visualize_template` remain disabled in run-tool. Their original files and environment-variable interfaces are preserved; sourcing an old template executes its body and still requires task-copy adaptation. The new workflow is invoked directly, not through these IDs. It does not acquire GBD data, match raw spatial grids, convert demographic fractions, fit MR-BRT, calculate IER/log-linear curves or produce maps. The separate [log-linear checker](exposure_response.md) remains read-only.
