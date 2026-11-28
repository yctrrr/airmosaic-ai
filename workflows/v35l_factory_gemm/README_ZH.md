# 从厂级排放到 GEMM 死亡梯度

[English](README.md) | **中文**

本工作流复跑三小时 GEOS-Chem v35l 合成试验，组合 [GEOS-Chem Skill](../../skills/model/03_atmospheric_transport/geos-chem/SKILL_ZH.md) 和[健康影响 Skill](../../skills/model/04_integrated_impacts/health_impact_analysis/SKILL_ZH.md)。梯度定义、响应量和适用范围见[方法](../../methods/03_atmospheric_transport/geos_chem_ZH.md)。

| 步骤 | 输入 | 下游产物 |
| --- | --- | --- |
| 构建可选配置 | 公开 v35l 源码和原化学分量配置 | 带厂级注入和气溶胶反馈补丁的独立可执行文件 |
| 准备模式与健康输入 | 相容的 GEOS-FP、人工重启、已获授权的 GEMM-total 查表及附带的合成清单和受体 | 干净的原生配置、合成人口分组及 `objective.dat` |
| 运行各情景 | 同一个可执行文件、配置、目标和排放映射 | 一个正反向基准、16 个保留反馈的正扰动或负扰动正向运行、12 个基准梯度 |
| 复算与验收 | 正向地表 PM₂.₅ 代理、同一查表及合成人口分组 | R 独立逐受体目标、八个中心差分及梯度对照表和验收记录 |

编译命令、运行参数和输出见[多厂 GEMM 指南](../../skills/model/03_atmospheric_transport/geos-chem/references/factory_gemm_ZH.md)。逐步调用脚本，在 Git 外写入新结果。原版初始 NOₓ 算例使用自身的配置、程序和输出。

目前验证范围为一个人工初始场和合成受体、排放及人口下的**三小时化学算例**。12 个梯度表示该基准点的边际响应。更改暴露窗口、清单注入方案或启用完整大气过程时，需要独立复核。
