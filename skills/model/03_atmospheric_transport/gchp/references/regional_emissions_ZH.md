# 用 MEIC 替换 GCHP 的中国区域人为排放

[English](regional_emissions.md) | **中文**

从同一发行版生成两个 [GCHP 原生运行目录](setup_ZH.md)。基准使用全球清单，例如 CEDS。替换情景在中国境内使用 MEIC 覆盖对应人为源，境外沿用基准。在原生配置中修改目标条目，保留气象、化学辅助场和其余排放。以下以工业 SO₂ 为例说明如何修改，目录和标识符按自己的版本和数据调整。

## 1. 建立部门和物种对照

先列出要替换的源，例如农业、电力、工业、居民和道路交通。逐部门比较 MEIC 与全球清单的覆盖，包括工业溶剂、废弃物及非道路交通的归类。只对覆盖一致的组合进行替换。为每个组合记录原始 NetCDF 变量、目标化学物种、质量基准与单位、水平网格、年月、时间分配及排放层。NOₓ 和 VOC 需要单独核对质量基准与机制物种，避免重复换算。分别处理未纳入替换的航运、航空、火点和自然源。[HEMCO 自定义排放](https://gchp.readthedocs.io/en/14.8.0/geos-chem-shared-docs/supplemental-guides/custom-emissions-guide.html)

## 2. 在 `HEMCO_Config.rc` 中指定替换范围

1. 从全球清单中找到待替换的 `Species`、`Cat` 和 `Hier`。同物种、同类别内，较高 `Hier` 的区域排放在其掩膜内覆盖较低 `Hier` 的背景。如果多部门共享同一个 `Cat`，在两套配置中都为目标部门划出独立类别，并同步更新诊断的 `Cat`。重新分类后先核对基准通量，确认其他部门和已有区域清单的覆盖关系没有受影响。
2. 在 `MASKS` 注册中国掩膜，检查范围、值域和海岸线，再把掩膜编号加入 MEIC 条目的 `ScalIDs`。核对日变化、垂直分配及其他缩放因子，与所用清单的时间及空间口径配套。
3. 在替换情景启用新增条目，基准只启用全球条目。下面是**片段**，示例假定工业 SO₂ 已独立为 `Cat=101`，全球条目的 `Hier=5`。`101` 和 `1009` 是示例编号，需核对其实际用途及是否冲突。保持其他部门的条目与开关一致。

```text
# BASE EMISSIONS
# ExtNr Name           sourceFile                          sourceVar sourceTime          CRE SrcDim SrcUnit Species ScalIDs Cat Hier
0 MEIC_SO2_IND         $ROOT/MEIC/$YYYY/industry.nc     SO2       2000-2020/1-12/1/0 C   xy     kg/m2/s SO2     1009    101 56

# MASKS
# ScalID Name          sourceFile                          sourceVar sourceTime  CRE SrcDim SrcUnit Oper LonLatRange
1009 CHINA_MASK        $ROOT/MASKS/China_mask.generic.1x1.nc MASK     2000/1/1/0 C   xy     1       1    70/10/150/60
```

先检查原生模板是否已提供适用掩膜。若已存在，复用其名称、编号及输入映射。检查域内真实零排放、缺测和域外三种情况，避免把缺测或沿海空格当作人为零排放。用于同时关闭中国和域外某部门的试验时，还需要在两套清单中都关闭该部门。[类别、优先级与掩膜](https://hemco.readthedocs.io/en/stable/hco-ref-guide/hemco-config.html)

## 3. 在 `ExtData.rc` 中注册输入

GCHP 14.8 的 fullchem 使用 MAPL 的 `ExtData.rc` 读文件。为新增排放和掩膜注册与 HEMCO **左侧名称一致**的映射。设置真实路径、文件内变量、单位及时间模板。在下面示例中，`HcoDir` 指向自己的 HEMCO 数据目录，`industry.nc` 每年一个文件，含对应年份 12 个月初的时间坐标。排放映射的 `N` 表示按实际年份读入，`Y` 表示对通量用守恒重网格，前缀 `F` 表示每次更新之间保持值恒定。使用月气候态、不同时间编码或其他 GCHP 版本时，按该配置的映射规则调整。

```text
MEIC_SO2_IND kg/m2/s N Y F%y4-%m2-01T00:00:00 none none SO2 ./HcoDir/MEIC/%y4/industry.nc
CHINA_MASK   1       N Y -                      none none MASK ./HcoDir/MASKS/China_mask.generic.1x1.nc
```

用 `ncdump -h` 检查变量、维度和单位，用 `ncdump -v time` 核对月份。确认全球背景所需日期和数据仍可读。启用时间插值时，检查模拟起止时间前后所需的样本，包括跨月或跨年文件。[GCHP 配置文件说明](https://gchp.readthedocs.io/en/14.8.0/user-guide/configuration-files.html)

## 4. 先查排放，再比较浓度

1. 在 `HEMCO_Diagn.rc` 配置同物种、同类别的排放诊断，并把对应字段加入 `HISTORY.rc` 的 `Emissions` 集合。示例为 `Cat=101` 的 SO₂ 基础排放保留各层通量，诊断窗口在两情景中一致。先查域内是否由 MEIC 接替、域外是否保持基准、边界是否出现漏算或重复。用网格面积和时间权重积分排放通量，单位统一后再比较部门总量。

   ```text
   # HEMCO_Diagn.rc
   EmisSO2_Industry SO2 0 101 -1 3 kg/m2/s Industrial_SO2_flux

   # HISTORY.rc — append to Emissions.fields
   'EmisSO2_Industry', 'GCHPchem',
   ```

2. 在 `HISTORY.rc` 选择与目标相符的浓度变量，例如 `AerosolMass` 的 `PM25`。两情景共用模型版本、气象、初始场、网格和诊断时段。以 `替换情景 − 基准` 计算同一地表层的浓度差，并报告单位、时段、区域面积加权均值与空间分布。境外浓度也可能因输送与化学响应而改变，境外排放是否保持则通过排放诊断判断。[GCHP 输出变量和垂直层](https://gchp.readthedocs.io/en/14.8.0/user-guide/output_files.html)

在替换区内关闭指定部门时，使用[关源操作指南](emission_zero_out_ZH.md)准备配对试验。
