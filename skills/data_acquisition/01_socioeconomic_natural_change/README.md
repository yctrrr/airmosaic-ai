# 01: Socioeconomic and Natural Change

<!-- README-I18N:START -->

**English** | [中文](README_ZH.md)

<!-- README-I18N:END -->


Activity, energy, technology, population and natural conditions. WorldPop supports run-tool. ERA5, CAMS EAC4 and forecasts offer website/API guidance and verified small examples, without runner adapters. CSMAR and yearbook operations require an explicitly selected local private package; energy and enterprise disclosure need adaptation.

## Entry points

- [Statistical yearbooks and censuses](ind_yearbook/SKILL.md). Industrial-yearbook templates require the local private extension.
- For enterprise data, see [enterprise disclosure](enterprise-disclosure/SKILL.md) or [CSMAR](csmar/SKILL.md). CSMAR operations require the [local private extension](../../../harness/usage/local-capabilities.md).
- [WorldPop](worldpop/SKILL.md)
- [Energy preparation](energy-balance/SKILL.md)
- Copernicus data: [common download guide](../../../harness/usage/copernicus-downloads.md) · [ERA5 meteorology](era5/SKILL.md) · [CAMS composition](cams/SKILL.md)

Choose observations, reanalysis or forecasts by the question, verify variables/time/grid/units, then follow the relevant skill. ERA5/EAC4/forecasts have one primary home here, referenced by 03/04. Station observations remain in [stage 03](../03_atmospheric_transport/pm25-stations/SKILL.md).

## Workflow and handoff

Follow the [four-step workflow](../../../harness/four-step-workflow.md): confirm scope, choose methods, check prerequisites and hand off validated artifacts. See the [stage methods](../../../methods/01_socioeconomic_natural_change/README.md) and [shared methods](../../../methods/shared/README.md).

Documentation maintenance reads descriptions and interfaces only, not original data. Actual execution depends on tool manifests; directories and SKILL.md do not register tools.

Follow the [asset contract](../../../harness/assets.md): experimental results remain with their project. Human scientific review determines whether selected outputs can enter assets; the internal asset layout is deferred.
