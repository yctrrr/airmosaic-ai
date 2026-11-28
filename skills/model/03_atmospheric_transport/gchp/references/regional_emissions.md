# Replace anthropogenic emissions over China with MEIC in GCHP

**English** | [中文](regional_emissions_ZH.md)

Generate two [native GCHP run directories](setup.md) from the same release. Use a global inventory such as CEDS in the baseline. In the replacement case, use MEIC for matching anthropogenic sources within China and retain the global background elsewhere. Edit the target entries in the native configuration and retain the meteorology, auxiliary chemistry fields and other emissions. The following walkthrough uses industrial SO₂. Adapt the paths and identifiers to the selected release and data.

## 1. Map sectors and species

List the sources to replace, such as agriculture, power, industry, residential sources and road transport. Compare coverage by sector, including where industry solvents, waste and non-road transport are assigned. Replace only the combinations with matching coverage. For each combination, record the NetCDF variable, target model species, mass basis and units, horizontal grid, year and month, time profiles and release layer. Check the mass basis and mechanism species for NOₓ and VOCs to avoid duplicate conversions. Handle shipping, aviation, fires and natural sources separately where they are outside the replacement scope. [Custom emissions with HEMCO](https://gchp.readthedocs.io/en/14.8.0/geos-chem-shared-docs/supplemental-guides/custom-emissions-guide.html)

## 2. Set the replacement scope in `HEMCO_Config.rc`

1. Find the `Species`, `Cat` and `Hier` of the global entry to replace. For the same species and category, the higher `Hier` regional field supersedes the lower `Hier` background within its mask. If multiple sectors share a `Cat`, assign a separate category to the target sector in both cases and update the diagnostic category. Check the baseline flux after recategorization to confirm that coverage for other sectors and existing regional inventories still works as intended.
2. Register a China mask in `MASKS`. Inspect its bounds, values and coastlines, and add its ID to the MEIC entry's `ScalIDs`. Check the diurnal and vertical profiles and other scale factors against the inventory's time and space definitions.
3. Enable the added entry only in the replacement case. The snippet assumes industrial SO₂ has category `101` and the global entry has hierarchy `5`. The IDs `101` and `1009` are examples. Check their roles and collisions in the selected configuration. Keep other sectors' entries and switches consistent.

```text
# BASE EMISSIONS
# ExtNr Name           sourceFile                          sourceVar sourceTime          CRE SrcDim SrcUnit Species ScalIDs Cat Hier
0 MEIC_SO2_IND         $ROOT/MEIC/$YYYY/industry.nc     SO2       2000-2020/1-12/1/0 C   xy     kg/m2/s SO2     1009    101 56

# MASKS
# ScalID Name          sourceFile                          sourceVar sourceTime  CRE SrcDim SrcUnit Oper LonLatRange
1009 CHINA_MASK        $ROOT/MASKS/China_mask.generic.1x1.nc MASK     2000/1/1/0 C   xy     1       1    70/10/150/60
```

Reuse the existing mask name, ID and input mapping if the native template already has a suitable mask. Check real zero-emission cells, missing cells and locations outside the region so missing coverage or coastal gaps are handled explicitly. A sector-off experiment both inside and outside China requires disabling that sector in both inventories. [Categories, hierarchy and masks](https://hemco.readthedocs.io/en/stable/hco-ref-guide/hemco-config.html)

## 3. Register inputs in `ExtData.rc`

GCHP 14.8 fullchem uses MAPL `ExtData.rc` to read files. Register each added emission field and mask under the same name as its HEMCO entry. Set the path, file variable, units and time pattern. In this example, `HcoDir` points to a prepared HEMCO data directory, and `industry.nc` is an annual file with 12 month-start time values for the specified year. In the emission row, `N` selects the actual year, `Y` enables conservative flux regridding, and the `F` prefix holds the field constant between updates. Follow the selected reader's mapping rules for monthly climatology, different time encoding or other GCHP releases.

```text
MEIC_SO2_IND kg/m2/s N Y F%y4-%m2-01T00:00:00 none none SO2 ./HcoDir/MEIC/%y4/industry.nc
CHINA_MASK   1       N Y -                      none none MASK ./HcoDir/MASKS/China_mask.generic.1x1.nc
```

Use `ncdump -h` to check variables, dimensions and units and `ncdump -v time` to confirm monthly coverage. Verify that the global background inputs remain readable for the full period. When interpolating in time, check the samples that bracket the start and end, including files across month or year boundaries. [GCHP configuration files](https://gchp.readthedocs.io/en/14.8.0/user-guide/configuration-files.html)

## 4. Check emissions, then compare concentrations

1. Configure species and category emission diagnostics in `HEMCO_Diagn.rc` and add the corresponding fields to the `Emissions` collection in `HISTORY.rc`. The example keeps fluxes at all levels for `Cat=101` base SO₂ emissions. Use the same window for both cases. Check that MEIC replaces the background inside the region, the background remains outside, and boundary cells have neither gaps nor double counting. Integrate fluxes with cell areas and time weights, then compare sector totals in common units.

   ```text
   # HEMCO_Diagn.rc
   EmisSO2_Industry SO2 0 101 -1 3 kg/m2/s Industrial_SO2_flux

   # HISTORY.rc — append to Emissions.fields
   'EmisSO2_Industry', 'GCHPchem',
   ```

2. Choose concentration fields in `HISTORY.rc`, such as `PM25` from `AerosolMass`. Use the same model release, meteorology, initial state, grid and diagnostic window. Compute `replacement − baseline` at the same surface level and report the units, time window, area-weighted regional change and spatial pattern. Concentrations outside the region can respond through transport and chemistry. Check emissions diagnostics to confirm that the source fluxes there remain unchanged. [GCHP outputs and vertical levels](https://gchp.readthedocs.io/en/14.8.0/user-guide/output_files.html)

To remove a sector inside the replacement region, use the paired [emission zero-out guide](emission_zero_out.md).
