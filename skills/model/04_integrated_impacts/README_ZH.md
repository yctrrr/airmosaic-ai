# 04_integrated_impacts：综合影响评估

<!-- README-I18N:START -->

[English](README.md) | **中文**

<!-- README-I18N:END -->


用途：污染与环境变化对健康、经济、分配、生态、农业及气候的影响。当前状态：GBD 已有受控适配器，单条网页下载已验证，真实工具获取仍待验证；健康计算已有面向准备表、可选 GEMM/MRBRT 的直接 R 流程，历史计算/绘图工具 ID 仍禁用；完整成本和分配流程需适配。

## 本步入口

- [健康风险方法、查找数据与 R 计算](health_impact_analysis/SKILL_ZH.md)：基线率与暴露反应函数分别获取，直接 R 评估支持 GEMM-5COD、GEMM-total、MRBRT2019；历史模板仍未在 run-tool 启用。
- [两期健康负担变化分解](health_impact_analysis/references/burden_decomposition_ZH.md)沿用健康查表接口，计算室外 PM₂.₅ 负担的四因素变化。
- [暴露不平等](exposure_inequality/SKILL_ZH.md)在共同网格上计算人口加权暴露、组间差异、EDI 和集中指数。
- [GCAM 输出分析](gcam/SKILL_ZH.md)：已注册检查、提取、汇总和绘图；编译和模拟仍未支持。

## 使用流程与交接

按[四步使用流程](../../../harness/four-step-workflow.md)的本步顺序确认范围、选择方法、核对前置条件并交接。方法目录见[本步方法卡](../../../methods/04_integrated_impacts/README_ZH.md)；跨阶段方法见[共享目录](../../../methods/shared/README_ZH.md)。

常规维护只查看说明和接口；真实数据计算需明确的有界任务。工具执行以真实声明为准，直接脚本按其操作说明使用；文档和 SKILL.md 不自动注册工具。

生态、农业和气候影响目前为范围导航，需人工选择受体、响应指标、方法及验证依据；尚无对应执行技能或工具。自然环境变化作为上游条件在 01 获取，作为响应结果在本步评估。

数据与项目结果遵循[资产规范](../../../harness/assets_ZH.md)：共享数据按阶段、实际名称和版本保存；结果按项目及运行归集，跨阶段引用同一数据。复用入库采用计算检查、人工复核、登记新版本三步。

本目录是上述能力的唯一主归属。其他研究阶段按需引用，不复制技能；跨阶段使用不改变第四步归属。
