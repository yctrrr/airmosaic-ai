# IHME GBD: selecting, acquiring and preparing health data

<!-- README-I18N:START -->

**English** | [中文](ihme_gbd_ZH.md)

<!-- README-I18N:END -->

GBD supports baseline health outcomes and comparisons of disease burden. Define the estimand, release and population before combining its results with exposure data. See [population and health alignment](../shared/population_health.md); acquisition is described by the [GBD skill](../../skills/data_acquisition/04_integrated_impacts/ihme-gbd-results/SKILL.md). Product-source review dated 2026-10-26.

## Provenance and product identity

IHME and the Global Burden of Disease Collaborative Network combine vital registration, surveys, surveillance and research inputs with quality processing and statistical estimation. Results are organized by location, year, age, sex and cause. **Results Tool outputs are synthesized estimates, not individual case records or exclusively observed death-registration counts.**

- Use [GBD Results](https://vizhub.healthdata.org/gbd-results/) to select and export results.
- Use [GBD 2023 resources](https://ghdx.healthdata.org/gbd-2023) and the [source catalog](https://ghdx.healthdata.org/gbd-2023/sources) to trace inputs and versions. Record exported estimates separately from underlying inputs.
- Consult the [GBD 2023 demographic paper](https://pubmed.ncbi.nlm.nih.gov/41092927/) and [disease, disability and risk paper](https://doi.org/10.1016/S0140-6736(25)01637-X). Check each indicator against its own methods and appendices.

The observed page displayed GBD 2023. Release round and study year are different: a 2020 estimate in GBD 2023 need not equal its counterpart in GBD 2021. Prefer one round for the study period; examine method and input revisions before interpreting cross-round differences as health changes.

Use, licensing, citation and export requirements follow [IHME terms](https://www.healthdata.org/data-tools-practices/data-practices/terms-and-conditions) and the product page. A paper's open license does not imply unrestricted rights to all inputs or results. The user handles terms and login; do not share credentials, cookies or task download links.

## Official data scope

GBD 2023 disease, injury and risk estimates cover 1990–2023 and 204 countries and territories, with selected subnational estimates. The study reports 375 diseases/injuries and 88 risks; the cause-of-death study covers 292 causes. Valid combinations have constraints, so multiplying these totals does not give an export row count. Sources: [disease and risk paper](https://doi.org/10.1016/S0140-6736(25)01637-X), [cause-of-death paper](https://doi.org/10.1016/S0140-6736(25)01917-8).

The table also uses the [IHME tools guide, GBD 2021 edition](https://www.healthdata.org/sites/default/files/2024-06/IHME_GBD_2021_DATA_TOOLS_GUIDE_06262024.pdf) to identify product types and channels. That older guide does not establish current IDs, years or account export permissions.

| Product | Outputs and interpretation | Official route or evidence | Project boundary |
|---|---|---|---|
| Cause-specific deaths | Counts, rates and applicable proportions | Results → Cause; 2023 cause-of-death paper, 1990–2023 | One global all-cause count website export verified; other combinations and run-tool remain unverified |
| YLLs | Years of life lost, counts/rates | Results → Cause; 2023 burden study | Measure parameter available; current selections need checking, not individually tested |
| YLDs | Years lived with disability, counts/rates | Results → Cause; 2023 burden study | Same boundary; not individually verified |
| DALYs | Disability-adjusted life years, counts/rates | Results → Cause; 2023 burden study | Do not add DALYs to their YLL/YLD components |
| Incidence and prevalence | Counts and applicable rates/proportions | Results → Cause; tools guide and disease methods | Check cause/age validity; export not verified |
| Risk-attributable burden | Attributable deaths, YLLs, YLDs, DALYs and applicable PAFs | Results → Risk; 2023 risk study | No independent risk ID argument; changing context is insufficient; use the website or adapt the interface |
| Risk exposure | SEV; pollutant concentrations require the corresponding exposure product | SEV entry; risk study and tools guide | No verified dedicated interface; SEV is not PM2.5 concentration |
| HALE | Healthy life expectancy in years | Corresponding Results entry; 2023 burden study | Verify dedicated dimensions, not automatically supported by the cause adapter |
| All-cause mortality and life expectancy | Demographic mortality, life expectancy and related estimates | Round-specific GHDx product; [demographic paper](https://pubmed.ncbi.nlm.nih.gov/41092927/) | Verify tables, years and channel separately; life expectancy is not a rate per 100,000 |
| Population, life tables and fertility | Age/sex population and demographic indicators | Tools guide; Results navigation or GHDx record | Check release and period per product; population export unverified; population_group is not a count switch |
| Other topics | Etiology, injury nature and impairment results where provided | Tools guide and current topic product | Dedicated arguments are missing; manual selection/adaptation required |

Results commonly export CSV, while some products use separate records or asynchronous download tasks. Preserve estimates and available uncertainty bounds. Rounded website cells are not full-precision exports. The source catalog indexes inputs; it does not make every input microdataset publicly downloadable.

## Indicators and dimensions

| Item | Meaning and handling |
|---|---|
| Number | Counts such as deaths or DALYs may be non-integer estimates; do not round each row before calculation |
| Rate | Verify denominator and units; per 100,000 is common, but the selected product governs |
| Percent | Verify denominator and whether values use 0–1 or 0–100 encoding before scaling |
| Age-specific, all-age and age-standardized | Different estimands; do not multiply age-standardized rates by actual population to reconstruct counts or substitute crude all-age rates for age-specific rates |
| All causes, parent and child causes | Hierarchies overlap; do not add all causes to components or sum overlapping parent/child categories |
| Sex and location | Do not add both-sex totals to male/female results or combine global, national and nested subnational totals |
| Cause deaths and risk attribution | Cause deaths are baseline outcomes; pollution attribution requires risk dimensions and a comparative-risk framework |
| Population and population_group | `population_group` is not a population-count switch; confirm the population product, channel and dimensions separately |

Constrain location hierarchy, years, sex, age, cause or risk, measure and metric for the chosen product. Select available subnational locations and retain their relation to national totals. Verify the actual age choices against the 25 fine age groups reported in the paper. Check the year range separately for demographic, life-table and topic-specific outputs.

## Error and uncertainty

- Input coverage, under-registration, diagnosis, coding and registration quality vary. Sparse-data settings rely more heavily on modeling and cross-location/time information.
- Cause classification, unusable-code treatment, covariates, models, population denominators and release revisions affect estimates and comparability.
- Retain `val`, `lower` and `upper`. An uncertainty interval is not simply a survey confidence interval; its width does not identify every input error.
- Aggregations, differences and ratios require joint uncertainty propagation. Adding lower bounds and upper bounds is not a rigorous combined interval, and independence between causes or years cannot be assumed.

Consult the specific round and indicator methods. For example, the [GBD 2023 cause-of-death paper](https://doi.org/10.1016/S0140-6736(25)01917-8) describes percentile-based 95% uncertainty intervals. Do not impose one draw count or error percentage on all products.

## Normalization and validation sequence

1. **Fix the query contract:** record round, context, years, locations, causes/risks, ages, sexes, measure and metric with IDs and labels. Verify a small scope first; historical IDs are syntax examples.
2. **Check the estimand:** returned release and dimensions must match the research contract; do not mix stale-query records or incompatible definitions into one analysis.
3. **Preserve the export:** save the new raw file with non-secret request metadata, acquisition time and checksum. Keep derived tables separate; exclude account details and temporary URLs from shared records.
4. **Define schema and keys:** common fields include dimension IDs/names, year and `val/lower/upper`. Follow the actual export schema. Include round, context and every applicable dimension in the key; do not infer IDs from column order or translated names.
5. **Validate content:** compare requested and returned IDs/labels, counts and missing combinations. Require parsable finite values and `lower ≤ val ≤ upper`. Missing rows are not zeros. Check valid ranges by indicator; structure alone does not establish model accuracy.
6. **Align population and age:** define age boundaries, open-ended groups, infancy groups and denominators explicitly. Use compatible counts and weights when aggregating; averaging age-specific rates does not create an overall rate.
7. **Prepare downstream use:** align age-specific baseline rates with population, concentration and cause definitions required by the risk function. WorldPop and GBD populations are not automatically interchangeable; explain totals, age structures and reference dates.
8. **Handle time and gaps:** prefer a full period from one round. Document and flag interpolation, supplementation or cross-round harmonization rather than applying an old project's year cutoff.

Before health calculations, check risk functions and scenarios using the [health-impact method](health_impacts.md). See the [first-download guide](../../skills/data_acquisition/04_integrated_impacts/ihme-gbd-results/references/first-download-guide.md) for operations, manual steps and the verified website example.

## Download plans and verification

A has passed. B and C are candidate plans, not completed downloads. Define the research task before expanding the scope.

| Stage | Scope | Expected combinations | Purpose |
|---|---|---:|---|
| A: verified connectivity check | GBD 2023; 2023; Global; All causes; All ages; Both; Deaths; Number | 1 | Fresh result, ZIP acquisition and CSV content verified |
| B: small China table | 2019/2023; China; ischemic heart disease; All ages; Both; Deaths; Number and Rate | Up to 4 | Check country, years and count/rate distinctions after verifying options |
| C: candidate health-model baseline | 2000–2023; China; six candidate causes; male/female; 15 groups from 25–29 to 95+; Deaths; age-specific Rate | Up to 4,320 | Age-specific baseline mortality; confirm risk-function, cause and age applicability |

C's candidate causes are ischemic heart disease, stroke, COPD, tracheal/bronchus/lung cancer, lower respiratory infections and type 2 diabetes. This is not a universal PM2.5-model cause set. Adapt the plan if the selected risk function requires children, other ages or different cause definitions.

Count combinations as locations × years × causes × sexes × ages × measures × metrics. Inapplicable combinations may reduce actual rows. The estimate and bounds are fields in a record, not three extra records. Do not begin with every cause, age and location.

### Verified website export

On 2026-10-26, scope A passed the official website route: fresh result checked at 21:00, export submitted at 21:02, 717-byte ZIP acquisition confirmed at 21:05, and one-record/18-column CSV validation completed at 21:05:42. Times are Beijing time (UTC+8). Follow the [verified guide](../../skills/data_acquisition/04_integrated_impacts/ihme-gbd-results/references/first-download-guide.md). No task CDP session was confirmed for a real `ihme_gbd_fetch_results` call.

The user handled access verification. No authentication state was copied or internal endpoint used to replace verification. Only the new export was inspected, not existing research data.
