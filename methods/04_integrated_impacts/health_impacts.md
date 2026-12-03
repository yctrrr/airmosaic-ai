# PM₂.₅ health risk estimation and contribution decomposition

**English** | [中文](health_impacts_ZH.md)

Select a compatible exposure–response model and baseline mortality definition to estimate long-term PM₂.₅-attributable deaths and differences between concentration scenarios. Use [health risk contribution decomposition](#health-risk-contribution-decomposition) to compare periods with their own populations and mortality rates. See the [health skill](../../skills/model/04_integrated_impacts/health_impact_analysis/SKILL.md) for configuration, source records and calculation steps.

## Select the estimand and response model

| Family | Meaning and selection requirement |
|---|---|
| GEMM | Burnett et al. (2018), outdoor-air cohort evidence. NCD+LRI and five cause-specific models are alternative endpoint constructions; never add their burdens together. Select the exact age parameters, inclusion/exclusion of the Chinese cohort, reference exposure and uncertainty implementation. |
| MR-BRT / GBD2019 | Meta-regression with Bayesian priors, regularization and trimming estimates version-specific risk curves. It is a curve-estimation framework, not an exposure dataset; evaluating an existing MRBRT2019 lookup does not refit it. Select the exact cause/age support and source release separately from IER or GEMM. |
| IER | Burnett et al. (2014) and subsequent version-specific updates integrate risk evidence from multiple particle sources. Select the exact release, cause/age parameters and counterfactual distribution. An IER table cannot be relabelled GEMM. |
| Log-linear | A published RR for concentration increment ΔC implies β = ln(RR_ΔC)/ΔC. With a task-defined reference C0 and declared below-reference rule, RR(C; C0) = exp[β × max(C−C0, 0)]. The floor is an assessment assumption, not proof of a biological threshold. A constant slope is not a complete nonlinear GEMM/IER model. |

The historical WHO HRAPIE 2013 recommendation for annual mean PM2.5 and natural-cause mortality at ages 30+ is a bounded log-linear entry, not a default for every region or current evidence. WHO published HRAPIE-2 in 2025; new studies should review it and justify their chosen version. Available real parameters, provenance and unresolved restrictions are described in the skill's [ER source record](../../skills/model/04_integrated_impacts/health_impact_analysis/references/exposure_response.md).

## Match exposure, population and outcomes

Use long-term annual mean PM2.5 in µg/m³ on declared spatial support, with a documented averaging period and coverage. An annual field is a proxy for long-term exposure; immediate realization of a long-term risk contrast requires an explicit lag/steady-state assumption. Population, baseline rates and scenarios must have compatible years, locations and age/sex definitions. Missing exposure is not zero. Corrections and resolution changes belong in the [transport handoff](../03_atmospheric_transport/geos_chem.md).

Check **pollutant, statistic, period and unit** before accepting any model output. AQ-Bench's `o3_average_values` is a 2010–2014 average O3 target in ppb. It cannot feed these PM2.5 functions. Ozone needs its own verified response function and matching exposure statistic; a multiyear mean is not a seasonal mean of daily maximum 8-hour concentrations. Merely renaming columns or converting units does not resolve this mismatch.

Baseline rates must match cause, sex, age, geography, metric and period. Natural-cause/all-cause definitions, NCD+LRI and cause-specific baselines are not interchangeable. Sum mutually exclusive causes only; do not add natural-cause burden to its component diseases or short-term mortality to overlapping long-term mortality. Joint age-sex population fractions multiply total population; within-sex fractions multiply sex-specific population. Both-sex totals and separate sex strata are alternatives. Combine fine-age rates with matched population weights, never by adding rates. If RR varies by fine age, calculate attributable counts before aggregating. Keep explicit 80+ weights and age mapping; aggregate 25+ curves and fine-age rows are alternatives.

## Attributable mortality and avoided mortality

For grid g and mutually exclusive age-sex/cause strata (s,c), observed baseline death count B = P × m/100000, where m is deaths per 100,000 matched persons per year. For RR relative to the declared reference:

```text
AF(C) = 1 − 1/RR(C)
D_attributable(C) = sum_g,s,c [B_g,s,c × AF_g,s,c(C)]
```

A rate is not a count; a five-year rate is not automatically an annual rate. Check the source denominator and exposure period before multiplication.

Record whether m is the observed rate at baseline exposure C_baseline, a fixed set of matched stratum-specific rates, or a reference-exposure rate. These meanings cannot be silently interchanged. Do not multiply an age-standardized rate by actual population to reconstruct deaths. With an unnormalized risk function, baseline attributable deaths are B_baseline × [1 − RR(C0)/RR(C_baseline)]; the AF above assumes RR(C0)=1. If using counterfactual deaths B_C0 instead, the corresponding excess is B_C0 × [RR(C)/RR(C0) − 1], not B_C0 × AF(C). These identities assume compatible risk scaling. The following scenario ratio is an algebraic derivation from multiplying baseline deaths by the relative scenario risk, conditional on risk transferability and fixed other causes of mortality; it is not a new epidemiological estimate.

Declare which paired-scenario estimand is used:

- **Difference of fixed-rate attributable burdens:** hold P, matched stratum-specific m, risk functions and valid support fixed, and report D(C_baseline) − D(C_intervention). This is a fixed-rate accounting contrast.
- **Risk-scaled avoided deaths from observed baseline mortality:** under the same causal/steady-state assumptions, hold baseline death count B_baseline fixed and use B_baseline × [1 − RR(C_intervention)/RR(C_baseline)]. For a log-linear model without a reference crossing, this becomes B_baseline × [1 − exp(−β × (C_baseline−C_intervention))]. It generally differs from the fixed-rate AF difference because the latter does not rescale scenario baseline mortality.

Choose one consistently and label it; do not silently substitute one for the other. A reduction to the model reference makes them coincide when B is the observed baseline count. Preserve negative avoided deaths for worsened exposure. Separate demographic or baseline-rate changes from exposure-only effects. A modeled scenario contrast does not establish an empirically identified policy effect.

## Health risk contribution decomposition

Decompose the change in PM₂.₅-attributable deaths between two periods into contributions measured in deaths. The four factors are population size, age–sex composition, observed cause-specific mortality rates and ambient exposure. Specify the study area, causes and eligible ages. Align spatial units and strata, and use the same exposure–response model, curve branch and reference concentration at both endpoints. Estimating a policy effect requires a separate counterfactual design.

### Define the two burdens

For location g, age–sex stratum a and cause c, use annual deaths D = N × s × m × AF, where N is the location's population in the supplied age–sex universe, s is the stratum share of N, and m is the observed cause-specific mortality rate at that period's exposure, expressed per person-year. Divide input rates per 100,000 person-years by 100,000. Use AF = 1 − RR(C₀) / RR(max(C, C₀)) for annual ambient concentration C and reference C₀ in the modeled range. Apply the same below-reference rule in both periods. Require a common population universe, distinct age–sex strata, matched cause-specific rates and a valid risk curve for each eligible stratum. Report eligible population coverage. An ineligible age can contribute to the population denominator if it is part of the declared universe.

Change is end-year burden minus start-year burden, in deaths. Sum the stratum counts before interpreting area totals. Population size here changes at each location, so its contribution can reflect redistribution among locations. It is distinct from within-location age–sex composition. Choose one cause set and use mutually exclusive cause groups for a combined total. In particular, GEMM NCD+LRI and GEMM five-cause totals are alternative outcome definitions.

### Average the order of factor replacement

Build 16 combinations of four factors by taking each value from the start or end year. For each factor, take the marginal change as it switches to the end year over every subset of the other three. For a subset of size k, use weight 1 / (4 × choose(3, k)). This is equivalent to averaging over all 24 replacement orders. The all-start and all-end combinations are the two burdens. The four contributions sum to their difference, with interactions shared by the factors under this rule. A positive contribution increases burden under the declared accounting model.

Mixed-year combinations are arithmetic quantities. An exposure change in this calculation holds other factors at their assigned endpoint values, including the observed mortality rates for those endpoints. It differs from risk-scaled avoided deaths under a prospective concentration scenario.

### Check and report

Verify the endpoints, closure by stratum and reporting aggregate, and the result when only one factor changes. Retain newly unmatchable areas or strata as an explicit scope problem to resolve before making comparisons. Report separate risk-curve sensitivity branches. For uncertainty intervals, repeat the entire decomposition on matched draws across periods, factors and strata so shared uncertainty is preserved.

The household fuel transition study also changes fuel-use shares as a fifth factor and averages 120 orders. Reproducing that application requires defining overlapping indoor and outdoor exposure and the joint risk and attribution rules. [Household fuel study and Supplementary Note 3](https://pubs.acs.org/doi/10.1021/acs.est.3c03276?goto=supporting-info)

The [direct R procedure](../../skills/model/04_integrated_impacts/health_impact_analysis/references/burden_decomposition.md) implements the four-factor ambient case.

## Uncertainty and scientific checks

Validate RR=1 gives zero burden; identical scenarios give zero difference; hand arithmetic and `/100000` conversion agree; joins are complete and unique; excluded population is reported; grid totals match disjoint regional sums. Require the exact selected endpoint/age set rather than silently retaining only an intersection. Stop for unsupported concentration ranges, missing curve branches or ambiguous age labels. Never silently cap concentration at 200 or replace unmatched risk with zero.

Report response uncertainty separately from exposure, mortality and population uncertainty. RR confidence limits are not raw population-risk quantiles. For nonlinear models, preserve source draws/covariance and paired draws across scenarios; separate curve pointwise limits do not automatically produce a confidence interval for a regional sum or scenario difference. A slope-only log-linear interval remains conditional on all other inputs.

## Implemented lookup assessment

The [direct R workflow](../../skills/model/04_integrated_impacts/health_impact_analysis/references/operations.md) evaluates local GEMM-5COD, GEMM-total or MRBRT2019 lookup tables; it does not fit epidemiological response models. The two simplified workbooks remain external. Match a task-selected reference concentration C0 and evaluate R(C)/R(C0); raw RR need not equal one at that reference. The supported below-reference rule evaluates both scenarios at max(C,C0), a declared assessment convention rather than a biological safety claim. Linear RR interpolation is limited to the actual table domain.

The interface requires actual five-year age-sex population counts and observed baseline annual mortality rates. It calculates fine-age/cause counts before summing. GEMM IHD/stroke/NCD+LRI source curves at80+ are explicitly reused for input ages80–84,85–89,90–94,95+; the populations and rates of these groups remain separate. This is a declared mapping assumption, not evidence that their risks are identical. The local GEMM route assesses25+; MRBRT2019 assesses LRI at0+ and the remaining five causes at25+, using actual IHD/stroke age columns through95. ALL source columns are not permission to use every age. Birth outcomes LBW/PTB are excluded. Check the complete selected support, including diabetes for MRBRT and a separate NCD+LRI baseline for GEMM-total. Totals with different eligible people or causes must not be interpreted as pure curve differences.

Both paired estimands above are available as explicit configuration choices. For each LOW/MEAN/UP branch the same people, rates and branch are used in both scenarios. In `risk_scaled_avoided`, the implementation rescales scenario deaths to B_scenario = B_baseline × R(C_scenario)/R(C_baseline), then subtracts its attributable burden from the baseline burden; this equals the avoided-death ratio above. In `fixed_rate_attributable_difference`, both burdens use B_baseline. Curve branch differences remain sensitivity cases, not a joint confidence interval, and may be ordered differently for a scenario contrast.

Synthetic regressions and three-model/two-estimand sandbox calculations using real lookup files passed arithmetic, common-row RR comparison and aggregation checks. No real population/mortality estimate was tested or scientifically accepted. Legacy templates and original project calculations/results are preserved; their disabled run-tool status is unchanged. Lookup origin, cohort variant, licence, study population completeness and real-input validity still require task review.

## Primary sources

- [Burnett et al. 2018, GEMM](https://doi.org/10.1073/pnas.1803222115) and its [author data repository](https://github.com/mszyszkowicz/DataGEMM).
- [Burnett et al. 2014, IER](https://doi.org/10.1289/ehp.1307049).
- [IHME GBD2019 air-pollution methods](https://www.healthdata.org/sites/default/files/disease_and_injury/gbd_2019/topic_pdf/risk/85.pdf) and [MRTool documentation](https://mrtool.readthedocs.io/en/latest/).
- [WHO HRAPIE 2013](https://iris.who.int/handle/10665/153692), Table 1; [HRAPIE author summary, Table 1](https://pmc.ncbi.nlm.nih.gov/articles/PMC4480843/).
- [WHO HRAPIE-2 2025](https://www.who.int/publications/i/item/9789289062633).

GBD Results baseline mortality acquisition does not supply ER curves. Select a verified response version explicitly. Catalogued legacy templates remain disabled in run-tool; use the direct lookup workflow for its declared support. Integration checks do not establish scientific acceptance.
