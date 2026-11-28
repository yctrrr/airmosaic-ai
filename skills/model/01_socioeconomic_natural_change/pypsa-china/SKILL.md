---
name: pypsa-china
description: Prepare the PyPSA-China PIK provincial workflow, trace public inputs, configure scenarios, and extract modeled fuel activity for Chinese emission inventories.
compatibility: "External PyPSA-China PIK release; its Conda/Snakemake environment, solver and prepared data"
metadata:
  version: "1.0.0"
---

# Prepare and use PyPSA-China

<!-- README-I18N:START -->

**English** | [中文](SKILL_ZH.md)

<!-- README-I18N:END -->

Use the [PIK workflow](https://github.com/PyPSA/PyPSA-China) for provincial power capacity and dispatch analysis, with heat and other carriers enabled as supported by the selected release. Select a release and keep its environment, configurations and input versions together. The workflow guide here is based on official documentation. The tested AirMosaic sandbox covers the [PyPSA core and inventory handoff](../pypsa/SKILL.md).

## Obtain and verify inputs

| Input | Public route and checks |
|---|---|
| Wind/solar weather and land masks | Read the release's [data manifest](https://pypsa.github.io/PyPSA-China/stable/data/). Download its compatible cutout and raster files from the linked Zenodo deposit, or build a matching cutout through the documented [ERA5](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels) access route with `atlite`. [Example PIK deposit](https://zenodo.org/records/17719794) contains files of different sizes. Select only the required area, year and variables. |
| Plants and interprovincial links | Follow the documented [plant build](https://pypsa.github.io/PyPSA-China/stable/reference/build_powerplants/) using [GEM](https://globalenergymonitor.org/projects/global-integrated-power-tracker/download-data/) or the compatible staged inputs. The workflow provides named grid-topology configurations. Check scope, commissioning/retirement, link limits and input licences. A public repository does not grant redistribution rights for every input. |
| Demand, costs, hydro and calibration | Read the selected release's paths for regional annual and hourly demand, technology costs, hydro and network bounds. Check demand projection assumptions and the mapping of electricity and heating. Reconcile base-year electricity and fuel totals against sources such as [CEADs provincial energy inventories](https://www.ceads.net/data/province/energy_inventory/). Annual statistics do not supply hourly profiles. |

## Configure and run

In an external copy, use the release environment described in its [setup](https://pypsa.github.io/PyPSA-China/stable/installation/quick_start/). For the documented PIK layout the environment is defined at `workflow/envs/environment.yaml`. Copy the release's example configuration to `my_config.yaml`, or adapt the [one-horizon overlay](examples/scenario.overlay.yaml) after checking the release keys and staging the matching inputs. Check the following settings.

- `run.name` and `paths.results_dir` for fresh results. Check `paths.yearly_regional_load` including its conversion to MWh, and `paths.costs_dir`.
- `scenario.planning_horizons`, `scenario.co2_pathway`, `scenario.topology`, and the weather/cutout settings. The documented standalone `overnight` case solves each horizon independently; verify the chosen release before interpreting a multiyear trajectory.
- `enable.build_cutout`, `enable.retrieve_cutout`, and `enable.retrieve_raster` to match staged data and authorized downloads. Inspect file presence first. Check sector switches, temporal resolution and the solver supported by the release. The [configuration reference](https://pypsa.github.io/PyPSA-China/stable/configuration/) documents a HiGHS preset.

Run in the external release root after configuring the solver and staging inputs. Inspect the dry-run for unexpected downloads or scenario multiplication. Choose a low-resolution starting configuration from the release or adapt one using its time-resolution settings.

```sh
conda env create --file=workflow/envs/environment.yaml
conda activate pypsa-china
snakemake --dry-run --cores 4 --configfile my_config.yaml
snakemake --cores 4 --configfile my_config.yaml
```

If the release declares a different environment name, use it for activation. Use the [run guide](https://pypsa.github.io/PyPSA-China/stable/tutorials/running/) and actual DAG to locate the solved NetCDF, logs and summaries for the scenario. Read the solver termination, energy balance, load shedding, capacities and transfer assumptions before analysis.

## Hand off to the inventory

Open the solved network in the compatible PyPSA environment. Export the plant-technology or provincial fuel input by period, with scenario, area, sector, process, fuel unit and heating-value basis. Check each port and its carrier. A CHP conversion can have multiple outputs; retain them separately and count fuel once. Account for snapshot hours before converting MW to MWh. Preserve generating locations for combustion and separate power transfers. Province-level fuel requires a separate plant allocation before gridding. Match factors and technology/control records using the [energy system method](../../../../methods/01_socioeconomic_natural_change/energy_system_models.md) and [inventory calculator contract](../../02_emission_inventory/emission-inventory-methods/SKILL.md).

This entry documents the external workflow. A release-specific China solve, regional data preparation and spatial allocation remain to be validated. There is no AirMosaic run-tool or MCP adapter for this procedure.
