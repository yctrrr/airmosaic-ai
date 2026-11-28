# Interpreting GCAM scenario outputs

**English** | [中文](gcam_ZH.md)

GCAM links socioeconomic assumptions, energy and land systems, technologies and climate policy in internally consistent scenarios. Compare a declared baseline and intervention using the same model version, regional definitions and reporting years. A scenario difference is conditional on model assumptions; it is not an empirically identified causal effect.

## Prepare a model experiment

Choose the model variant, version and the scientific change before choosing software operations. An unchanged, compatible release can use its supplied executable and XML. A change to C++ behavior requires a source build; a change to data-system processing may require rebuilding matching input XML. These operations address different parts of the model and do not substitute for each other.

1. Define the question, baseline/intervention, periods and outputs. Record which assumptions remain shared and which change; keep model, input and executable identities together.
2. Select a compatible release or a version-pinned build, then verify the runtime environment independently from the scientific assumptions. Build success does not establish input correctness or calibration.
3. Prepare an independent task copy with explicit configuration, input references, logs and output destinations. Configuration names and relative paths depend on the selected branch. Preserve original scenarios and avoid multiple writers to one database.
4. Run the requested experiment and examine process exit status, completion of the requested periods, solver failures and database writing. A success-looking message is not sufficient evidence of numerical success.
5. Check calibration, accounting consistency, regional/time coverage and sensitivity to relevant assumptions before interpreting scenario differences. Keep technical completion separate from scientific acceptance.

Existing XML does not have to be regenerated for every experiment. Rebuilding inputs can change calibration and data lineage, so record affected modules and generated versions when it is necessary. Native model outputs retain their task identity; reviewed derived results may be registered for reuse only after the applicable checks and human review. Commands, platform differences, locations and manual adaptation points belong to the [build/run reference](../../skills/model/04_integrated_impacts/gcam/references/build-and-run.md).

## Quantities, prices and components

Select the reported object before extraction: a market price, sector output, physical demand, or technology cost/input component. XML nodes with similar names need not share a denominator. Match price units, quantity units, currency base year and aggregation level before multiplying them. A model price is not automatically an observed transaction price or a validated enterprise control cost.

Technology component sums depend on model accounting boundaries and coefficients. Distinguish energy/material inputs, non-energy costs and output units; avoid double-counting intermediate inputs or treating every component as independent expenditure. Preserve source-node labels with derived measures.

## Electricity to cement price in GCAM-China

### Trace the input and source code

