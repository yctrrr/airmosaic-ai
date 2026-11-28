---
name: exposure-inequality
description: Quantify socioeconomic inequality in annual ambient PM2.5 exposure using aligned grid concentrations, population, and fixed or annual socioeconomic ranks.
compatibility: "R >=4.1 with Cairo PDF support; data.table, jsonlite, fs; external UTF-8 CSVs"
metadata:
  version: "1.0.0"
---

# Analyze PM2.5 exposure inequality

<!-- README-I18N:START -->

**English** | [中文](SKILL_ZH.md)

<!-- README-I18N:END -->

Use this skill to compare total or source-resolved exposures across socioeconomic groups. Choose the ranking and source set using the [method](../../../../methods/04_integrated_impacts/exposure_inequality.md). Use already aligned annual PM₂.₅ and population tables. The direct offline R entry uses provided concentrations and does no raster processing, data acquisition or source apportionment. It has no run-tool or MCP adapter.

1. Copy [task.json](examples/task.json), [grid.csv](examples/grid.csv) and [exposure.csv](examples/exposure.csv) to a fresh external directory for the fictional example. Set `project_root` to that directory. For a real application, supply authorized inputs and a fresh output directory inside the external project.
2. Set `years` and list the exposure series in `sources`. List the separate components that form the EDI denominator in `denominator_sources`. For a total-only run, use the total series as the sole entry in each list. State the rank indicator and units using `rank_indicator` and `rank_unit`.
3. Use `rank_mode: fixed` with one precomputed `rank_value` per cell repeated across years. Declare `group_reference_year` among `years`. For annual re-ranking use `rank_mode: year_specific` and `group_reference_year: null`. Set `rank_order` to `low_to_high` or `high_to_low`, `group_basis` to `grid_count` or `population`, and `group_count` to 2–10. For fixed population grouping, use the declared reference year's population for assigning groups. Annual exposure means and CI use that year's population.
4. Run the plan and execute commands below. The first checks configuration and file presence. The second validates inputs, calculates metrics and writes outputs.

| File | Required columns |
|---|---|
| `grid_csv` | `region_id,grid_id,year,population,rank_value`. Include a row for every cell and selected year, with a finite nonnegative population in persons. |
| `exposure_csv` | `region_id,grid_id,year,source,concentration`. Concentration is annual PM₂.₅ in µg/m³. Give each area–cell–year–source at most one row. |

The analysis keeps cells with a rank and all selected concentrations in every selected year. Missing cells or concentrations in the exposure table, and missing rank values, reduce the common support. A missing row in the grid–population panel stops the run because coverage could not be evaluated. Use consistent grid boundaries and population definitions across years.

```sh
Rscript --vanilla skills/model/04_integrated_impacts/exposure_inequality/scripts/run_exposure_inequality.R --config "<external-project>/task.json"
Rscript --vanilla skills/model/04_integrated_impacts/exposure_inequality/scripts/run_exposure_inequality.R --config "<external-project>/task.json" --execute
```

Check `group-exposure.csv` for cell counts, population, group means, absolute gaps and EDI. Use `area-exposure.csv` for area means and CI, `group-assignments.csv` for membership and fractional ranks, and `population-coverage.csv` for the retained population. Read back `group-exposure-gaps.pdf` and `run-receipt.json`. Empty groups have undefined means. Signed series retain absolute gaps and suppress CI and EDI. A zero or signed denominator suppresses EDI for the entire area and year. Inspect coverage and group population balance before comparison. After a failure, preserve any partial files and retry into a fresh directory.

The fictional example retains 4 of 6 people each year. For 2020, source A has an area mean of 5 µg/m³ and CI −0.15. Group 1 has an absolute gap of 3 µg/m³ and EDI 3/7. Source B has zero gaps and CI zero. These checks verify arithmetic and the prepared-input interface. Real applications need input and scientific review.
