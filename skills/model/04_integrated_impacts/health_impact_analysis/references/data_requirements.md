# Prepared health inputs

**English** | [中文](data_requirements_ZH.md)

The new lookup workflow accepts three UTF-8 CSVs, with unique keys, no missing required values and the following exact scientific meanings. Extra columns are ignored; extra mortality rows are reported as unused. Exposure and population must have identical location/year support. Each eligible population stratum must match every selected cause; no year substitution or intersection-only matching is allowed. Only the strata supplied in population are assessed; their completeness against a research population is a task responsibility.

| Table | Required columns | Unique key |
|---|---|---|
| Exposure | `location_id,year,concentration_baseline,concentration_scenario` | location_id, year |
| Population | `location_id,year,sex,agegroup,population` | location_id, year, sex, agegroup |
| Mortality | `location_id,year,sex,agegroup,endpoint,mortality_rate` | previous key + endpoint |

- `location_id`: nonempty text identifier. The CLI preserves leading zeros. Prepare spatial matching before calculation and record grid/region definitions; there is no automatic coordinate, raster, boundary or area-weighting operation.
- `year`: positive integer, matching all three inputs. A release year does not replace the mortality/exposure year.
- Concentrations: finite annual mean PM2.5 in µg/m³, within the selected table domain before reference flooring. No O3, daily peaks, silent rounding, capping or extrapolation.
- `sex`: `male` or `female`. Both-sex and separate-sex rows cannot be mixed; pooled risk curves are applied to matched separate-sex counts and rates.
- `agegroup`: five-year lower bounds 0,5,…95; 95 is 95+. An aggregated 80+ row must first be split using documented population/rate inputs, or evaluated in a separately reviewed aggregation method; it must not be relabelled age80, which here means80–84.
- `population`: finite nonnegative stratum persons, not fractions or density. Convert joint versus within-sex fractions upstream with their correct denominator. Do not multiply fractions by an ambiguous total.
- `mortality_rate`: finite nonnegative annual cause-specific deaths per100,000 matched persons, observed at baseline exposure; not age-standardized rates or death counts. Do not sum fine-age rates.

## Model support

| Model | Required lowercase endpoints | Eligible ages / source mapping |
|---|---|---|
| `GEMM-5COD` | `copd,ihd,lc,lri,stroke` | all25+; IHD/stroke use five-year curve columns through75, then source80 for ages80/85/90/95; other causes use ALL |
| `GEMM-total` | `ncd+lri` | 25+; age-specific columns with the same explicit80+ rule |
| `MRBRT2019` | `copd,dm,ihd,lc,lri,stroke` | LRI0+; all other causes25+; IHD/stroke use actual columns25…95, other causes ALL |

`lc` is lung cancer; `dm` must match the source diabetes endpoint (type2 applicability requires provenance review); `ncd+lri` is the broad noncommunicable-disease plus lower-respiratory-infection baseline. Do not combine GEMM-total with its component causes. MRBRT workbook LBW/PTB columns are birth outcomes and are excluded from this mortality engine. Source ALL curves do not override explicit age eligibility.

The model may exclude children or particular child endpoints. Coverage counts each input person once for at least one eligible endpoint, not once per cause. Preserve excluded counts and endpoint-specific support. A child-only location has zero modeled GEMM burden and reported exclusion; the whole task must contain at least one eligible stratum.

## Lookup and task records

Use [external lookup formats](exposure_response.md) and explicit [configuration](operations.md). Source versions, reference concentration and the GEMM80+ mapping are required task choices. LOW/MEAN/UP must align, be positive/finite and satisfy LOW≤MEAN≤UP. Missing causes, duplicated keys, warnings during parsing and invalid RR stop before outputs. Function/CLI checks cannot verify whether a valid-looking row actually belongs to the declared source population or whether a user's year/units label is truthful.

Keep raw population, GBD releases, exposure and original project results unchanged. The new prepared schema is separate from the historical templates' RDS/fraction/environment-variable interface; those templates remain available for manual task-copy adaptation and disabled as tools. See [operations](operations.md) for results and checks.
