# PM2.5 station observations: acquisition, preparation and daily statistics

**English** | [中文](pm25_stations_ZH.md)

Station observations support concentration comparisons, model evaluation and exposure research. Choose hourly publication records, provider daily means or a homogenized daily product for the research question, then check station, time and quality conventions. For operations, see the [PM2.5 station skill](../../skills/data_acquisition/03_atmospheric_transport/pm25-stations/SKILL.md).

## Observation sources and access

The review on 2026-10-26 verified the [Quotsoft single-day example](../../skills/data_acquisition/03_atmospheric_transport/pm25-stations/references/single-day-example.md) and [PANGAEA release and seven-day sample](../../skills/data_acquisition/03_atmospheric_transport/pm25-stations/references/homogenized-download-example.md). The review on 2026-12-02 verified the public OpenAQ archive and authenticated daily API on bounded samples. See the [OpenAQ acquisition example](../../skills/data_acquisition/03_atmospheric_transport/pm25-stations/references/openaq.md).

| Source | Access and coverage | Evidence and gaps |
|---|---|---|
| [CNEMC](https://www.cnemc.cn/) | Official publication; historical exports need an institutional/platform route | No general historical bulk API verified; real-time display is not a multiyear archive |
| [Quotsoft](https://quotsoft.net/air/) | Public nationwide daily station CSV; declared start 2014-05-13, possible gaps; no account/key | One date verified; historical station-table direct link and time/coordinate semantics unresolved |
| [Bai et al./PANGAEA](https://doi.org/10.1594/PANGAEA.917557) | Public 2015–2019 daily gap-filled/homogenized ZIP, CC BY 4.0 | Release, series/location relation and seven-day sample checked; not original hourly observations |
| [OpenAQ](https://explore.openaq.org/) | Global multi-provider PM2.5 measurements. Public S3 archive and API v3 daily means using a registered API key. | Public archive tested across seven countries and daily API tested for one sensor. Inventory station–sensor–days for the target year and check provider terms. |
| [Canada NAPS](https://www.canada.ca/en/environment-climate-change/services/air-pollution/monitoring-networks-data/national-air-pollution-program.html) | Official year/pollutant portal | Separate international extension requiring fields, units, time zone, flags and access review |
| Taiwan historical station tables | Hourly-field preparation interface reviewed | Original endpoint/acquisition records unconfirmed; field names do not establish an API |

Record the original publisher, actual provider and processed-product author separately, and verify permissions and historical coverage for the intended use.

### Quotsoft national station archive

National station measurements are published by CNEMC, archived by Quotsoft and acquired for selected dates before reshaping to long form. The archive preserves third-party copies of published records. Instrument signals, maintenance records and complete per-record source QC require separate evidence.

The provider separates station `china_sites` from city-summary `china_cities` files. Published pattern: `https://quotsoft.net/air/data/china_sites_YYYYMMDD.csv`. This is a source pattern, not a registered tool. Annual packages require actual inventories; declared start dates do not imply completeness.

UTF-8 fields begin `date,hour,type`, then station-code columns. `PM2.5` is hourly concentration and `PM2.5_24h` a 24-hour average, both µg/m³; AQI is an index. Do not treat 24-hour rows as hourly observations or infer station values from city averages.

The checked date matched this schema with labels 0–23 and missing empty cells. Time zone, interval start/end, coordinate reference and historical metadata revision remain unknown. A current station table cannot establish historical relocation positions; retain IDs without guessed coordinates when dated metadata are absent. One date does not validate all history.

Check a bounded sample for malformed content, truncated responses and coverage gaps before expanding the inventory. See the [single-day example](../../skills/data_acquisition/03_atmospheric_transport/pm25-stations/references/single-day-example.md).

### Other channels

| Channel | Public description | Dated review outcome |
|---|---|---|
| [HeQinWill/CNEMC](https://github.com/HeQinWill/CNEMC) | Hourly collection, scheduling example and Archive directory | README only; required coverage, historical metadata and runnable code unverified; do not copy disabled-TLS examples |
| [AQIStudy](https://www.aqistudy.cn/html/about.html) | Hourly updates/historical queries | Direct page returned 403; export rights/interface/history unverified |
| [WAQI historical](https://aqicn.org/historical/) | Historical AQI; separate concentration/hourly request route | Displayed PM2.5 subindices are not µg/m³ concentrations |

A complete dated Quotsoft station table from a verified public direct route remains unresolved. Mainland wide files, Taiwan hourly tables and international sources require their own field and timing checks. TAP, CAMS and satellite retrievals retain their gridded spatial support.

## Global observations via OpenAQ

OpenAQ aggregates ground-level observations from multiple providers. Retain the provider, station ID, sensor ID, coordinates, IANA time zone, monitoring type, observation dates and applicable source attribution. A station can contain multiple PM2.5 sensors and a sensor ID can change over time. Check coverage and coordinate history for the requested year before combining series or matching grids. [OpenAQ platform scope](https://docs.openaq.org/about/about) · [Station metadata](https://docs.openaq.org/resources/locations)

The public archive contains time-ending measurements. Next-day midnight marks the end of the final hourly interval of the preceding local date. Derive the expected hours from that station's local midnight boundaries, including 23- and 25-hour daylight-saving days. Apply a coverage rule suited to the source and study. The OpenAQ demonstration used a 75% research threshold. Inspect sampling intervals before processing native daily or subhourly observations. [Time conventions](https://docs.openaq.org/using-the-api/dates-datetimes) · [Archive format](https://docs.openaq.org/aws/about)

The API `/days` route supplies platform day means and coverage metadata. Read UTC period bounds, convert them with the station's IANA time zone and check the resulting date and duration. Store the API mean and any locally aggregated archive mean with distinct processing identifiers. Compare values and coverage on matched station–sensor–days before treating the series as interchangeable. The [OpenAQ acquisition example](../../skills/data_acquisition/03_atmospheric_transport/pm25-stations/references/openaq.md) shows both routes and an observed difference. [OpenAQ aggregation](https://docs.openaq.org/resources/measurements)

## Provenance and error

| Error source | Research handling |
|---|---|
| Flow, inlet condition, conditioning, calibration and instrument changes | Retain available source flags and maintenance evidence; hourly CSV cannot reconstruct minute-level validity or instrument correction |
| Relocation, renaming, surroundings and point representativeness | Use dated station history and explicit matching; a point does not represent every person or the full grid cell |
| Collection failure, delay, revisions and duplicate retrieval | Separate absent files, hours, station values and quality exclusions; failure is not zero concentration |
| Day/night or weather-dependent availability | Report missing times/seasons and sample composition before/after completeness screening |
| Duplicate hours, moving averages, imputation and outlier removal | Count unique observed hours and preserve original/processed flags; high concentration alone is not an error |

Measurement considerations follow [HJ 817—2018](https://www.mee.gov.cn/ywgz/fgbz/bz/bzwb/jcffbz/201808/t20180815_451405.shtml). [Bai et al. (2020), sections 2–3](https://essd.copernicus.org/articles/12/3067/2020/) discuss discontinuities and processing in that study; these are possible mechanisms, not measured station error sizes.

The 2018 GB 3095 amendment, effective 2019-01-01, expresses particles at actual temperature/pressure and gases at reference conditions. Check retrospective conversion before trend analysis; do not convert by year alone or interpret a definition change as emission reduction. Temperature/pressure evidence and an explicit formula are needed. See the [amendment](https://www.mee.gov.cn/xxgk2018/xxgk/xxgk01/201808/t20180815_629602.html) and [ministry clarification](https://www.mee.gov.cn/xxgk2018/xxgk/xxgk13/202012/t20201201_810844_wh.html).

## Preparing a traceable observation table

Specify source/product/network, dates/stations, pollutant, averaging period, original time zone, units and metadata version. These are research design choices, not a CLI schema.

| Family | Retain |
|---|---|
| Identity | Source, product kind, string station ID, network and metadata version |
| Time | Original date/hour, zone, normalized time and interval/averaging support; unknown is not UTC |
| Observation | Pollutant, value, unit, source flags and missing reason; no invented passed-QC status |
| Processing | Imputation/correction/homogenization status and rule/version, separate from originals |
| Traceability | Relative source file, acquisition date, batch, checksum and station validity |

Unique keys include source/network, station, time and observation type/averaging. Detect overlap/conflicts before retention; joining does not automatically deduplicate.

Join station history by identifier and validity period to distinguish network, location and city membership. Record missing files and intervals, inactive stations, instrument gaps and QC exclusions separately. Keep all-missing groups missing.

## Daily completeness

This source table preserves the review dated 2026-10-26.

| Basis | Requirement | Scope |
|---|---|---|
| [GB 3095—2012 section 6.4/table 4](https://www.mee.gov.cn/ywgz/fgbz/bz/bzwb/dqhjbh/dqhjzlbz/201203/W020250407403788086276.pdf) | At least 20 hourly values or sampling hours for PM2.5 daily mean | Historical evaluation/research adopting that edition with applicable amendments/evaluation rules |
| [GB 3095—2026 chapter 6/table 4](https://www.mee.gov.cn/ywgz/fgbz/bz/bzwb/dqhjbh/dqhjzlbz/202602/W020260225340726552289.pdf), [HJ 663—2026 section 6.1.1](https://www.mee.gov.cn/ywgz/fgbz/bz/bzwb/jcffbz/202602/W020260225383639187925.pdf) | Minimum remains 20 hours; evaluation statistics follow GB 3095 | Effective 2026-03-01, not the edition effective in 2024 |
| [Bai et al. (2020) section 2](https://essd.copernicus.org/articles/12/3067/2020/) | More than 12 valid hours, hence at least 13 | That paper's US embassy/consulate independent validation sample only, not all data or the national criterion |

The [announcement](https://www.mee.gov.cn/xxgk2018/xxgk/xxgk01/202602/t20260224_1144401.html) states effective dates. Regulatory evaluation follows applicable rules; reproduction follows the exact paper/data object; longitudinal research predetermines a consistent policy and explains differences from regulation.

1. Resolve time zone, interval start/end, 0/24 and day assignment. These remain unresolved in the Quotsoft example; 24 rows do not establish a natural day.
2. Select hourly PM2.5 and source-valid finite values. Missing source flags remain unknown; hourly files cannot prove minute-level compliance.
3. Deduplicate source/station/day/hour intervals. Predetermine identical-repeat handling and report conflicting versions rather than treating them as independent observations.
4. Count valid unique observed hours, excluding imputation. Coverage is normally `n_valid_hours/24`; daylight-saving days elsewhere need actual day length.
5. Under a 20-hour policy, require `n_valid_hours >= 20`, averaging valid hours rather than dividing by 24. Otherwise retain `daily_mean=NA`, `daily_valid=false` and `insufficient_valid_hours`.
6. Preserve excluded station-dates, counts and reasons. Report station/month valid days, gaps and sensitivity such as 20-hour versus complete-24-hour cohorts.

Synthetic boundaries: 19 valid unique hours fail; 20 pass; 20 rows with one duplicate give at most 19 hours; 24 missing rows give zero. Counts do not repair missing source/time/instrument evidence.

Retain `n_valid_hours`, `n_expected_hours`, `coverage_fraction`, `daily_valid`, `exclusion_reason`, `quality_policy_id`, `source_qc_status` and `imputed_hours`. Monthly/annual summaries need their own valid-day/month coverage; pooling available hours does not establish a compliant annual mean.

## Homogenized daily series

| Item | Description |
|---|---|
| Dataset | Bai et al. (2020), *A homogenized daily in situ PM2.5 concentration dataset in China during 2015–2019* |
| Publication | [PANGAEA DOI 10.1594/PANGAEA.917557](https://doi.pangaea.de/10.1594/PANGAEA.917557), published 2020-05-18 |
| Method | [ESSD 12, 3067–3080](https://essd.copernicus.org/articles/12/3067/2020/), DOI 10.5194/essd-12-3067-2020 |
| License | CC BY 4.0; cite both release and method paper |
| Provenance | National station measurements → CNEMC publication → author collection/QC/processing → PANGAEA |
| Coverage | 2015-01-01–2019-12-31; 1,309 daily series, µg/m³ |
| Access | Public ZIP from Download dataset; no account or API key |

| File in release | Structure |
|---|---|
| `PM2.5 data in China/Homogenized_PM25_data.txt` | First three lines: title, frequency/unit, date range; line 4 blank; line 5: `Date` and 1,309 series columns; daily wide table follows |
| `PM2.5 data in China/Goelocation.txt` | Preserve provider spelling; two explanatory lines, blank line 3, line 4: `Site_ID Latitude Longitude`; location rows follow |

UTF-8 whitespace-delimited text is not comma-separated CSV. Inspect headers/field counts rather than assuming fixed skips after a release change. The checked 1,309 location IDs uniquely matched concentration columns. Latitude/longitude directions were stated, but the CRS was not explicitly declared; do not label EPSG:4326 as verified.

`S0001` etc. are product-series IDs, not confirmed original national station codes. No mapping to codes such as `1001A` was supplied. Series merging may span relocation; present coordinates do not establish historical identity or position.

Section 3 of the paper describes outlier/missing-value treatment, diurnal-cycle-constrained EOF reconstruction, reference-series change-point detection/distribution adjustment, series merging and postprocessing. Its parameters are study-specific.

Imputation improves continuity without adding independent measurements and may change peaks, variance and temporal dependence. Reference selection affects detected breaks and adjustments; homogenization does not eliminate all measurement/representativeness error. Long-series selection and relocation merging change sample composition. The product cannot independently prove its own reconstruction accuracy; comparisons with national observations must account for shared inputs and station/time overlap.

Use daily changes/comparisons only when the processing assumptions suit the question. Regulatory daily-validity review, hourly events and original missingness require their corresponding original records.

Retain the original ZIP, DOI, acquisition date and integrity evidence. Keep `series_id`, original date, concentration and unit, location and its source, and `product_kind=homogenized_daily` in the long table. Join locations by explicit series ID and check for duplicate or unmatched IDs. Per-value imputation and adjustment flags, valid observed hours and an explicit time zone are unavailable. Keep those fields unknown, use the existing daily values and define coverage for monthly and annual summaries. Resolve date conventions and spatial support before pairing products. See the [homogenized release example](../../skills/data_acquisition/03_atmospheric_transport/pm25-stations/references/homogenized-download-example.md) for retrieval and sample checks.

## Processing and model comparisons

Flag negatives, out-of-range, constant and abrupt records separately; review evidence before removing pollution extremes. Imputation, relocation merging and homogenization produce separate products. Reconstructed values cannot independently validate their own reconstruction.

Before ERA5/CAMS comparison, align UTC/local days, averaging, concentration state, surface definition and spatial support. Model values do not become station observations. Choose station/time validation splits and fit normalization, imputation and bias correction on training data only.

## Handoff and downstream use

For a preaggregated daily product, inspect its original aggregation and count definition before reuse. A source-row count such as `n()` can include missing values or repeated intervals; it cannot be relabelled as valid unique hours, and a daily mean cannot recover the omitted hourly records. Preserve the product's target definition and missingness. An explicitly reviewed engineering pilot may retain declared assumptions, but that decision does not verify metadata or establish regulatory completeness. Use the skill's [daily-product path](../../skills/data_acquisition/03_atmospheric_transport/pm25-stations/references/daily-product.md) when this limited contract is appropriate.

Acquisition evidence includes original files, publisher/provider, release/license, requested/actual coverage, failures, station-table version and integrity checks. Preparation adds long tables, mappings, duplicate/conflict/missingness reports, aggregation policies and valid coverage. Preserve originals.

Downstream 03/04 use needs time/units, original/processed flags, dated coordinates, intended scope, unresolved questions and validation level. Download completion alone does not establish representativeness or health-model suitability.
