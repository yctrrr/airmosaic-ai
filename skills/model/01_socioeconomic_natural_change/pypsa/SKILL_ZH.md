---
name: pypsa
description: 配置和求解小型 PyPSA 电力网络，核对调度与燃料流，并将燃烧活动量交接排放清单。
compatibility: "Direct Python; tiny case tested with Python 3.12, PyPSA 1.2.4 and HiGHS 1.16.0"
metadata:
  version: "1.0.0"
---

# 构建并运行 PyPSA 网络

<!-- README-I18N:START -->

[English](SKILL.md) | **中文**

<!-- README-I18N:END -->

本 Skill 用于构建节点、调度和可选投资均显式的网络模型。需要中国地区数据和工作流时，参见 [PyPSA-China](../pypsa-china/SKILL_ZH.md)。模型比较和清单口径见[能源系统方法](../../../../methods/01_socioeconomic_natural_change/energy_system_models_ZH.md)。

## 获取与配置输入

| 输入 | 获取方式和核对项 |
|---|---|
| 气象和风光可用率 | 从 [Copernicus ERA5](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels) 获取授权时空范围的数据。用 [atlite](https://atlite.readthedocs.io/) 的资源与技术配置构建可用率，记录天气年、机型／组件、土地约束及转换假设。 |
| 装机和拓扑 | 从 [Global Integrated Power Tracker](https://globalenergymonitor.org/projects/global-integrated-power-tracker/download-data/) 获取电厂投运期和位置，核对覆盖范围与许可。采用公开网络和传输容量数据，[OpenStreetMap](https://www.openstreetmap.org/copyright) 可用于构建几何拓扑。传输能力须另行核实。 |
| 需求、技术和成本 | 使用分节点逐小时负荷，并用[能源平衡表](../../../../methods/01_socioeconomic_natural_change/energy_balance_ZH.md)核对年度燃料和电量。通用技术成本可取 [PyPSA technology-data](https://github.com/PyPSA/technology-data)，再对齐本地成本水平、价格年、单位、寿命和效率。 |

建立 `Network`，设置快照与代表小时数。定义能源载体和节点编号，以 `Load` 输入节点负荷 MW，以 `Generator` 的 MW 容量和 `p_max_pu` 输入发电约束。带电气参数的输电线路可用 `Line`，可控传输和能源转换可用 `Link`。显式配置存量、扩容开关、上限和成本。简单自建算例可用 `n.optimize(solver_name="highs")`，确认状态和终止条件后导出求解网络。

## 运行合成示例

使用独立 Python 环境和仓库外的新输出目录，先建立其上一级目录。下面是已实测的依赖版本。[示例配置](examples/two_node.synthetic.json)给出四个小时的负荷、风电可用率、装机、两套输电上限、燃气效率及虚构成本和 NOₓ 参数。[Python 模型](scripts/run_two_node_example.py)分别建立网络并求解。

```sh
python -m pip install "pypsa==1.2.4" "highspy==1.16.0"
python skills/model/01_socioeconomic_natural_change/pypsa/scripts/run_two_node_example.py --config skills/model/01_socioeconomic_natural_change/pypsa/examples/two_node.synthetic.json --output-dir "<external-run>/pypsa"
```

输出包括两套 NetCDF 网络、逐小时调度、情景汇总、平衡检查和清单输入。输电上限由 20 增至 40 MW 后，四小时风电从 60 增至 110 MWh、燃气发电从 140 降至 90 MWh、燃气消耗从 1,008 降至 648 GJ。这些数值用于核对 PyPSA 和 HiGHS 的合成算例。

## 提取并接入清单

离线检查时，在已实测的 PyPSA 版本里先设置 `pypsa.options.set_option("general.allow_network_requests", False)`，再用 `pypsa.Network(path)` 读取求解文件，以关闭读入时的 GitHub 版本检查。`generators_t.p` 为发电调度，燃料转换 `Link` 的 `links_t.p0` 为入口燃料流，`-links_t.p1` 为电侧供应。核对各端口能源载体及符号。MW 按代表小时数汇总成 MWh，分别检查结果统计与目标函数采用的时间权重。MW 装机代表存量。

算例生成的 JSON 可直接接入[阶段 02 排放清单计算器](../../02_emission_inventory/emission-inventory-methods/SKILL_ZH.md)。先创建外部清单输出根，两套情景分别用独立运行名，先检查 dry-run 再执行。

```sh
python skills/model/02_emission_inventory/emission-inventory-methods/scripts/calculate_inventory.py --input-root "<external-run>/pypsa" --input-json base-inventory-input.json --output-root "<external-run>/inventory" --dry-run
python skills/model/02_emission_inventory/emission-inventory-methods/scripts/calculate_inventory.py --input-root "<external-run>/pypsa" --input-json base-inventory-input.json --output-root "<external-run>/inventory" --run-name base
```

另一组改用 `expanded-inventory-input.json` 和 `expanded`。合成清单的剩余 NOₓ 分别为 50.4 和 32.4 kg。应用到其他模型时，按方法页整理活动、技术、因子和治理四表，并记录地区和技术映射。真实输入需有相应授权并单独验收。依赖安装后，合成算例本地运行，无需外部数据。本入口未注册 run-tool 或 MCP 适配器。
