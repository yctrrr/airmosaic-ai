# GCHP global chemistry transport and regional refinement

**English** | [中文](gchp_ZH.md)

## Model selection

GEOS-Chem High Performance (GCHP) is a global chemistry transport model that uses FV3 on a six-face cubed-sphere grid, couples inputs and components with MAPL/ESMF, and distributes the calculation through MPI. Classic and GCHP can use the same chemistry mechanism. Grid, transport and input treatment can still change concentrations. [GCHP model description](https://gmd.copernicus.org/articles/15/8731/2022/)

| Research task | Project entry point |
|---|---|
| Global forward chemistry, regional refinement, long-range transport or sectoral emission scenarios | [GCHP Skill](../../skills/model/03_atmospheric_transport/gchp/SKILL.md) |
| Lower-cost transport tests or forward runs on a latitude–longitude grid | [GEOS-Chem Classic](geos_chem.md) |
| Local linear sensitivity for a specified objective and control variable | [GEOS-Chem Adjoint](geos_chem.md), with a public v35l chemistry-component test |

## Grid and experiment design

Use a uniform grid when global coverage or comparisons across regions require similar spatial detail. Use a stretched grid to refine a target region while retaining the global domain. Choose the base `Cn` resolution, target coordinates and stretch factor together. Inspect actual cell sizes over receptors and upwind source regions, since stronger stretching coarsens some cells outside the target. Consider resolution sensitivity if the result depends on those source regions. [Grid-stretching method](https://gmd.copernicus.org/articles/14/5977/2021/)

Define the model version, meteorological product, transport inputs, vertical levels, chemistry and aerosol mechanism, analysis dates and spin-up. Choose the spin-up period based on the target species and the sensitivity to initialization. In a paired emission sensitivity experiment, hold weather, grid and process settings fixed and start from the same restart at the point the simulations diverge. Document which fields change and when the change starts.

## Emissions and concentration analysis

1. **Harmonize emissions.** Record inventory releases, species and sector mappings, units, temporal profiles and vertical allocation in HEMCO. For regional replacement of a global inventory, define complementary coverage and priorities for matching species and sectors. Check shipping, aviation, fires and natural sources separately. Use emission diagnostics to check area-integrated totals, seasonal changes and spatial patterns around the replacement boundary. [HEMCO method](https://gmd.copernicus.org/articles/14/5487/2021/)
2. **Estimate the response.** Choose the percentage reduction, sector removal or regional perturbation to match the research question. Define the sign and compute the difference over identical diagnostic windows. For example, `baseline − perturbed` gives a positive value where the perturbation lowers a concentration. Chemistry can make sector removal responses nonadditive. If combining them, report the residual and any normalization. Interpret each estimate at its stated perturbation size. [Emission zero-out method](emission_zero_out.md)
3. **Evaluate the baseline and hand off outputs.** Match modeled concentrations to observation locations, time zones and averaging windows. Check bias and spatial and temporal patterns at the scales relevant to the study. Record the diagnostic definition, units, vertical layer, scenario and time coverage. Preserve grid geometry, cell areas and the regridding method. Carry the population grid alignment into health or inequality analyses. [Station observation method](pm25_stations.md) · [Health impact method](../04_integrated_impacts/health_impacts.md)

## AirMosaic implementation

The [native configuration guide](../../skills/model/03_atmospheric_transport/gchp/references/setup.md) uses release 14.8.0 to illustrate the setup procedure. The [MEIC tutorial](../../skills/model/03_atmospheric_transport/gchp/references/regional_emissions.md) shows how to replace selected sectors within a region and check the resulting emissions and concentration differences. The guides draw on upstream documentation and release templates.
