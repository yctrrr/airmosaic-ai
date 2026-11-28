# 运行两期健康负担变化分解

<!-- README-I18N:START -->

[English](burden_decomposition.md) | **中文**

<!-- README-I18N:END -->

本流程用于年均室外 PM₂.₅ 的[四因素分解](../../../../../methods/04_integrated_impacts/health_burden_decomposition_ZH.md)。直接 R 入口复用 GEMM／MRBRT2019 查表接口，需要 R ≥ 4.1、`data.table`、`readxl`、`jsonlite` 和 `fs`。生成合成工作簿另需 `writexl`。

## 准备任务

复制 [burden_task.json](../examples/burden_task.json)。把 `project_root` 填为仓库外的项目目录，`lookup_dir` 填为仓库外的查找表目录，填写真实的 `lookup_version`，仅使用获授权的输入。选择 `GEMM-total`、`GEMM-5COD` 或 `MRBRT2019`，采用[对应模型的年龄映射](exposure_response_ZH.md)。指定两个递增的 `years`，以及查表范围内的 `reference_concentration`，单位 µg/m³。两期共用模型、参考浓度、查表版本和插值规则。

| 文件 | 必需字段 |
|---|---|
| `exposure_csv` | `location_id,year,concentration`。年均大气 PM₂.₅，单位 µg/m³。 |
| `population_csv` | `location_id,year,sex,agegroup,population`。人数。明确人口总体，两期的地区、年龄与性别键一致。 |
| `mortality_csv` | `location_id,year,sex,agegroup,endpoint,mortality_rate`。该期实际暴露下的年度观测死亡率，单位为死亡数／10 万人年。纳入所选模型要求的所有适用分层。 |

ID 为文本，`sex` 为 `male` 或 `female`，年龄填 0 至 95 的五岁组下界。纳入地区在每年都有正的总人口。三个文件仅包含配置的两年。病因编码和适用范围见[健康风险输入说明](data_requirements_ZH.md)。

## 执行与核对

从仓库根目录运行，将配置路径替换为实际位置。第一条命令检查配置与文件是否存在。第二条校验输入表并写入仓库外的新目录。

```sh
Rscript --vanilla skills/model/04_integrated_impacts/health_impact_analysis/scripts/run_burden_decomposition.R --config "<external-project>/task.json"
Rscript --vanilla skills/model/04_integrated_impacts/health_impact_analysis/scripts/run_burden_decomposition.R --config "<external-project>/task.json" --execute
```

先用下面命令在仓库外的新目录生成完整虚构案例，包含配置、CSV 和工作簿，再运行前两条命令。

```sh
Rscript --vanilla skills/model/04_integrated_impacts/health_impact_analysis/examples/make_burden_example.R "<external-project>"
```

`stratum-contributions.csv`、`location-endpoint-summary.csv`、`endpoint-summary.csv` 和 `model-total.csv` 给出两期负担、末期减初期的变化、四项贡献和闭合误差，单位均为死亡人数。`population-coverage.csv` 报告适用年龄的人口覆盖范围。`run-receipt.json` 记录设置与完成状态。遇到中途失败时保留已写出的文件，改用新目录复试。LOW／MEAN／UP 分别作为风险曲线敏感性情景报告。

合成案例的负担由 20 变为 120 例。人口规模、人口构成、死亡率、暴露的贡献分别约为 23.403、3.903、23.403、49.292 例，未舍入时合计为 100 例。将三条虚构曲线设为相同，用于覆盖分支接口。该案例检验计算和文件处理。真实负担估计还需核查输入与科学口径。

本入口是直接、离线的 R 脚本，使用已授权输入和仓库外结果路径。run-tool 与 MCP 注册在此入口之外。
