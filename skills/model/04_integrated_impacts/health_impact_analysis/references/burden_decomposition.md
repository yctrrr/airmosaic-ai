# Run a health risk contribution decomposition

<!-- README-I18N:START -->

**English** | [中文](burden_decomposition_ZH.md)

<!-- README-I18N:END -->

Use the [health risk contribution decomposition](../../../../../methods/04_integrated_impacts/health_impacts.md#health-risk-contribution-decomposition) for annual ambient PM₂.₅. The direct R entry reuses the GEMM/MRBRT2019 lookup interface. It needs R ≥ 4.1, `data.table`, `readxl`, `jsonlite`, and `fs`. The synthetic workbook generator also needs `writexl`.

## Prepare a task

Copy [burden_task.json](../examples/burden_task.json). Set `project_root` to your external project and `lookup_dir` to your external lookup directory. Copy only input files you are authorized to use and supply the actual `lookup_version`. Select one of `GEMM-total`, `GEMM-5COD` and `MRBRT2019`, then apply the [existing model-specific age mappings](exposure_response.md). Select two increasing `years` and a `reference_concentration` in µg/m³ within the lookup domain. Use the same model, reference, lookup release and interpolation in both periods.

| File | Required columns |
|---|---|
| `exposure_csv` | `location_id,year,concentration`. Annual ambient PM₂.₅ in µg/m³. |
| `population_csv` | `location_id,year,sex,agegroup,population`. Population in persons. Include the same location, age and sex keys in both years and define the age–sex population universe. |
| `mortality_csv` | `location_id,year,sex,agegroup,endpoint,mortality_rate`. Observed annual rate at that year's exposure, in deaths per 100,000 person-years. Supply every eligible key required by the chosen model. |

IDs are text, `sex` is `male` or `female`, and ages are five-year lower bounds from 0 to 95. Include positive total population in every included location and year. The three files contain only the two configured years. Use the [health lookup input contract](data_requirements.md) for endpoints and support requirements.

## Run and check

From the repository root, run these commands with your config path. The first checks the configuration and file presence. The second validates the input tables and writes fresh external results.

```sh
Rscript --vanilla skills/model/04_integrated_impacts/health_impact_analysis/scripts/run_burden_decomposition.R --config "<external-project>/task.json"
Rscript --vanilla skills/model/04_integrated_impacts/health_impact_analysis/scripts/run_burden_decomposition.R --config "<external-project>/task.json" --execute
```

For a complete fictional example, generate the config, CSVs and workbook in a fresh external directory, then use the two commands above.

```sh
Rscript --vanilla skills/model/04_integrated_impacts/health_impact_analysis/examples/make_burden_example.R "<external-project>"
```

`stratum-contributions.csv`, `location-endpoint-summary.csv`, `endpoint-summary.csv` and `model-total.csv` give the two burdens, end minus start, the four contributions and residual closure error, in deaths. `population-coverage.csv` reports the modeled age coverage. Check `run-receipt.json` for the declared setup and successful completion. Preserve partial results and use a fresh directory for any retry. Report LOW/MEAN/UP as risk-curve sensitivity cases.

In the synthetic example, burden rises from 20 to 120 deaths. Contributions are approximately 23.403 for population scale, 3.903 for composition, 23.403 for mortality rate and 49.292 for exposure. The four contributions add to 100 before rounding. Identical synthetic curves in LOW, MEAN and UP exercise the branch interface. The case verifies calculation and file handling. Real burden estimates require input and scientific review.

This is a direct offline script. Supply only authorized inputs and an external results path. Run-tool and MCP registration are outside this entry.
