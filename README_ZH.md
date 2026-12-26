# AirMosaic/ 清空智枢

面向大气环境研究的科研智能体框架：将科学方法、计算模型与数据资产组织在一起，协助研究者围绕具体科学问题开展污染成因分析与综合影响评估。

<!-- README-I18N:START -->

[English](README.md) | **中文**

<!-- README-I18N:END -->

## 为什么要做 AirMosaic

大气环境研究天然跨越多道环节—从社会经济与自然条件变化、排放核算、大气输送与化学模拟，到健康、经济与气候影响评估。实际科研中，各环节的方法文档、数据处理脚本、模型配置和中间结果往往分散，口径难对齐、代码难复用，新研究常常要从头返工。

AirMosaic 的核心目的，是建立一套**人与智能体协作、研究过程可追溯**的科研工作体系，帮助研究者在已有工作基础上产生新的insight：

- **科学逻辑与工程执行分离**：`methods/` 讲清楚“为什么用这个方法、前提和局限是什么”，`skills/` 负责“环境怎么设置、代码怎么跑、结果怎么验”。
- **围绕具体课题组织实验**：研究者在 `projects/` 中提出科学问题与目标，智能体据此调用已有方法、技能和数据推进实验，并完整留存代码、参数与评估记录。
- **经人审核后再进入后续研究复用**：实验跑通不等于结论成立。只有经过人类科学审核的成果与流程，才会进入 `assets/` 或提炼为 `workflows/`，供后续研究直接复用。

在协作方式上，AirMosaic 将避免把每一步该做什么都写死（参考[The Bitter Lesson](https://bitterlesson.org/)）。过度细化的固定流程容易限制AI模型的探索空间，也会随着底层模型进步而过时；因此项目只提供科学方法、工具接口与研究思路，把具体的实验组合与探究交给智能体，由研究者把控科学问题与最终判断。

## 研究覆盖范围

AirMosaic 将研究链条划分为四个环节。具体课题既可以深耕单个环节，也可以跨环节串联（例如用投入产出分析刻画生产与消费变化，再接续排放核算、大气模拟与健康经济评估）。跨环节衔接时，需明确各自的输入输出、时空尺度、科学假设与不确定性，供研究者判断结果能否支撑结论。

| 研究环节         | 覆盖内容                          | 方法入口                                                         |
| ------------ | ----------------------------- | ------------------------------------------------------------ |
| 01 社会经济与自然变化 | 活动水平、人口、能源、技术、土地利用、气象与自然驱动    | [方法说明](methods/01_socioeconomic_natural_change/README_ZH.md) |
| 02 排放清单      | 核算边界、活动/技术向排放的转化、治理效率与空间/时间分配 | [方法说明](methods/02_emission_inventory/README_ZH.md)           |
| 03 大气输送与化学   | 大气输入与物理化学过程、浓度模拟、观测对照与评估      | [方法说明](methods/03_atmospheric_transport/README_ZH.md)        |
| 04 综合影响评估    | 健康、经济、分配不平等、生态、农业与气候影响        | [方法说明](methods/04_integrated_impacts/README_ZH.md)           |

## 目录结构与协作方式

![项目保存实验结果，经人类科学审核后才决定是否将选定成果纳入资产库](harness/figures/research-review-cycle_ZH.png)

主线流程为：`projects/`（开展实验并保存结果与评估）→ 人类科学审核 → `assets/`（仅收录审核通过的选定成果）。报告与审核记录保留在项目中；需要修改时回到项目与工作流迭代。

| 目录                                               | 作用                                             |
| ------------------------------------------------ | ---------------------------------------------- |
| [methods/](methods/README_ZH.md)                 | 面向研究者的科学方法库：问题定义、方法选择、假设条件、数据质量与结果解读           |
| [skills/](skills/README_ZH.md)                   | 面向计算机的操作技能库：依赖、配置、调用方式与输出检验，按研究环节导航            |
| [workflows/](workflows/README_ZH.md)             | 可复用的数据与技能组合示范                                  |
| [projects/](projects/README_ZH.md)               | 具体课题目录：科学问题、实验方案、代码配置、运行结果与审核记录                |
| [assets/](assets/README_ZH.md)                   | 经人工审核后可供复用的公开数据与成果入口                           |
| [catalog/](catalog/)                             | 能力与数据集声明；`catalog/tools/` 为可执行工具注册源            |
| [runtime/](runtime/)                             | 公共运行服务、CLI 与 MCP 接口，共用同一套工具目录与执行器              |
| [config/examples/](config/examples/README_ZH.md) | 非涉密参数与路径配置示例；个人配置和凭据保存在仓库外                     |
| [harness/](harness/README_ZH.md)                 | 协作规范、代理边界、安装与存储约定，以及 `harness/checks/` 下的自动化检查 |

安装后的完整布局见[布局说明](harness/project-layout_ZH.md)。方法与技能的详细映射由 [methods/index.yaml](methods/index.yaml) 维护。

## 一项研究如何推进

1. **界定问题与方案**：研究者明确科学问题、预期用途和验收条件；智能体结合对应方法、数据契约和现有技能拟定方案，把待定假设留待确认。
2. **计算与核验**：调用已有的数据获取与模型技能，逐项核对交接数据，在项目中记录代码、参数、输入版本、结果与检验情况。
3. **人工审核与迭代**：由研究者审定核心结果、局限性与适用范围，根据反馈修订实验；通用操作沉淀回技能，科学依据补充到方法。
4. **结果复用**：经审核认可的数据产品和流程可纳入 `assets/` 或 `workflows/` 供后续研究参考。工作流只积累共性步骤，新课题仍需独立确定变量、验证方式与科学边界。

## 快速开始

1. 在[方法库](methods/README_ZH.md)找到对应研究环节，先确认方法假设与适用范围。
2. 在[技能导航](skills/README_ZH.md)查看具体操作的输入、依赖、可用状态和结果检查方式。
3. 参考[工作流](workflows/README_ZH.md)，在[项目目录](projects/README_ZH.md)中明确数据、方案、预算与输出位置后再执行。

安装开发环境并查询当前已注册的工具：

```sh
python -m pip install -e '.[dev]'
python -m runtime.cli list-tools --format json
```

详细配置与调用方式见[安装与基础用法](harness/usage/core.md)、[工具查询](harness/usage/tool-registry.md)、[统一执行（run-tool）](harness/usage/run-tool.md)、[MCP 连接](harness/usage/mcp_ZH.md)及[配置示例](config/examples/README_ZH.md)。

[可视化工作模块测试](apps/studio/README_ZH.md)

## 当前边界、数据与贡献

- **当前实现范围**：CLI / MCP 的工具发现与已注册适配器执行已通过公共目录和执行器打通；通用自主科研规划、任意跨工具自动编排、自动提炼工作流以及在线审批入库尚未实现为服务。文档中的工作流与项目清单由人和智能体配合执行，不会自动运行。
- **数据与结果存放**：项目实验产物归属 `projects/<number_topic>/results/`，私人数据、个人配置和凭据一律留在仓库外，参见[存储规范](harness/storage-and-credentials_ZH.md)。
- **协作与贡献**：代理操作遵循 [AGENTS_ZH.md](AGENTS_ZH.md)；新增或维护能力请参考[技能编写](harness/skill-authoring_ZH.md)与[工具注册规范](harness/tool-registration_ZH.md)。日常新增技能或方法时，直接更新 [methods/index.yaml](methods/index.yaml) 与 `catalog/tools/` 即可。

## 许可证

本项目采用 Apache-2.0 许可证，详见 [LICENSE](LICENSE)。
