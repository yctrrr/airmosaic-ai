# Enterprise data sources and panel construction

**English** | [中文](enterprise_sources_ZH.md)

Use these sources to identify which enterprises report an activity, financial quantity or environmental action in a defined period. Define the population first: listed-company reports, industrial-enterprise statistics and provincial environmental disclosure systems cover different entities.

## Select sources and verify disclosures

Database tables such as CSMAR/RESSET provide structured fields; annual/ESG reports and provincial disclosures provide original narratives and attachments. Keep each table's definitions, original source, reporting boundary, statistical date, publication date and revision separately. Database curation does not make every field a direct transcription of the same original report.

Keep securities codes as text, entity identifiers separate from securities, and parent/subsidiary/facility boundaries explicit. Use entity–period–report-type–version keys. Compare a listing with the saved full report and attachments; retain source references and revision evidence. A missing report, inaccessible report and observed zero are different observations.

Evaluate population coverage, survivor selection, repeated reports, revisions, key validity, units and structural missingness. Listed companies cannot stand for all industrial firms without a sampling argument. A keyword-based candidate list needs review against full report evidence; empty matches can reflect language or classification mismatch. Source disagreement is a review item rather than a reason to overwrite one source automatically.

A report supports only its stated entity, period and boundary. Financial amounts do not establish physical output, and legal identity alone does not establish a cost payer. Preserve quoted evidence and mark unresolved classifications before constructing enterprise panels. Retrieval and file checks are described in the [disclosure skill](../../skills/data_acquisition/01_socioeconomic_natural_change/enterprise-disclosure/SKILL.md) and [CSMAR skill](../../skills/data_acquisition/01_socioeconomic_natural_change/csmar/SKILL.md).

## Construct the enterprise–year panel

Build a comparable enterprise–year panel for activity, energy or financial analysis. Decide whether the observation is a legal entity, consolidated group or production facility; changes in ownership and reporting scope can otherwise look like economic change.

Combine reviewed identity evidence, financial tables, production evidence and statistical benchmarks with explicit source mappings. Preserve original identifiers and text codes. Financial variable names must be mapped to the source's actual definition, currency, price basis and consolidation scope.

1. Deduplicate entity–year–version records and resolve parent/subsidiary overlap before aggregation. Keep proposed identities separate from confirmed ones.
2. Retain reported, derived and filled values in distinct fields with their rule and source. For example, revenue minus pre-tax profit is a derived residual; it is not automatically the same concept as reported operating cost.
3. Accept physical quantities only with period, unit, quantity type and original evidence. Capacity, production, sales and financial revenue measure different things.
4. Map industry/region versions explicitly. If filling from sector growth or calibrating to yearbook totals, state the grouping, denominator, weights, treatment of zeros and minimum supporting observations.
5. Compare original and adjusted distributions as well as province–sector–year totals. Test applicable enterprise-row identities separately from aggregate agreement.

Use [statistical yearbooks and censuses](statistical_yearbooks.md) to check population, period and industry definitions before filling gaps or calibrating aggregates.

## Check calibration and interpret results

Entity merges, duplicated group accounts and mismatched sector versions can dominate apparent trends. Missingness may depend on firm size, survival or disclosure obligations. Independent scaling of revenue, cost and profit can satisfy each aggregate target while breaking row-level accounting identities; report both diagnostics and resolve the chosen accounting convention. Validate calibration on the population it represents rather than treating a benchmark as universal ground truth.

A calibrated panel is a model-assisted estimate, not a new set of enterprise disclosures. Report the observed share, imputed share and affected groups, and retain an unadjusted comparison. Entity identity, production eligibility and economic incidence are separate conclusions. Operational panel assembly requires reviewed task-specific adaptation; no dedicated assembly skill is currently provided.
