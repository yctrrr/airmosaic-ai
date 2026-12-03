# GEOS-Chem High Performance（GCHP）

[English](gchp.md) | **中文**

## 模型选择

GEOS-Chem High Performance（GCHP）是全球化学输送模型，在六面立方球网格上用 FV3 计算输送，由 MAPL/ESMF 管理输入与组件耦合，并用 MPI 跨核并行。同一化学机制可在 Classic 和 GCHP 中运行，网格、输送和输入处理差异仍会影响浓度。[GCHP 模型说明](https://gmd.copernicus.org/articles/15/8731/2022/)

配置与运行见 [GCHP 技能](../../skills/model/03_atmospheric_transport/gchp/SKILL_ZH.md)。Classic、GCHP 与 Adjoint 的适用问题见 [GEOS-Chem 模拟总览](geos_chem_ZH.md)。

## 网格与试验设计

全球评估或跨区域比较需要各地空间精细度相近时，选用均匀网格。重点区域需要加密且须保留全球输送时，选用拉伸网格。联合选择基础 `Cn` 分辨率、目标经纬度和拉伸因子，检查受体区及上风向源区的实际网格尺度。增大拉伸因子会使目标区外部分网格变粗，结论依赖这些源区时可评估分辨率敏感性。[拉伸网格方法](https://gmd.copernicus.org/articles/14/5977/2021/)

确定模型版本、气象产品、输送输入、垂直层、化学与气溶胶机制、分析期和预热期。按目标物种及其对初始化的敏感性选择预热时间。做成对排放敏感性试验时，保持气象、网格和过程设置一致，基准与扰动情景从分叉时刻的同一重启场出发。记录受扰动的输入和扰动起点。

## 排放配置与浓度分析

1. **统一排放口径。** 在 HEMCO 中记录清单版本、物种与部门映射、单位、时间分配及垂直分配。用区域清单替换全球清单时，为对应物种和部门设置互补的覆盖范围与优先级。单独核对航运、航空、火点和自然源。用排放诊断核对面积积分总量、季节变化和替换边界两侧的空间分布。[HEMCO 方法](https://gmd.copernicus.org/articles/14/5487/2021/)
2. **计算浓度响应。** 按研究问题选择比例减排、部门关闭或区域扰动，规定差值方向，在同一诊断窗口计算。例如 `基准浓度 − 扰动情景浓度` 为正，表示扰动使该处浓度下降。化学非线性可能使各部门关闭响应无法直接相加。合并时报告残差和所用归一化方法，解释结果时注明扰动幅度。 [关源试验方法](emission_zero_out_ZH.md)
3. **评估基准与交接输出。** 统一模拟和观测的站点位置匹配规则、时区与平均窗口，检查研究所需尺度上的偏差及时空变化。记录浓度诊断定义、单位、垂直层、情景及时间覆盖，保留网格几何、面积和重网格方法。用于健康或暴露不平等分析时，附上人口栅格配准规则。[站点观测方法](pm25_stations_ZH.md) · [健康影响方法](../04_integrated_impacts/health_impacts_ZH.md)

## AirMosaic 实施范围

[原生配置指南](../../skills/model/03_atmospheric_transport/gchp/references/setup_ZH.md)以 14.8.0 为例说明操作流程。[MEIC 教程](../../skills/model/03_atmospheric_transport/gchp/references/regional_emissions_ZH.md)示范如何替换区域内指定部门的排放并核对排放和浓度差异。指南依据官方文档和发布版模板编写。
