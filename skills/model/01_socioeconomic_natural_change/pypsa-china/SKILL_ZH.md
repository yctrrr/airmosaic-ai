---
name: pypsa-china
description: 准备 PyPSA-China PIK 省级工作流，追踪公开输入、配置情景，并提取燃料活动量接入中国排放清单。
compatibility: "External PyPSA-China PIK release; its Conda/Snakemake environment, solver and prepared data"
metadata:
  version: "1.0.0"
---

# 准备并使用 PyPSA-China

<!-- README-I18N:START -->

[English](SKILL.md) | **中文**

<!-- README-I18N:END -->

用 [PIK 工作流](https://github.com/PyPSA/PyPSA-China)分析省级电力扩容和调度，并按发行版支持的范围开启供热及其他能源载体。选择发行版后配套使用其环境、配置和输入版本。本页根据官方资料编写，AirMosaic 沙箱实测覆盖 [PyPSA 核心和清单交接](../pypsa/SKILL_ZH.md)。

## 获取与核对输入

| 输入 | 公开渠道和核对项 |
|---|---|
| 风光气象与土地掩膜 | 查阅发行版的[数据清单](https://pypsa.github.io/PyPSA-China/stable/data/)，从其链接的 Zenodo 记录下载兼容的气象子集和栅格，或按文档通过 [ERA5](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels) 与 `atlite` 自建。[PIK 发布包示例](https://zenodo.org/records/17719794)包含多种大小的数据，只选任务所需的年份、区域和变量。 |
| 机组和省间连接 | 按[机组构建说明](https://pypsa.github.io/PyPSA-China/stable/reference/build_powerplants/)获取 [GEM](https://globalenergymonitor.org/projects/global-integrated-power-tracker/download-data/) 或准备兼容的数据。工作流有命名的电网拓扑配置。检查覆盖、投运退役、线路上限和数据许可。各输入的再分发权限须按来源核对。 |
| 需求、技术成本、水电与基年校准 | 查看所选版本的地区年度需求及逐小时负荷、技术成本、水电和网络上限输入。核对需求预测以及电力、热力口径。基年电量及燃料总量可同 [CEADs 省级能源清单](https://www.ceads.net/data/province/energy_inventory/)等来源对账。逐小时曲线另需相应来源或构建假设。 |

## 配置和运行

在仓库外部副本中，按发行版[安装说明](https://pypsa.github.io/PyPSA-China/stable/installation/quick_start/)创建配套环境。文档所示 PIK 工作流的环境定义在 `workflow/envs/environment.yaml`。复制该发行版的配置示例至 `my_config.yaml`，也可以核对发行版字段并备好数据后，使用[单规划年配置片段](examples/scenario.overlay.yaml)修改。检查以下设置。

- 用 `run.name` 和 `paths.results_dir` 配置新结果目录。核对 `paths.yearly_regional_load` 及其向 MWh 的换算，以及 `paths.costs_dir`。
- 选择 `scenario.planning_horizons`、`scenario.co2_pathway`、`scenario.topology` 和天气子集设置。官方文档中的独立 `overnight` 情景按规划年分别求解，解读跨年路径前先核实采用的发行版和求解设定。
- 按已备输入和获授权的下载范围设置 `enable.build_cutout`、`enable.retrieve_cutout` 和 `enable.retrieve_raster`。先核对文件。检查部门开关、时间分辨率和求解器。[配置手册](https://pypsa.github.io/PyPSA-China/stable/configuration/)列出了 HiGHS 预设。

在外部发行版根目录运行，提前选定求解器和准备数据。先检查 dry-run 的规则、下载范围和情景数量。从发行版提供的低分辨率配置开始，或依其时间分辨率选项缩小算例。

```sh
conda env create --file=workflow/envs/environment.yaml
conda activate pypsa-china
snakemake --dry-run --cores 4 --configfile my_config.yaml
snakemake --cores 4 --configfile my_config.yaml
```

发行版若使用其他环境名，按其声明激活。按[运行说明](https://pypsa.github.io/PyPSA-China/stable/tutorials/running/)和实际规则图定位情景的求解 NetCDF、日志和汇总。分析前检查终止条件、能源平衡、缺供、容量和输电设定。

## 接入排放清单

用兼容的 PyPSA 环境打开求解网络，提取规划期、机组技术或省级燃料输入，并保留情景、地区、部门、过程、燃料单位和热值口径。核对各端口的能源载体和符号。热电联产有多个能量输出，分别保留用于核对，燃料只计一次。按快照权重汇总 MW 并转成 MWh。燃烧分配到发电端地区，输送电量另行记账。省级燃料要下放到厂级时，需要独立的机组分配资料。按[能源方法](../../../../methods/01_socioeconomic_natural_change/energy_system_models_ZH.md)和[清单计算器输入](../../02_emission_inventory/emission-inventory-methods/SKILL_ZH.md)匹配因子、技术和治理路线。

本入口提供外部工作流说明。具体中国发行版的输入准备、模型求解和空间分配仍待验证。此流程未注册 AirMosaic run-tool 或 MCP 适配器。
