# Socioeconomic inequality in ambient PM₂.₅ exposure

<!-- README-I18N:START -->

**English** | [中文](exposure_inequality_ZH.md)

<!-- README-I18N:END -->

Which socioeconomic groups breathe higher concentrations, which sources contribute to the gaps, and how do these gaps change over time? Use aligned annual concentrations, population and a socioeconomic ranking indicator on a common grid. For gridded GDP per capita, group statements refer to the economic conditions of places where people live. Individual socioeconomic status requires a corresponding individual measure. [Source-specific PM₂.₅ study](https://doi.org/10.1016/j.jhazmat.2026.142141)

## Define who is compared

Rank cells separately within each analysis area. A fixed ranking based on a multi-year GDP-per-capita average in constant prices gives a stable comparison of groups of places. Annual re-ranking describes each year's socioeconomic distribution, with membership allowed to change. Use grid-count quintiles for groups of places or population-weighted bins for groups closer to equal numbers of residents. Tied GDP values should share a rank. Whole cells and ties can make group sizes uneven. Report group counts and populations. For a population-grouping sensitivity with fixed membership, use population weights from a stated reference year for the assignment.

Use the same matched cells across compared years and included sources. Report the input and retained population for each area and year. Document missingness and assess whether the supported population still represents the intended area.

## Report complementary metrics

- **Population-weighted exposure** to source s in group g is PWE(g,s) = Σ(NᵢCᵢ,s) / ΣNᵢ. The same calculation on all matched cells yields PWE(all,s). Use each year's population weights.
- **Absolute gap** is PWE(g,s) − PWE(all,s), in µg/m³. Across groups, the population-weighted gaps sum to zero.
- **Exposure disparity index (EDI)** divides the absolute gap by the sum of whole-area PWE for an explicit source set. The published case uses five included anthropogenic sectors. Use the same denominator for all source numerators in an area and year. A total-exposure analysis can use the total alone. Avoid counting both the total and its components in the denominator. EDI is undefined when that denominator is zero.
- **Concentration index (CI)** is 2 covᵥ(C,R) / meanᵥ(C), with weights v proportional to population and R the fractional socioeconomic rank, using population-weighted midranks for ties. With low-to-high ranking, negative CI indicates higher concentration toward the lower-ranked end. Reversing the rank reverses its sign. With fixed socioeconomic ordering, relative population ranks can still shift as population changes. CI is undefined when the source mean is zero. [Concentration index formulation](https://pmc.ncbi.nlm.nih.gov/articles/PMC4819995/)

Across years, interpret EDI together with the absolute gap because the denominator can also change. For signed source differences, the absolute gap remains interpretable given the declared scenario sign convention. A relative concentration index needs a nonnegative exposure measure. Likewise, use nonnegative components and a positive denominator for EDI. Source concentrations are inputs from a separately documented source attribution analysis.

The [exposure inequality skill](../../skills/model/04_integrated_impacts/exposure_inequality/SKILL.md) provides point estimates, a coverage table and group-gap plots. A defensible uncertainty interval requires matched exposure and population draws or a sampling design appropriate to the spatial dependence.
