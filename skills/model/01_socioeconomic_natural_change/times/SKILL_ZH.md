---
name: times
description: 准备 TIMES 能源系统情景，读写 GAMS 与 VEDA 输入输出，并把过程燃料流映射为排放清单活动。
compatibility: "External IEA-ETSAP TIMES release; compatible GAMS and solver licences; optional VEDA"
metadata:
  version: "1.0.0"
---

# 配置、运行和读取 TIMES 情景

<!-- README-I18N:START -->

[English](SKILL.md) | **中文**

<!-- README-I18N:END -->

TIMES 是 IEA-ETSAP 的模型生成器。具体任务还需要区域数据、能源服务需求情景、兼容的 GAMS 运行时和求解器。分别选定模型生成器和数据版本。本页操作依据官方文档，AirMosaic 沙箱尚未验证 TIMES／GAMS 数值运行。

## 数据来源与配置

| 输入 | 公开渠道与配置内容 |
|---|---|
| 生成器与教学数据 | 用 [ETSAP 生成器](https://github.com/etsap-TIMES/TIMES_model)及[官方 Demo](https://github.com/etsap-TIMES/TIMES_Demo)入门。示例数据许可单独声明，示例通过 GAMS 调用 CBC。按发行版核对运行时、求解器和输入数据。 |
| 基年供给、转换及终端用能 | 使用 [CEADs 省级能源清单](https://www.ceads.net/data/province/energy_inventory/)或相同口径的官方能源平衡表。对齐燃料及部门分类、电热转换、调入调出。能源平衡表用于基年校准，需另找技术或终端设备份额。 |
| 需求、技术和约束 | 根据官方统计和情景假设整理能源服务需求。用明确来源准备存量、投运年份、成本、效率和燃料资源，可从 [ETSAP 技术数据](https://iea-etsap.org/open-source-models-and-data/)入手。指定地区、规划期、时段长度与连接、贴现率、资源上限、排放系数和政策约束。 |

根据任务的参考能源系统对应能源品、技术过程及其输入输出。记录每个能源品和过程的单位。例如 `COM_PROJ` 是对应能源品的需求预测，`NCAP_COST` 是单位新增容量的投资成本。修改需求时同时核对能源品和地区，分开保存基准及政策配置。VEDA 可根据模板生成 GAMS `.dd` 数据块和 `.run` 运行文件。命令行方式使用与发行版匹配的数据块和驱动文件。ETSAP 的 Demo12 示例包含这些文件。中国实证应用须另核对数据完整性。复现 China TIMES 2.0 时，根据论文公开的数据与情景说明确定可复现的范围。 [ETSAP 建模入门](https://iea-etsap.org/getting-started-withtimes-modelling/) · [China TIMES 2.0 部门范围与时间约束](https://www.nature.com/articles/s41467-026-71410-2)

## 运行与检查输出

将 ETSAP Demo 放到 AirMosaic 仓库外。从示例的 `model` 子目录，用兼容的 GAMS 运行时执行官方命令。

```sh
gams rundemo
```

使用 VEDA 时，在 Run Manager 选定基准和政策情景，每次结果单独保存。使用 GAMS 时，先检查 `.lst` 中的求解器和模型状态、终止条件，再读对应的结果 GDX。使用 VEDA 可通过结果界面或 `gdx2veda` 产生的报表导出。字段和导出方式见 [TIMES 报表规范](https://times.readthedocs.io/en/latest/part-2/03-parameters.html)及 [GAMS GDXDUMP 手册](https://www.gams.com/latest/docs/T_GDXDUMP.html)。若实际报表 GDX 含 `VAR_FIn`，可这样导出。

```sh
gdxdump "<reporting-gdx>" symb=VAR_FIn format=csv output=var_fin.csv
```

用 `VAR_FIn` 取过程的能源品投入，`VAR_FOut` 取产出。若过程活动量的定义明确且符合所需分母，可用 `VAR_Act`。保留适用的地区、投运期、报告期、过程、能源品和时段键。先核实导出值是年合计、时段能量还是速率，再决定是否加权。同一批流量的年度合计和时段分项不要重复加总。比较情景前，核对地区和能源品平衡、容量与需求满足情况。

## 接入排放清单

从 `VAR_FIn` 或同口径报表选出燃烧过程消耗的燃料，核对单位及低位或高位热值。将模型地区、过程、投运期及燃料映射到清单源。细化到厂或网格时需要该尺度的独立依据。非燃烧用途、电力流和上游燃料生产分别记账。按[能源活动交接方法](../../../../methods/01_socioeconomic_natural_change/energy_system_models_ZH.md)整理活动、技术、因子和治理路线，交给[阶段 02 清单计算器](../../02_emission_inventory/emission-inventory-methods/SKILL_ZH.md)。核对映射前后的燃料总量。AirMosaic 当前提供该流程的人工操作说明。
