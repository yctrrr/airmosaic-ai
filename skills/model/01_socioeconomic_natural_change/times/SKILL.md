---
name: times
description: Prepare a TIMES energy system case, interpret GAMS and VEDA inputs and results, and map process fuel flows to emission inventory activities.
compatibility: "External IEA-ETSAP TIMES release; compatible GAMS and solver licences; optional VEDA"
metadata:
  version: "1.0.0"
---

# Prepare, run and read a TIMES case

<!-- README-I18N:START -->

**English** | [中文](SKILL_ZH.md)

<!-- README-I18N:END -->

TIMES is an IEA-ETSAP model generator. A run needs a regional dataset, an energy-service demand scenario, a compatible GAMS runtime and a solver. Select the generator version and an appropriate dataset separately. The operating steps here are verified against official documentation. Execution of TIMES/GAMS has not been verified in the AirMosaic sandbox.

## Sources and configuration

| Input | Where to obtain it and what to configure |
|---|---|
| Generator and training data | Use the [ETSAP generator](https://github.com/etsap-TIMES/TIMES_model) and [official demo](https://github.com/etsap-TIMES/TIMES_Demo). The demo has a separate explicit dataset licence and an example using CBC through GAMS. Compare the runtime, solver and dataset with the release documentation. |
| Base-year supply, conversion and final use | Use [CEADs provincial energy inventories](https://www.ceads.net/data/province/energy_inventory/) or compatible official balances. Align fuel and sector definitions, electricity and heat conversion and import/export accounting. A balance supplies calibration targets; technology and end-use shares need other evidence. |
| Demand, technologies and constraints | Assemble service demands using official statistics and scenario assumptions. Use source-specific data for installed capacity and vintages, costs, efficiencies and fuel potentials, with [ETSAP technology data](https://iea-etsap.org/open-source-models-and-data/) as one starting point. Specify regions, planning periods, time-slice durations/links, discount rates, resource bounds, emission coefficients and policy caps. |

Use the case's reference energy system to map commodities, processes, inputs and outputs. Record units for each commodity and process. For example, `COM_PROJ` carries projected commodity demand and `NCAP_COST` carries investment cost per unit of new capacity. Match any demand change to its commodity and region, and keep the baseline and policy configurations separate. VEDA can prepare the GAMS `.dd` input blocks and `.run` file from templates. For a command-line workflow use the release's matching model data blocks and driver. For ETSAP Demo12 the example includes these files. Do not treat TIMES source alone as a China dataset. For the published China TIMES 2.0 application consult the paper's data availability and scenario documentation to determine what can be reproduced. [ETSAP model setup](https://iea-etsap.org/getting-started-withtimes-modelling/) · [China TIMES 2.0 coverage and constraints](https://www.nature.com/articles/s41467-026-71410-2)

## Run and inspect output

Copy the ETSAP demo outside the AirMosaic repository. From its `model` directory, use the official command with a compatible GAMS runtime:

```sh
gams rundemo
```

For a VEDA case, select the baseline and policy scenarios in Run Manager and store each run separately. In GAMS, read the `.lst` solver/model status and termination before using the matching results GDX. In VEDA, use the results export or the dataset produced through `gdx2veda`. The [TIMES reporting specification](https://times.readthedocs.io/en/latest/part-2/03-parameters.html) and [GAMS GDXDUMP manual](https://www.gams.com/latest/docs/T_GDXDUMP.html) explain symbol layouts and export. For an actual reporting GDX containing `VAR_FIn`, the command is:

```sh
gdxdump "<reporting-gdx>" symb=VAR_FIn format=csv output=var_fin.csv
```

Use `VAR_FIn` for commodity consumption by process and `VAR_FOut` for its outputs. Use `VAR_Act` when the process activity definition is documented and matches the intended denominator. Keep the applicable region, vintage, reporting period, process, commodity and time-slice keys. Verify whether the extract contains an annual aggregate, time-slice energy or a rate before applying any weights. Do not add annual totals to the time-slice components that already make them up. Check region/commodity balance, capacity and demand satisfaction before comparing scenarios.

## Hand off to the inventory

Select consumption of fuel by combustion processes from `VAR_FIn` or an equivalent report. Check units and whether fuel quantities are LHV or HHV. Map model regions, processes, vintages and fuels to inventory sources. Allocate detailed sources only with evidence at the target spatial scale. Keep non-combustion uses, electricity flows and upstream fuel production separate. Prepare matched activity, technology, emission factor and control-route inputs for the [stage-02 calculator](../../02_emission_inventory/emission-inventory-methods/SKILL.md) using the [handoff method](../../../../methods/01_socioeconomic_natural_change/energy_system_models.md). Compare fuel totals before and after mapping. AirMosaic provides manual instructions for this workflow.
