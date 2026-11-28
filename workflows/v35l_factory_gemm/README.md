# Factory emissions to GEMM mortality gradients

**English** | [中文](README_ZH.md)

Use this workflow to reproduce the three-hour synthetic GEOS-Chem v35l test. It combines the [GEOS-Chem skill](../../skills/model/03_atmospheric_transport/geos-chem/SKILL.md) and the [health-impact skill](../../skills/model/04_integrated_impacts/health_impact_analysis/SKILL.md). The [method](../../methods/03_atmospheric_transport/geos_chem.md) defines the gradient, response and applicability.

| Step | Input | Handoff |
| --- | --- | --- |
| Build the optional profile | Public v35l source and the original chemistry-component setup | A separately built executable with the factory and feedback patches |
| Prepare model and health inputs | Compatible GEOS-FP fields, artificial restart, permitted GEMM-total workbook and bundled synthetic schedule/receptors | Clean native run seed, synthetic strata and native `objective.dat` |
| Run model cases | Same executable, seed, forcing and emissions mapping | One forward/reverse baseline, 16 coupled forward-only perturbations and a 12-element baseline gradient |
| Recalculate and check | Forward surface PM₂.₅ proxy, same GEMM workbook and synthetic strata | R objective by receptor, eight centered differences, and gradient comparison and acceptance files |

Use the [factory GEMM guide](../../skills/model/03_atmospheric_transport/geos-chem/references/factory_gemm.md) for the exact commands, configuration and outputs. The workflow calls scripts explicitly and writes new external results. The original initial-NOₓ benchmark has its own profile, executable and outputs.

The sandbox validated this workflow only for **three hours of chemistry**, at one artificial initial state and with synthetic receptors, emissions and populations. The 12 gradients describe marginal responses at that state. New exposure windows, inventory injection schemes or complete atmospheric processes need independent checks.
