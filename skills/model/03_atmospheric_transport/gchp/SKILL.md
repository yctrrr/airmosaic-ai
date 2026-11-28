---
name: gchp
description: Prepare GEOS-Chem High Performance global or stretched-grid forward simulations. Generate version-matched run directories, configure meteorology, HEMCO inventories and restart fields, and check MPI runs and concentration outputs. Use for MEIC replacement and paired sector zero-out experiments.
compatibility: "Linux/HPC; Git; Bash; CMake >= 3.24 for GCHP 14.8.0; compatible C/C++/Fortran, MPI, NetCDF and ESMF; GEOS-Chem ExtData."
metadata:
  version: "0.2.0"
---

# GEOS-Chem High Performance (GCHP)

**English** | [中文](SKILL_ZH.md)

Use this stage 03 skill for a global forward CTM run on a uniform or stretched cubed-sphere grid. Read the [method](../../../../methods/03_atmospheric_transport/gchp.md) for grid selection, inventory harmonization, emission sensitivity experiments and concentration evaluation. Use the [GEOS-Chem skill](../geos-chem/SKILL.md) for Classic or the public v35l chemistry adjoint component.

1. Choose the GCHP release by model number, chemistry, meteorology, start/duration, grid and diagnostic variables. Estimate data and MPI resources before starting.
2. Follow the [native setup guide](references/setup.md) to generate the run directory, configure inputs, build and check a short run. The guide maps the 14.8.0 files and shows a one-day C24 fullchem example with MERRA-2.
3. Check version-matched NetCDF meteorology, emissions and restart files for the full time window. For a regional inventory, follow the [MEIC replacement tutorial](references/regional_emissions.md) to align HEMCO categories, spatial masks, MAPL input mappings and diagnostics. Resolve missing or incompatible inputs before launch. Keep the original restart and use a fresh directory for each scenario. Build, download and launch within the task's authorized storage and compute allocation.
4. For a sector zero-out run, use the [emission zero-out guide](references/emission_zero_out.md) to configure the target source and check that background emissions do not refill the target region.
5. Confirm the planned end time and inspect concentration and emission diagnostics, restart, MPI logs and run settings. Report the specific failed check and retain partial outputs when a run stops early. Hand off NetCDF outputs with version, scenario, grid, units and time definitions.

AirMosaic provides a manual reference checked against upstream docs and release templates. The 14.8.0 fullchem example is a reference configuration awaiting build and integration checks. Use a task directory outside the Git repository for source, data and results. [Official 14.8.0 quick start](https://gchp.readthedocs.io/en/14.8.0/getting-started/quick-start.html)
