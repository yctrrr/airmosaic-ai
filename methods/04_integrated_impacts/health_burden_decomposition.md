# Decompose changes in ambient PM₂.₅ health burden

<!-- README-I18N:START -->

**English** | [中文](health_burden_decomposition_ZH.md)

<!-- README-I18N:END -->

How much of the change in attributable deaths between two years is associated with population size, age–sex composition, observed mortality rates and ambient exposure? Define the study area, modeled causes and eligible age ranges first. Align the two periods on the same spatial units and strata, and use the same exposure–response model, curve branch and reference concentration. This is an accounting decomposition. A policy effect requires a separate counterfactual study design. [Health impact and paired-scenario estimands](health_impacts.md)

## Define the two burdens

For location g, age–sex stratum a and cause c, use annual deaths B = N × s × m × AF, where N is the location's population in the supplied age–sex universe, s is the stratum share of N, and m is the observed cause-specific mortality rate at that period's exposure, expressed per person-year. Use AF = 1 − RR(C₀) / RR(max(C, C₀)) for annual ambient concentration C and reference C₀ in the modeled range. Apply the same below-reference rule in both periods. Require a common population universe, distinct age–sex strata, matched cause-specific rates and a valid risk curve for each eligible stratum. Report eligible population coverage. An ineligible age can contribute to the population denominator if it is part of the declared universe.

Change is end-year burden minus start-year burden, in deaths. Sum the stratum counts before interpreting area totals. Population size here changes at each location, so its contribution can reflect redistribution among locations. It is distinct from within-location age–sex composition. Choose one cause set and use mutually exclusive cause groups for a combined total. In particular, GEMM NCD+LRI and GEMM five-cause totals are alternative outcome definitions.

## Average the order of factor replacement

Build 16 combinations of four factors by taking each value from the start or end year. For each factor, take the marginal change as it switches to the end year over every subset of the other three. For a subset of size k, use weight 1 / (4 × choose(3, k)). This is equivalent to averaging over all 24 replacement orders. The all-start and all-end combinations are the two burdens. The four contributions sum to their difference, with interactions shared by the factors under this rule. A positive contribution increases burden under the declared accounting model.

Mixed-year combinations are arithmetic quantities. An exposure change in this calculation holds other factors at their assigned endpoint values, including the observed mortality rates for those endpoints. It differs from risk-scaled avoided deaths under a prospective concentration scenario.

## Check and report

Verify the endpoints, closure by stratum and reporting aggregate, and the result when only one factor changes. Retain newly unmatchable areas or strata as an explicit scope problem to resolve before making comparisons. Report separate risk-curve sensitivity branches. For uncertainty intervals, repeat the entire decomposition on matched draws across periods, factors and strata so shared uncertainty is preserved.

The household fuel transition study also changes fuel-use shares as a fifth factor and averages 120 orders. Reproducing that application requires defining overlapping indoor and outdoor exposure and the joint risk and attribution rules. [Household fuel study and Supplementary Note 3](https://pubs.acs.org/doi/10.1021/acs.est.3c03276?goto=supporting-info)

The [direct R procedure](../../skills/model/04_integrated_impacts/health_impact_analysis/references/burden_decomposition.md) implements the four-factor ambient case.
