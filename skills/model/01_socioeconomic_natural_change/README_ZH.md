# 01_socioeconomic_natural_change：社会经济与自然变化

<!-- README-I18N:START -->

[English](README.md) | **中文**

<!-- README-I18N:END -->


用途：活动水平、能源、技术、人口与自然条件变化。当前状态：WorldPop、企业基础 ZIP 处理支持 run-tool；年鉴模板、能源和企业披露需适配。IO、MFA、LCA、横截面 OLS 及双要素 CGE 教学模型有受限的合成数据直接脚本。CHEER 仍是仓库外的源码审阅与复现实例，其数值运行取决于 GAMS、模型数据和许可证。

## 本步入口

- [网格人均 GDP](gridded-gdp/SKILL_ZH.md)：年度特征、配对验证、预测和两级校准的直接脚本。
- [PyPSA](pypsa/SKILL_ZH.md)提供合成算例和排放清单交接。
- [PyPSA-China](pypsa-china/SKILL_ZH.md)和 [TIMES](times/SKILL_ZH.md)提供外部数据与模型操作说明。
- [可计算一般均衡（CGE）](cge/SKILL_ZH.md)
- [投入产出分析](input-output-analysis/SKILL_ZH.md)
- [物质流分析](material-flow-analysis/SKILL_ZH.md)
- [生命周期评价](life-cycle-assessment/SKILL_ZH.md)
- [计量分析](econometric-analysis/SKILL_ZH.md)

## 使用流程与交接

按[四步使用流程](../../../harness/four-step-workflow.md)的本步顺序确认范围、选择方法、核对前置条件并交接。方法目录见[本步方法卡](../../../methods/01_socioeconomic_natural_change/README_ZH.md)；跨阶段方法见[共享目录](../../../methods/shared/README_ZH.md)。

本轮维护只查看说明与接口，不使用原始数据。能否执行以真实工具 工具声明 为准；文档目录和 SKILL.md 都不自动注册工具。

数据与项目结果遵循[资产规范](../../../harness/assets_ZH.md)：共享数据按阶段、实际名称和版本保存；结果按项目及运行归集，跨阶段引用同一数据。复用入库采用计算检查、人工复核、登记新版本三步。
