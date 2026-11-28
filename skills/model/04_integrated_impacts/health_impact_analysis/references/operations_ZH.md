# 运行可选择模型的健康计算流程

[English](operations.md) | **中文**

## 准备任务并运行

使用 R >=4.1，确保所选 `Rscript --vanilla` 可加载 `data.table`、`readxl`、`jsonlite`、`fs`。安装依赖属于独立环境操作；流程不下载软件或数据。

在 Git 及配置/认证存储之外建立外部项目目录，创建 `inputs/`。演示时复制明确标为**虚构数据**的[浓度](../examples/exposure.csv)、[人口](../examples/population.csv)、[死亡率](../examples/mortality.csv)，它们不能作为科研数据。真实查找工作簿放在另一外部目录，使用[简化文件名](exposure_response_ZH.md)。复制 [lookup_task.json](../examples/lookup_task.json) 为非秘密任务配置，替换两个目录占位符及来源版本。路径按字面解析，不展开环境变量。

在仓库根目录执行，把 `health-task.json` 换为实际配置路径：

```sh
Rscript --vanilla skills/model/04_integrated_impacts/health_impact_analysis/scripts/run_health_impact.R --config health-task.json
Rscript --vanilla skills/model/04_integrated_impacts/health_impact_analysis/scripts/run_health_impact.R --config health-task.json --execute
```

第一条检查配置、依赖和输入存在性，不读内容、不创建输出。第二条验证实际表格并完成计算后，才建立新输出目录。不得复用已有输出目录。三张输入可用绝对路径或相对于 `project_root` 的路径，但必须位于该根内；`lookup_dir` 显式指向外部查表目录。拒绝链接路径、Git 祖先和指定的认证/凭据目录；这些检查不构成操作系统隔离或通用凭据识别器。每个输入限256 MiB，配置限64 KiB，执行使用一个 data.table 线程。

## 配置字段

下列字段全部必填；未知字段会被拒绝。

| 字段 | 含义 / 接受值 |
|---|---|
| `schema_version` | `1` |
| `project_root` | 已存在的外部任务目录，包含三张准备好的输入和本次新输出 |
| `lookup_dir`, `lookup_version` | 已存在的外部查表目录，以及明确的来源/版本编号；编号仅记录，不由文件名猜测 |
| `model` | `GEMM-5COD`、`GEMM-total` 或 `MRBRT2019` |
| `exposure_csv`, `population_csv`, `mortality_csv` | 根目录下的准备表，见[输入契约](data_requirements_ZH.md) |
| `output_dir` | 根目录下的新目录，不覆盖已有结果、不与输入重叠 |
| `reference_concentration` | 任务选定的参考浓度，单位µg/m³，必须在表格范围内；**示例2.4仅为演示假设**，不是通用阈值 |
| `estimand` | `fixed_rate_attributable_difference` 或 `risk_scaled_avoided`，见[公式](../../../../../methods/04_integrated_impacts/health_impacts_ZH.md) |
| `below_reference` | `floor_at_reference`，低于参考值时在参考浓度处计算 |
| `interpolation` | `linear`，在目标浓度线性插值 RR，不四舍五入、不截断、不外推 |
| `age_scheme` | `five_year_lower_bounds_0_to_95`，0代表0–4岁，25代表25–29岁，95代表95岁及以上 |
| `gemm_age_mapping` | GEMM 两模型用 `80plus_use_80`；MRBRT2019 用 `not_applicable` |
| `baseline_rate_basis` | `observed_at_baseline_exposure`，不支持标化率或参考暴露下的死亡率 |
| `pollutant`, `exposure_metric`, `concentration_unit` | `PM2.5`、`annual_mean`、`ug/m3` |
| `population_unit`, `mortality_rate_unit` | `persons`、`deaths_per_100000_person_year` |

切换时修改 `model`、`gemm_age_mapping` 和新 `output_dir`，同时提供完整对应病因基线。MRBRT2019 增加 `dm` 和适用儿童 LRI；GEMM-total 要匹配 `ncd+lri` 死亡率，不能用五病因率相加代替。格式有效的多余死亡率行记录为未使用，不会扩大所选模型。模型病因与年龄覆盖不同，直接比较其总量不能单独归因于曲线形状。

## R 函数接口

source 这两个新文件只定义函数，不读工作簿、不调用历史项目的 `assign_CR`/`RR_std` 或其计算。

```r
source("skills/model/04_integrated_impacts/health_impact_analysis/scripts/health_risk.R")
lookup <- read_rr_lookup(lookup_dir, model = "GEMM-5COD", gemm_age_mapping = "80plus_use_80")
rr <- evaluate_rr(lookup, endpoint = "ihd", agegroup = 25,
                  concentration = c(10, 20), branch = "MEAN", interpolation = "linear")
result <- calculate_health_impact(exposure, population, mortality, lookup,
  reference_concentration = 2.4, estimand = "fixed_rate_attributable_difference",
  below_reference = "floor_at_reference", interpolation = "linear",
  age_scheme = "five_year_lower_bounds_0_to_95",
  baseline_rate_basis = "observed_at_baseline_exposure")
```

`lookup_dir` 和三个数据框由调用者提供。函数返回 `details`、`grid`、`summary`、`coverage`、`checks`，不自行保存；需要路径检查、版本配置与回执时使用 CLI。`lookup$data` 保留来源列、年龄、浓度和三条 RR 分支。

## 输出和核验

| 文件 | 内容 |
|---|---|
| `stratum_results.csv` | 细年龄/性别/病因的基线死亡、配对 RR、归因死亡及避免死亡，分曲线分支 |
| `location_results.csv` | 地点/年份/模型/分支汇总及人口覆盖 |
| `summary.csv` | 年份/模型/分支总量及所选估计量 |
| `population_coverage.csv` | 各地点纳入/排除人口，跨病因不重复计算人数 |
| `settings.json` | 科学选择、单位、来源标签和输入基础文件名，省略外部目录路径 |
| `checks.json` | 匹配数量、未用死亡率行、适用范围和不确定性说明 |
| `run-receipt.json` | 输入 MD5 身份、R/包版本和完成状态；科学验收仍为 false |

独立核对分层—地点—总量闭合、覆盖和完整病因。未适用年龄的模型负担为零，不代表实际风险为零。解析警告（包括丢弃 CSV 尾行）、缺失匹配、重复键和越界浓度均停止。CLI 失败退出码2，输出通用类别而不回显解析片段。若后续写出失败，可能留下部分文件，应保留失败证据并另选新目录重试。结果不会自动晋升为共享科学资产。

## 历史及独立功能

`pm25_hia_calculate_template`、`pm25_hia_visualize_template` 在 run-tool 中继续禁用，原文件和环境变量接口保留。source 老模板会执行正文，仍须复制到任务中适配。新流程直接调用，不通过这两个 ID。它不获取 GBD、不匹配原始网格、不转换人口比例、不重新拟合 MR-BRT、不计算 IER/对数线性曲线，也不绘图。独立[对数线性检查](exposure_response_ZH.md)仍为只读。
