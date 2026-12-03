# 03: Atmospheric Transport and Chemistry

<!-- README-I18N:START -->

**English** | [中文](README_ZH.md)

<!-- README-I18N:END -->


## GEOS-Chem simulation

See the [GEOS-Chem simulation method](../../../methods/03_atmospheric_transport/geos_chem.md) to choose a model for the research question.

- [GEOS-Chem](geos-chem/SKILL.md) covers Classic and the chemistry component of Adjoint.
- [GCHP](gchp/SKILL.md) covers global and stretched-grid forward runs. The native setup guide is a reference awaiting a project run.

## Workflow and handoff

Follow the [four-step workflow](../../../harness/four-step-workflow.md): confirm scope, choose methods, check prerequisites and hand off validated artifacts. See the [stage methods](../../../methods/03_atmospheric_transport/README.md) and [shared methods](../../../methods/shared/README.md).

Documentation maintenance reads descriptions and interfaces only, not original data. Actual execution depends on tool manifests; directories and SKILL.md do not register tools.

Follow the [asset contract](../../../harness/assets.md): share data by stage, actual name and version; group results by project and run, referencing the same data across stages. Registration uses compute/check, human review and a fresh data version.
