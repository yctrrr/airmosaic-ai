---
name: gchp
description: 准备 GEOS-Chem High Performance 全球或拉伸网格正向模拟，生成对应版本运行目录，设置气象、HEMCO 清单和重启场，并检查 MPI 运行与浓度输出。适用于 MEIC 替换和部门关源配对试验。
compatibility: "Linux/HPC; Git; Bash; CMake >= 3.24 for GCHP 14.8.0; compatible C/C++/Fortran, MPI, NetCDF and ESMF; GEOS-Chem ExtData."
metadata:
  version: "0.2.0"
---

# GEOS-Chem High Performance（GCHP）

[English](SKILL.md) | **中文**

本 Skill 属于第 03 阶段，用于均匀或拉伸立方球网格的全球化学输送正向模拟。[Method](../../../../methods/03_atmospheric_transport/gchp_ZH.md)说明网格选择、排放拼接、排放敏感性试验与浓度评估。使用 Classic 或公开 v35l 化学伴随分量时，进入 [GEOS-Chem Skill](../geos-chem/SKILL_ZH.md)。

1. 按模型编号选择 GCHP 发行版，明确化学机制、气象、起止时间、网格与诊断变量。启动前估算数据和 MPI 资源。
2. 按[原生配置与运行指南](references/setup_ZH.md) 生成运行目录、配置输入、编译并验收短试验。指南给出 14.8.0 文件对照及一天的 C24 fullchem、MERRA-2 示例。
3. 核对所选版本在整个模拟时段需要的 NetCDF 气象、排放和重启场。使用区域清单时，按 [MEIC 区域替换教程](references/regional_emissions_ZH.md) 配置 HEMCO 类别、空间掩膜、MAPL 输入映射和诊断。先解决缺失或不兼容输入。保留初始重启文件，为每个情景新建运行目录。下载、编译和运行使用任务授权的存储及计算资源。
4. 做部门关源试验时，按[关源操作指南](references/emission_zero_out_ZH.md)设置目标源，并检查全球背景是否在关源区回填。
5. 核对是否到达计划终点，检查浓度与排放诊断、重启文件、MPI 日志及运行配置。提前中止时保留部分产物并指出失败的检查项。交接 NetCDF 时附上模型版本、情景、网格、单位和时间定义。

AirMosaic 提供按官方文档和发布版模板核对的手工运行指南。14.8.0 fullchem 示例为参考配置，仍待编译与积分验证。源码、数据与结果放在 Git 仓库之外的任务目录。[官方 14.8.0 快速入门](https://gchp.readthedocs.io/en/14.8.0/getting-started/quick-start.html)
