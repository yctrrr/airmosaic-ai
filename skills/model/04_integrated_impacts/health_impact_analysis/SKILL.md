---
name: health-impact-analysis
description: Estimate age-specific PM2.5 attributable deaths and paired scenario differences, and decompose changes between two periods into four contributions using GEMM or MRBRT2019 lookups in R.
compatibility: "R >=4.1; data.table, readxl, jsonlite, fs; explicit external lookup and project directories"
metadata:
  version: "1.1.1"
---

# Estimate and decompose PM₂.₅ health risk

<!-- README-I18N:START -->

**English** | [中文](SKILL_ZH.md)

<!-- README-I18N:END -->

Use the direct R workflow for prepared annual PM2.5, age-sex population counts and cause-specific annual baseline mortality rates. Read the [health method](../../../../methods/04_integrated_impacts/health_impacts.md), [input contract](references/data_requirements.md) and [operations](references/operations.md) before execution.

Use the workflow below for attributable deaths and paired concentration scenarios. To explain the change in attributable deaths between two periods with their own populations and mortality rates, use the [health risk contribution decomposition](references/burden_decomposition.md) R procedure.

| Select `model` | External lookup | Endpoints |
|---|---|---|
| `GEMM-5COD` | `GEMM_lookup.xlsx` | COPD, IHD, lung cancer, LRI, stroke; ages 25+ |
| `GEMM-total` | `GEMM_lookup.xlsx` | NCD+LRI; ages 25+; alternative to five-cause totals |
| `MRBRT2019` | `MRBRT2019_lookup.xlsx` | Six mortality causes including diabetes; LRI also supports children |

1. Keep lookups outside Git with [source/version records](references/exposure_response.md). Simplified filenames omit personal and processing-date labels. The table label alone does not verify its original release or licence.
2. Prepare the three matched CSVs. Declare the reference, age mapping, units, source version and scenario estimand in a copy of [lookup_task.json](examples/lookup_task.json).
3. Run the plan command in [operations](references/operations.md), then execute within the authorized scope into a fresh external output directory. Plan checks configuration and file presence, not table contents.
4. Inspect coverage, unused mortality rows, branch sensitivities, stratum/location closure and input receipts. Preserve original project scripts and results. Human scientific review remains required.

[health_risk.R](scripts/health_risk.R) defines source-safe `read_rr_lookup()`, `evaluate_rr()` and `calculate_health_impact()` functions. The reader implements the local `assign_CR`/`RR_std` lookup logic without sourcing a separate project or its data-loading body. It expands eligible ages explicitly and never fills unsupported RR with one. [run_health_impact.R](scripts/run_health_impact.R) supplies a plan-first, offline CLI and sanitized receipts; it is a direct script, with no registered run-tool/MCP adapter or OS isolation. It rejects parser warnings and incomplete joins, does not extrapolate or cap exposure, and keeps fine-age deaths separate before aggregation.

The synthetic regression suite and six sandbox runs using real lookups with synthetic health inputs validate integration and arithmetic. They do not validate real-world health estimates. LOW/MEAN/UP are paired curve sensitivity cases, not confidence intervals for summed or avoided deaths. GEMM 80+ mapping is an explicit task assumption. Full source provenance and redistribution rights of the local legacy tables remain unverified.

The original `pm25_hia_calculate_template` and `pm25_hia_visualize_template` IDs remain disabled legacy templates. Existing project calculations are unchanged. Plotting, raw raster matching, population-fraction conversion and GBD acquisition are separate preparation steps. The [log-linear coefficient check](scripts/validate_loglinear_er.py) remains separate; this lookup CLI does not calculate IER or log-linear models and cannot accept O3 predictions.
