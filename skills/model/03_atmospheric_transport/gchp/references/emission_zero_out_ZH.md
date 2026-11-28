# 在 GCHP 中关闭中国农业排放

[English](emission_zero_out.md) | **中文**

使用已核对的 MEIC 区域替换基准，并按[关源 Method](../../../../../methods/03_atmospheric_transport/emission_zero_out_ZH.md)定义响应和受体。以下以农业 NH₃ 演示配置。若关闭整个农业部门，要把同一操作应用到研究范围内该部门的所有排放物种及拆分示踪物。

## 从相同配置生成两场

1. 按[原生运行指南](setup_ZH.md)和[MEIC 替换教程](regional_emissions_ZH.md)准备基准和关源两个独立运行目录。共用初始重启场、模拟起点、气象、化学和诊断时段。保留一份关源前后的配置差异。
2. 查明所有提供农业 NH₃ 的 HEMCO 记录。示例中 MEIC 与 CEDS 农业 NH₃ 在两场都用类别 `101`，MEIC 的优先级 `56` 高于 CEDS 的 `5`，区域由掩膜 `1009` 限定。若基准中多个部门共享同一类别，先在两场为农业建立独立类别，并复查变更前后的基准排放通量等价。核实是否有生物燃料、合用部门、独立扩展或其他层的条目也属于干预范围。 [HEMCO 类别和优先级](https://hemco.readthedocs.io/en/3.7.0/hco-ref-guide/hemco-config.html#hier)
3. 基准保留 `ScalIDs=1009`。在关源场中，保留 MEIC 输入、掩膜和优先级，增加零乘数 `8901` 并附加到现有 `ScalIDs`。下面是示例片段，路径、日期、类别和编号用基准中核实过的值。若同一行还有物种拆分、时间或垂直分配因子，保留并附加。区域覆盖行需要持续启用，以有效的零通量覆盖同类别的全球背景。 [HEMCO 缩放因子](https://hemco.readthedocs.io/en/3.7.0/hco-ref-guide/hemco-config.html#scale-factors)

```text
# BASE EMISSIONS in the zero-out case
# ExtNr Name         sourceFile                      sourceVar sourceTime          CRE SrcDim SrcUnit Species ScalIDs   Cat Hier
0 MEIC_NH3_AGR       $ROOT/MEIC/$YYYY/agriculture.nc NH3       2000-2020/1-12/1/0 C   xy     kg/m2/s NH3     1009/8901 101 56

# SCALE FACTORS
8901 ZERO_AGRICULTURE 0.0 - - - xy unitless 1
```

常量 `8901` 在 HEMCO 中直接定义，现有 NetCDF 排放和掩膜继续使用原有 `ExtData.rc` 映射。若使用新输入字段或新掩膜，在 MAPL 输入中同步注册。关源区还存在其他来源或高层、扩展排放时，逐项核对其是否属于同一干预。 [GCHP 输入与诊断文件](https://gchp.readthedocs.io/en/14.2.3/user-guide/configuration-files.html)

## 运行并验收

两场使用相同的 `HEMCO_Diagn.rc` 和 `HISTORY.rc`。配置农业类别和总排放的诊断，检查并复用已有同名条目。保留三维通量以核对释放层。浓度输出可选 `SpeciesConcVV_NH3`、`PM25`、`AerMassNH4`、`AerMassNIT` 和 `AerMassSO4`，以所选版本和化学机制注册的字段为准。

```text
# HEMCO_Diagn.rc
EmisNH3_Agriculture NH3 0 101 -1 3 kg/m2/s Agricultural_NH3_flux
EmisNH3_Total       NH3 -1 -1 -1 3 kg/m2/s Total_NH3_flux

# HISTORY.rc, Emissions.fields
'EmisNH3_Agriculture', 'GCHPchem',
'EmisNH3_Total', 'GCHPchem',
```

1. 两场运行到同一计划终点，再对比相同窗口的排放诊断。验证目标在 HEMCO 实际应用的模式网格掩膜内归零，域外未相交格点保留基准值。可用 `总通量 − 目标通量` 核对非目标排放，并选取原样保留的类别逐格验证。
2. 将跨界格点单列。源掩膜重网格后的覆盖可能与按 C24 格点中心划定的统计区域不同。用格点边界、源掩膜和基准通量解释残余。若内部格点仍出现目标排放，检查低优先级回填、同物种其他类别和高层通量。
3. 对齐浓度的时间、单位、水平坐标及垂直层序，按 **基准 − 关源** 输出逐格差值和受体区均值。14.2.3 中 `Emissions` 与浓度诊断的垂直层序不同，分别按对应集合读取。交接两场浓度 NetCDF、差值、网格权重、场景开关和排放核对表。 [GCHP 14.2.3 输出文件](https://gchp.readthedocs.io/en/14.2.3/user-guide/output_files.html)
