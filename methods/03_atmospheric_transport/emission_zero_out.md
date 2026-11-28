# Emission zero-out in chemical transport models

**English** | [中文](emission_zero_out_ZH.md)

## Research question and response

Define a source sector, emission region, species and receptor, then estimate how modeled concentrations respond to removing that source. The source region determines where emissions change. The receptor defines where concentrations are evaluated and may be local or downwind. List each perturbed gas, aerosol and mechanism tracer. Removing agricultural NH₃ and removing all agricultural emissions are different interventions. [Comparison of emission sensitivity and source apportionment](https://gmd.copernicus.org/articles/10/4245/2017/)

- The **baseline** uses the study's reference emissions and gives concentration C₀. The **zero-out case** sets only the specified source emissions to zero and gives C₋ₛ. Start both from the same restart at the scenario branch point. Use identical model versions, grids, meteorology, external boundary inputs, process settings and diagnostic windows. With fixed boundary conditions in a nested model, the response pertains to the intervention within the modeled domain.
- Define the response as **ΔCₛ = C₀ − C₋ₛ**. Positive values mean concentrations decrease after removal. Negative values mean they increase. Compute **100 × ΔCₛ / C₀** only where the baseline is nonzero and above a predefined validity threshold. For a regional percentage, average both concentrations with the same weights before computing the ratio.
- A common restart retains the influence of historical baseline emissions. Allow an adjustment period suited to the pollutant lifetime, transport time and target statistic. A first-hour test checks the setup and short-term response. Long-term effects require a suitable simulation period and observational evaluation of the baseline.

## Interpreting PM₂.₅ and ozone responses

The paired difference is the finite response to removing a source under the stated baseline conditions. Ozone and secondary aerosol chemistry respond jointly to multiple precursors and can produce negative local responses. The sum of separate source-removal responses can differ from the response when the same sources are removed jointly. To diagnose interactions, run the joint scenario and calculate **joint response − sum of individual responses**, retaining the sign. Use a separate partial-reduction scenario for a realistic control fraction. Use a suitable tagging method when the question is to attribute concentrations under baseline chemical conditions. [Sensitivity, additivity and tagged contributions](https://gmd.copernicus.org/articles/10/4245/2017/)

## Verify emissions before comparing concentrations

1. Align sector, region and species definitions. Use emissions by layer and integrate fluxes over area and time. Check that the target flux is removed, that the background inventory does not refill the target region and that other source fluxes are unaffected. Inspect interior, exterior and boundary cells separately.
2. Match the concentration grid, time interval, averaging convention, vertical levels and units. Compute differences on common valid cells. Deliver both concentration fields, the signed difference, weight definitions and valid coverage. Specify area or population weights for regional means.
3. Retain the source mask, diagnostic definitions, model version, configuration differences and emission checks. Label the result as a zero-out response and list emission species and sources outside the intervention. For health analysis, pass both complete concentration scenarios and a common exposure definition. Calculate health outcomes for each scenario before differencing.

For an operational example, see the [GCHP MEIC agricultural zero-out guide](../../skills/model/03_atmospheric_transport/gchp/references/emission_zero_out.md). For model and grid design, see the [GCHP method](gchp.md).