The GCAM-China v8 sandbox used a Core 8.2 executable and paired SSP2 runs. The shock increased `input-OM-var/OM-var` by **3.60 constant 1975 USD/MWh of electricity** in ten new coal-power cost entries for 2030 in `elec_segments_CHINA.xml`. The physical conversion is 1 constant 1975 USD/GJ of electricity for the affected technologies. Generation mix, regional power supply and industrial supply prices are recalculated in the scenario. [Electricity technology parameters](https://jgcri.github.io/gcam-doc/v8.2/en_technologies.html#electricity-technologies)

1. **Regional supply to industrial electricity.** `electd_CHINA.xml` defines `elect_td_ind` using the input `electricity domestic supply`, its grid-level `market-name`, a physical `coefficient` and a non-energy `input-cost`. For Anhui in 2030 the input comes from `East China Grid`. Each GJ delivered uses 1.0416455 GJ of regional supply and includes a non-energy cost of 0.6316 constant 1975 USD/GJ delivered. In this technology's unit cost, the input electricity term is the regional supply price multiplied by 1.0416455.
2. **Industrial electricity to cement technology cost.** `cement_CHINA.xml` connects cement production to local `elect_td_ind`, cement process heat and limestone. `EnergyInput::getPrice()` reads the specified commodity market and applies its unit conversion. `Technology::getTotalInputCost()` calls the production function. The standard `MinicamLeontiefProductionFunction::calcCosts()` adds products of input quantities per unit of output and input prices. Holding the coefficients fixed, the direct electricity term changes by the electricity coefficient times the industrial electricity price change. [Market-price lookup](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/functions/source/energy_input.cpp#L333-L338) · [Production cost](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/functions/source/minicam_leontief_production_function.cpp#L60-L70) · [Technology cost](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/technologies/source/technology.cpp#L1227-L1248)
3. **Cement technology cost to model commodity price.** `Subsector::getPrice()` weights current-period new-vintage costs by modeled technology shares. `Sector::getPrice()` aggregates subsectors by their shares. `SupplySector::calcFinalSupplyPrice()` writes the resulting supply price to the marketplace. The functions allow modeled technology switching to affect the price. The reviewed cement configuration uses no separately estimated adjustment in firms' selling margins. GCAM's optional profit-based shutdown rule concerns output of existing vintages. [Subsector weighting](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/sectors/source/subsector.cpp#L319-L345) · [Sector weighting](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/sectors/source/sector.cpp#L324-L338) · [Marketplace write](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/sectors/source/supply_sector.cpp#L205-L216) · [Shutdown rule](https://jgcri.github.io/gcam-doc/v8.2/en_technologies.html#general-technologies)

### Paired 2030 sandbox results

| National weighted quantity | Unit | Baseline | Shock | Change |
|---|---|---:|---:|---:|
| Industrial electricity price | constant 1975 USD/GJ | 10.5463 | 11.2118 | +0.6655 |
| Cement technology cost | constant 1975 USD/t cement | 19.9423 | 20.2611 | +0.3188 |
| Model cement market price | constant 1975 USD/t cement | 19.9423 | 20.2611 | +0.3188 |

Both runs converged through 2030 and cover 31 provincial markets of each type. Industrial prices use baseline cement electricity consumption weights. Cement costs and prices use baseline cement output weights across provinces. The model produced only ordinary cement in 2030 in both runs. At export precision the native cement market price matched the current ordinary-cement technology cost in each province. The technology unit cost uses the current production route as a proxy for existing vintages where the native database reports output without a vintage-specific current cost.

At the baseline electricity intensity of **117.01 kWh/t**, summing provincial baseline electricity use times the industrial price change and dividing by baseline cement tonnage gives **+0.2803 constant 1975 USD/t** in direct electricity cost. The full change in the model cement price exceeds that term by about **0.0385 constant 1975 USD/t**. The paired runs do not break that difference down by other input or equilibrium response. The sandbox run is identified by `202611221738_gcam_cement_cost_shock`. Its `analysis/comparison.csv`, `analysis/cement_electricity_component.csv` and `analysis/independent_readback.json` record the values and checks.

### Empirical calibration

- **Generation cost to wholesale electricity price.** Match generation cost changes to observed spot clearing prices for comparable zones and hours. Control for demand, congestion, fuel and technology mix. The change to selected new-coal O&M in this sandbox has a different denominator from a system-wide change in marginal generation cost. [An empirical study of Guangdong's spot market](https://ae.ruc.edu.cn/docs/2026-04/b120b5728f3743529589e2fcc61d5267.pdf)
- **Wholesale electricity price to plant purchase price.** Match the plant's hourly purchases and bills to its contract mix, spot exposure and applicable network charges, losses and other fees. Estimate how the observed purchase price responds to changes in the wholesale price over the relevant settlement horizon. [China's published spot-market rules, Article 34](https://zfxxgk.ndrc.gov.cn/web/iteminfo.jsp?id=20272)
- **Plant electricity cost to cement ex-works price.** Use metered electricity and production tonnage for the same process boundary and time period. Estimate the selling-price response per currency unit of added marginal cost per tonne using transaction prices, volumes and other cost drivers. Allow for contract lags, local demand and competition. Keep this pass-through rate distinct from a percentage price elasticity, the markup level and final economic incidence. The energy-cost pass-through literature can inform model specification. Calibration for electricity in the cement market of interest needs corresponding data. [Manufacturing energy-cost pass-through study](https://www.aeaweb.org/articles?id=10.1257/app.20180474) · [Control cost and burden scenarios](cost_scenarios.md#scenario-design)

## Regional comparisons

GCAM-China and official GCAM-Core have different regional and sector structures. Province codes must be mapped against the selected release. Exclude aggregate China/Global rows when summing provinces, and report missing provinces explicitly. National quantity is a sum only across compatible, non-overlapping units; a national price is a quantity-weighted value only when weights and denominators are compatible. Zero weights require explicit interpretation.

Use the same regions and sectors for paired scenarios. Separately report structural change, quantity change and unit-price change; a fixed-year comparison cannot establish the complete time path. Keep interpolation and omitted-year assumptions visible.

## Evidence and limits

Check scenario/year/region coverage, unique rows, units, nonfinite values and component closure. Retain baseline/intervention pairs and provenance. Output inspection validates database access and structure; extraction and plotting do not establish solver convergence, calibration quality or scientific acceptance.

The [GCAM skill](../../skills/model/04_integrated_impacts/gcam/SKILL.md) owns commands, configuration, artifacts and retained build troubleshooting. There is no simulation launcher; compilation and configuration edits remain manual. Historical specialist references provide [model-variant context](../../skills/model/04_integrated_impacts/gcam/references/gcam-china-vs-official.md) and [unit interpretation](../../skills/model/04_integrated_impacts/gcam/03_data_extraction/references/price-unit-interpretation.md).
