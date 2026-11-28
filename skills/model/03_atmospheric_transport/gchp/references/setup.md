# GCHP native setup and running guide

**English** | [中文](setup_ZH.md)

## 1. Prepare the run directory and build environment

This example uses **GCHP 14.8.0, standard fullchem, MERRA-2, uniform global C24, and one UTC day starting 2019-07-01**. Start with six MPI ranks on one node and check memory and storage needs against local resources and the input size. Consult the selected release's requirements when upgrading. Use a compatible compiler, MPI, NetCDF-C/Fortran, ESMF and UDUNITS2 environment for both build and run. [System requirements](https://gchp.readthedocs.io/en/14.8.0/getting-started/requirements.html)

On Linux, set `GCHP_ROOT` to an existing external task directory, `GCHP_RUN` to a new absolute run directory path, `GCHP_ENV` to the absolute path of the environment script that loads the libraries, and `BUILD_JOBS` to the authorized build parallelism. Use a path without spaces for `GCHP_RUN`. In the generator, choose standard `fullchem` and `MERRA-2`, enter the prepared `ExtData` path, and generate the run directory at `GCHP_RUN`. Git tracking of the run directory is optional.

```bash
GCHP_VERSION=14.8.0
GCHP_SRC="$GCHP_ROOT/GCHP-$GCHP_VERSION"
git clone --branch "$GCHP_VERSION" --recurse-submodules https://github.com/geoschem/GCHP.git "$GCHP_SRC"
cd "$GCHP_SRC/run"
./createRunDir.sh

cd "$GCHP_RUN"
./setEnvironmentLink.sh "$GCHP_ENV"
source ./gchp.env
cmake -S "$GCHP_SRC" -B build -DRUNDIR="$GCHP_RUN"
cmake --build build --parallel "$BUILD_JOBS"
cmake --install build
test -x ./gchp
```

`CodeDir` and `runScriptSamples` link to the selected source. On upgrade, generate a new run directory. Transfer the scientific settings, inventories and diagnostics you need and recheck the variables and restart format. [GCHP 14.8.0 release](https://github.com/geoschem/GCHP/releases/tag/14.8.0) · [Official build procedure](https://gchp.readthedocs.io/en/14.8.0/getting-started/quick-start.html)

## 2. Configure settings and inputs

| File | Parameters and example settings |
|---|---|
| `setCommonRunSettings.sh` | `CS_RES=24` sets cells per edge of each face. `STRETCH_GRID=OFF` gives a uniform grid. `TOTAL_CORES=6`, `NUM_NODES=1` and `NUM_CORES_PER_NODE=6` set MPI parallelism, which must match the allocation and decomposition. `Run_Duration="00000001 000000"` sets one day. Run the script to update `GCHP.rc`, `CAP.rc` and related files |
| `cap_restart`, `Restarts/` | `20190701 000000` sets the UTC start. The generator links the official C24 fullchem initial field `GEOSChem.Restart.fullchem.20190701_0000z.c24.nc4` under `Restarts/GEOSChem.Restart.20190701_0000z.c24.nc4`. Check for a readable target with matching date, species, levels and grid |
| `ExtData.rc` | Maps MAPL variables to files and time patterns. Check the selected MERRA-2 transport and meteorological variables, emissions and auxiliary chemistry fields. Check whether custom emissions need a corresponding ExtData mapping change |
| `geoschem_config.yml` | Holds simulation type, species, chemistry and process options. Choose standard fullchem in the generator. Edit common process switches in `setCommonRunSettings.sh` and reapply them |
| `HEMCO_Config.rc`, `HEMCO_Diagn.rc` | The first defines inventories, units, species conversions, vertical placement, masks and hierarchy. The second defines emissions diagnostics. Record the native inventory combination selected in the example. Generate each model's own configuration |
| `HISTORY.rc` | Enable `AerosolMass` including `PM25`. Set `AerosolMass.monthly: 0`, `.frequency` and `.duration` to `010000`, and mode to `time-averaged` for hourly diagnostics. Check that `AutoUpdate_Diagnostics=OFF`, or set the corresponding options in the settings script. If checking inventories, configure the `Emissions` collection and verify its fields and diagnostic window |

Use the official input portal for version-matched meteorology, chemistry, emissions and restarts. Inventory the configured files and dates from `ExtData.rc` and HEMCO. The official `bashdatacatalog` can identify missing files in public collections. Include files needed at the start and end time boundaries, and verify custom inventories and the restart separately. Spot-check NetCDF variables, units, coordinates, levels and time encoding. Resolve missing or incompatible inputs before launch. [Configuration files](https://gchp.readthedocs.io/en/14.8.0/user-guide/configuration-files.html) · [Input data and catalogs](https://gchp.readthedocs.io/en/14.8.0/user-guide/getting-input-data.html)

The example restart is listed in the official S3 archive at `GEOSCHEM_RESTARTS/GC_14.8.0/` relative to the bucket root. Place it under the same relative path in the local `ExtData` directory. [Public C24 restart](https://geos-chem.s3.amazonaws.com/GEOSCHEM_RESTARTS/GC_14.8.0/GEOSChem.Restart.fullchem.20190701_0000z.c24.nc4)

To replace part of the global inventory, follow the [MEIC regional replacement tutorial](regional_emissions.md) for coordinated changes to HEMCO, ExtData and diagnostics.

For a stretched-grid run, set `STRETCH_GRID=ON` and choose `CS_RES` for the base grid, `STRETCH_FACTOR` for the strength of refinement, and `TARGET_LAT` and `TARGET_LON` for the refined region's center. Select a meteorology and run directory that use winds for advection. Prepare a matching restart or regrid a compatible restart with GCPy. Its stretch factor and target coordinate attributes must match the run settings. Reapply `setCommonRunSettings.sh` and check time steps, MPI decomposition and diagnostic coverage for the new grid. [Official stretched-grid setup](https://gchp.readthedocs.io/en/14.8.0/supplement/stretched-grid.html)

## 3. Launch and check a short run

Run within the assigned compute allocation. The native `gchp.local.run` example uses `mpirun`. On a cluster, use the site's appropriate run script and MPI launcher with the same rank count as the settings.

```bash
cd "$GCHP_RUN"
./setCommonRunSettings.sh
./setRestartLink.sh
./runScriptSamples/gchp.local.run
```

1. Compare the start and planned end times. Expect an end at `20190702 000000`, a readable end-time restart, a successful log and hourly diagnostics covering the planned interval. The sample launcher updates `cap_restart` and the restart link. Use a fresh run directory and the preserved initial field for a retry or a new scenario.
2. In `OutputDir/`, check timestamps and averaging windows, variables and units, grid coordinates, fill values and missing-data fraction. In 14.8.0, level 1 is the surface in `AerosolMass` and the top of the atmosphere in restart files and in the `Emissions` collection. Use actual cell areas when integrating emissions fluxes and compare totals against each sector's input. Include grid geometry when handing off native cubed-sphere output. [GCHP output files](https://gchp.readthedocs.io/en/14.8.0/user-guide/output_files.html)
3. Save the version, generator choices, configuration, data sources and logs. For MPI or library errors, check the build and run environments. For input errors, trace the first missing file or variable to its configuration. For missing diagnostics, check that the collection was enabled and its time window completed. Verify both exit status and actual artifacts. [Official run guide](https://gchp.readthedocs.io/en/14.8.0/user-guide/running.html)
