# 03_atmospheric_transport：大气输送与化学

<!-- README-I18N:START -->

[English](README.md) | **中文**

<!-- README-I18N:END -->


## GEOS-Chem 模拟

按研究问题选择模型，见 [GEOS-Chem 模拟方法](../../../methods/03_atmospheric_transport/geos_chem_ZH.md)。

- [GEOS-Chem](geos-chem/SKILL_ZH.md) 提供 Classic 和 Adjoint 化学分量的操作手册。
- [GCHP](gchp/SKILL_ZH.md) 提供全球与拉伸网格正向模拟的原生配置指南，目前待项目实测。

## 使用流程与交接

按[四步使用流程](../../../harness/four-step-workflow.md)的本步顺序确认范围、选择方法、核对前置条件并交接。方法目录见[本步方法卡](../../../methods/03_atmospheric_transport/README_ZH.md)；跨阶段方法见[共享目录](../../../methods/shared/README_ZH.md)。

本轮维护只查看说明与接口，不使用原始数据。能否执行以真实工具 工具声明 为准；文档目录和 SKILL.md 都不自动注册工具。

数据与项目结果遵循[资产规范](../../../harness/assets_ZH.md)：共享数据按阶段、实际名称和版本保存；结果按项目及运行归集，跨阶段引用同一数据。复用入库采用计算检查、人工复核、登记新版本三步。
