# Zero out agricultural emissions over China in GCHP

**English** | [中文](emission_zero_out_ZH.md)

Start from a checked MEIC regional-replacement baseline. Define the response and receptor using the [zero-out method](../../../../../methods/03_atmospheric_transport/emission_zero_out.md). The example targets agricultural NH₃. To remove the entire sector, apply the procedure to every in-scope emission species and split tracer from the sector.

## Prepare two cases from the same configuration

1. Follow the [native setup guide](setup.md) and [MEIC replacement tutorial](regional_emissions.md) to prepare separate baseline and zero-out run directories. Use the same initial restart, start time, meteorology, chemistry and diagnostic period. Save the configuration diff.
2. Identify every HEMCO entry supplying agricultural NH₃. In this example, MEIC and CEDS agricultural NH₃ share category `101` in both cases. The MEIC hierarchy `56` is higher than the CEDS hierarchy `5`, and mask `1009` defines the replacement region. When multiple sectors share a category, isolate the agricultural entries in both configurations and check that the revised baseline reproduces the original emission flux. Check whether biofuel, aggregated sectors, separate extensions or other levels are in scope. [HEMCO categories and hierarchy](https://hemco.readthedocs.io/en/3.7.0/hco-ref-guide/hemco-config.html#hier)
3. Keep `ScalIDs=1009` in the baseline. In the zero-out case, retain the MEIC input, mask and hierarchy, add zero multiplier `8901` and append it to the existing `ScalIDs`. Use the paths, dates and IDs verified for the baseline. Retain any species splits, temporal profiles and vertical factors already attached. Keep the regional entry active so its valid zero flux overrides the global background in the same category. [HEMCO scale factors](https://hemco.readthedocs.io/en/3.7.0/hco-ref-guide/hemco-config.html#scale-factors)

```text
# BASE EMISSIONS in the zero-out case
# ExtNr Name         sourceFile                      sourceVar sourceTime          CRE SrcDim SrcUnit Species ScalIDs   Cat Hier
0 MEIC_NH3_AGR       $ROOT/MEIC/$YYYY/agriculture.nc NH3       2000-2020/1-12/1/0 C   xy     kg/m2/s NH3     1009/8901 101 56

# SCALE FACTORS
8901 ZERO_AGRICULTURE 0.0 - - - xy unitless 1
```

Define constant `8901` directly in HEMCO and reuse existing `ExtData.rc` mappings for the NetCDF emissions and mask. Register any new external input field or mask in MAPL. Check whether other inventories, elevated sources or extensions contribute emissions targeted by the intervention. [GCHP input and diagnostic files](https://gchp.readthedocs.io/en/14.2.3/user-guide/configuration-files.html)

## Run and verify

Use identical `HEMCO_Diagn.rc` and `HISTORY.rc` files for both runs. Request agricultural-category and total flux diagnostics and reuse any existing entries with those names. Retain three-dimensional fluxes to check release layers. Example concentration diagnostics include `SpeciesConcVV_NH3`, `PM25`, `AerMassNH4`, `AerMassNIT` and `AerMassSO4`. Use the fields registered for the selected release and mechanism.

```text
# HEMCO_Diagn.rc
EmisNH3_Agriculture NH3 0 101 -1 3 kg/m2/s Agricultural_NH3_flux
EmisNH3_Total       NH3 -1 -1 -1 3 kg/m2/s Total_NH3_flux

# HISTORY.rc, Emissions.fields
'EmisNH3_Agriculture', 'GCHPchem',
'EmisNH3_Total', 'GCHPchem',
```

1. Confirm both runs reach the same planned end time and compare emissions on the same output windows. Verify that target emissions reach zero within the mask as applied by HEMCO on the model grid. Check that exterior cells with no overlap retain baseline fluxes. Compare **total flux − target flux** for both cases and check retained categories cell by cell.
2. Inspect boundary cells separately. The regridded source mask may differ from a reporting region selected by C24 cell centers. Use cell corners, the source mask and baseline fluxes to explain residuals. If target emissions persist in interior cells, inspect lower-priority fallback, other categories for the same species and elevated sources.
3. Align time, units, horizontal coordinates and vertical indexing. Compute the cellwise **baseline − zero-out** difference and receptor average. GCHP 14.2.3 uses different vertical ordering in `Emissions` and concentration diagnostics. Read each collection using its own convention. Deliver both concentration NetCDF outputs, the difference field, grid weights, scenario switches and emission checks. [GCHP 14.2.3 output files](https://gchp.readthedocs.io/en/14.2.3/user-guide/output_files.html)
