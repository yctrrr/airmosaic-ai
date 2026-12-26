# AirMosaic / 清空智枢

A research agent framework for atmospheric-environment studies: bringing scientific methods, computational models, and data assets together to help researchers investigate pollution causes and assess integrated impacts.

<!-- README-I18N:START -->

**English** | [中文](README_ZH.md)

<!-- README-I18N:END -->

## Why AirMosaic

Atmospheric-environment research naturally spans multiple stages—from socioeconomic and natural drivers, emission accounting, and atmospheric transport and chemistry modeling to health, economic, and climate impact assessment. In day-to-day research, method notes, processing scripts, model configurations, and intermediate outputs are often scattered across studies, making conventions hard to align, code hard to reuse, and new studies prone to starting from scratch.

AirMosaic is built to establish a **human–agent collaborative, traceable research workflow** that helps researchers generate new insights on top of existing work:

- **Separate scientific reasoning from engineering execution**: `methods/` explains why a method is chosen, along with its assumptions and limitations; `skills/` handles environment setup, code execution, and output verification.
- **Organize experiments around concrete questions**: researchers define scientific questions and goals in `projects/`; the agent draws on existing methods, skills, and data to run experiments while keeping complete records of code, parameters, and evaluations.
- **Reuse only after human review**: a successful run does not mean a valid conclusion. Only results and procedures that pass human scientific review enter `assets/` or are distilled into `workflows/` for reuse in follow-up studies.

In how humans and agents collaborate, AirMosaic avoids over-prescribing what to do at every step (see [The Bitter Lesson](https://bitterlesson.org/)). Overly rigid, step-by-step workflows can limit AI models' room to explore and quickly become outdated as underlying models advance; instead, the project provides scientific methods, tool interfaces, and research framing, leaving concrete experimental combinations and exploration to the agent while researchers guide the scientific question and make the final judgment.

## Research Scope

AirMosaic organizes the research chain into four stages. A study can focus deeply on a single stage or link several together—for example, using input–output analysis to characterize shifts in production and consumption, then connecting emission accounting, atmospheric simulation, and health and economic impact assessment. When linking stages, inputs and outputs, spatial and temporal scales, scientific assumptions, and uncertainties must be stated explicitly so researchers can judge whether the results support the conclusions.

| Research Stage | Coverage | Methods |
| --- | --- | --- |
| 01 Socioeconomic and Natural Change | Activity levels, population, energy, technology, land use, meteorology, and natural drivers | [Methods guide](methods/01_socioeconomic_natural_change/README.md) |
| 02 Emission Inventory | Accounting boundaries, activity/technology-to-emission conversion, control efficiency, and spatial/temporal allocation | [Methods guide](methods/02_emission_inventory/README.md) |
| 03 Atmospheric Transport and Chemistry | Atmospheric inputs, physical and chemical processes, concentration modeling, observations, and evaluation | [Methods guide](methods/03_atmospheric_transport/README.md) |
| 04 Integrated Impacts | Health, economic, distributional inequality, ecological, agricultural, and climate impacts | [Methods guide](methods/04_integrated_impacts/README.md) |

## Repository Structure and Collaboration

![Projects retain experimental results; human scientific review decides whether selected outputs enter the asset library](harness/figures/research-review-cycle.png)

The core flow is `projects/` (running experiments and retaining results and evaluations) → human scientific review → `assets/` (selected approved outputs only). Reports and review records remain in the project; when revisions are needed, work iterates back through projects and workflows.

| Directory | Purpose |
| --- | --- |
| [methods/](methods/README.md) | Scientific methods for researchers: problem framing, method selection, assumptions, data quality, and result interpretation |
| [skills/](skills/README.md) | Computer-operable skills: dependencies, configuration, invocation, and output checks, navigated by research stage |
| [workflows/](workflows/README.md) | Reusable examples combining data and skills |
| [projects/](projects/README.md) | Concrete study directories: scientific questions, study plans, code and configurations, results, and review records |
| [assets/](assets/README.md) | Public data and approved outputs available for reuse after human review |
| [catalog/](catalog/) | Capability and dataset declarations; `catalog/tools/` is the registry source for executable tools |
| [runtime/](runtime/) | Shared runtime services, CLI, and MCP interfaces backed by one tool catalog and runner |
| [config/examples/](config/examples/README.md) | Non-secret parameter and path examples; personal settings and credentials stay outside the repository |
| [harness/](harness/README.md) | Collaboration guidelines, agent boundaries, installation and storage conventions, and automated checks under `harness/checks/` |

See the [layout guide](harness/project-layout.md) for the full installed layout. Detailed mappings between methods and skills are maintained in [methods/index.yaml](methods/index.yaml).

## How a Study Progresses

1. **Define the question and plan**: the researcher states the scientific question, intended use, and acceptance criteria; the agent drafts a plan from the relevant methods, data contracts, and available skills, leaving open assumptions for confirmation.
2. **Compute and verify**: invoke existing data-acquisition and modeling skills, check handoff data at each step, and record code, parameters, input versions, results, and checks in the project.
3. **Human review and iteration**: the researcher reviews core findings, limitations, and scope of applicability, revising experiments as needed; generalizable operations go back into skills, and scientific rationale goes into methods.
4. **Reuse results**: reviewed data products and procedures can be added to `assets/` or `workflows/` for later studies. Workflows capture shared steps, while each new study still defines its own variables, validation strategy, and scientific boundaries.

## Quick Start

1. Find the relevant research stage in the [methods library](methods/README.md) and review its assumptions and applicability.
2. Check inputs, dependencies, readiness, and verification steps for the needed operation in [skill navigation](skills/README.md).
3. Use [workflows](workflows/README.md) as a reference and specify data, design, budget, and output locations in [projects](projects/README.md) before running.

Install the development environment and inspect currently registered tools:

```sh
python -m pip install -e '.[dev]'
python -m runtime.cli list-tools --format json
```

For setup and invocation details, see [installation and core usage](harness/usage/core.md), [tool registry queries](harness/usage/tool-registry.md), [unified execution (`run-tool`)](harness/usage/run-tool.md), [MCP connection](harness/usage/mcp.md), and [configuration examples](config/examples/README.md).

[Visualization workbench (testing)](apps/studio/README.md)

## Current Scope, Data, and Contributing

- **Current implementation scope**: CLI and MCP tool discovery and execution of registered adapters are wired through the shared catalog and runner. General autonomous research planning, arbitrary cross-tool orchestration, automatic workflow extraction, and online approval or promotion are not yet implemented as services. Documented workflows and project manifests are carried out collaboratively by humans and agents rather than executed automatically.
- **Data and result storage**: project outputs belong under `projects/<number_topic>/results/`, while private data, personal configurations, and credentials stay outside the repository; see the [storage contract](harness/storage-and-credentials.md).
- **Collaboration and contributing**: agents follow [AGENTS.md](AGENTS.md). To add or maintain capabilities, refer to the [skill-authoring guide](harness/skill-authoring.md) and [tool-registration guide](harness/tool-registration.md). Routine additions of skills or methods only require updating [methods/index.yaml](methods/index.yaml) and `catalog/tools/`.

## License

This project is licensed under the Apache-2.0 License; see [LICENSE](LICENSE).
