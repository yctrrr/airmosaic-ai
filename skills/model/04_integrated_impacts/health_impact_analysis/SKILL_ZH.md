---
name: health-impact-analysis
description: 使用 GEMM 或 MRBRT2019 查找表，在 R 中估计 PM2.5 分年龄归因死亡、配对情景差异和两期风险变化的四因素贡献。
compatibility: "R >=4.1; data.table, readxl, jsonlite, fs; explicit external lookup and project directories"
metadata:
  version: "1.1.1"
---

# 估计 PM₂.₅ 健康风险与分解贡献

<!-- README-I18N:START -->

[English](SKILL.md) | **中文**

<!-- README-I18N:END -->

直接 R 流程读取已准备好的年均 PM2.5、分年龄性别人群数量和分病因年度基线死亡率。执行前阅读[健康方法](../../../../methods/04_integrated_impacts/health_impacts_ZH.md)、[输入契约](references/data_requirements_ZH.md)和[操作说明](references/operations_ZH.md)。

估算归因死亡和配对浓度情景差异时，使用下方流程。若要解释各有自身人口和死亡率的两期归因死亡数为何变化，按[健康风险贡献分解](references/burden_decomposition_ZH.md)使用四因素 R 入口。

| `model` 选择 | 外部查找表 | 结局 |
|---|---|---|
| `GEMM-5COD` | `GEMM_lookup.xlsx` | COPD、IHD、肺癌、LRI、卒中；25岁及以上 |
| `GEMM-total` | `GEMM_lookup.xlsx` | NCD+LRI；25岁及以上；与五病因总量二选一 |
| `MRBRT2019` | `MRBRT2019_lookup.xlsx` | 包括糖尿病的六类死亡结局；LRI 还支持儿童 |

1. 查找表保留在 Git 外，并保存[来源和版本记录](references/exposure_response_ZH.md)。简化文件名去掉个人和处理日期标签；表名本身不能证明原始版本或许可。
2. 准备三张匹配的 CSV，复制 [lookup_task.json](examples/lookup_task.json)，明确参考浓度、年龄映射、单位、来源版本和情景估计量。
3. 按[操作说明](references/operations_ZH.md)先检查计划，再在授权范围内执行到新的外部目录。计划仅检查配置和文件存在性，不验证表格内容。
4. 核对人口覆盖、未使用死亡率行、曲线敏感性、分层与空间汇总闭合和输入回执。保留原项目脚本与结果；科学验收由人工完成。

[health_risk.R](scripts/health_risk.R) 仅定义函数，可安全 source；提供 `read_rr_lookup()`、`evaluate_rr()` 和 `calculate_health_impact()`。读入接口实现本地 `assign_CR`/`RR_std` 的查表逻辑，不调用另一项目或其数据加载代码；显式展开适用年龄，不把缺失 RR 填为1。[run_health_impact.R](scripts/run_health_impact.R) 提供默认只检查计划的离线 CLI 和脱敏回执；它是直接脚本，尚无 run-tool/MCP 适配器或操作系统隔离。解析警告、缺失匹配均会停止；不外推、不截断浓度，不先相加细年龄死亡率。

合成回归检查与六组“真实查找表＋虚构健康输入”沙箱计算已验证接口及算术，不能代表真实健康估计验收。LOW/MEAN/UP 是配对曲线敏感性情景，不是汇总或避免死亡的置信区间。GEMM 的80岁以上映射须显式声明；本地历史表的完整来源链和再分发许可仍未核实。

原 `pm25_hia_calculate_template`、`pm25_hia_visualize_template` 仍为禁用的历史模板，原项目计算不变。绘图、原始栅格匹配、人口比例转人数及 GBD 获取属于独立准备步骤。[对数线性系数检查](scripts/validate_loglinear_er.py) 独立保留；本查表 CLI 不计算 IER 或对数线性模型，不能接收 O3 预测。
