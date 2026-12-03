# GCAM 情景运行与输出分析

[English](gcam.md) | **中文**

GCAM 将社会经济驱动、能源与土地系统、技术选择和气候政策连接起来，按模型时期求解。使用 GCAM-Core 或 GCAM-China 时，先核对版本、地区、部门和技术定义。一般性的研究问题、对照设计和验证标准见[共享建模方案](../shared/model_planning_ZH.md)。

## 配置并运行情景

1. **选择发行包。** 先用兼容版本自带的程序和输入 XML 跑参考情景。修改 C++ 求解或模型行为时从源码构建；调整原始数据或数据处理规则时，用匹配版本的 gcamdata 重建受影响的 XML。仅改变情景参数时，通常可以使用发行包输入并追加覆盖组件。[编译与运行指南](../../skills/model/04_integrated_impacts/gcam/references/build-and-run_ZH.md)
2. **定义情景。** 从发行包的参考配置（通常为 `configuration_ref.xml`）建立任务配置。用 `scenarioName` 标识情景，用 `ScenarioComponents` 按序加载输入和覆盖组件。后读入的匹配值可覆盖先前设置。记录实际载入的人口、GDP、技术和政策假设。SSP 说明社会经济路径；碳税、排放约束或气候目标由所选政策组件及运行模式定义。比较一项政策时，在同一基准上只修改该政策及必要的配套设置。[官方配置说明](https://jgcri.github.io/gcam-doc/user-guide.html#configuration-file)
3. **从任务副本启动。** 按所选版本的方式在 `exe` 目录启动，核对配置和 XML 的相对路径、模型时期以及 `xmldb-location` 指定的数据库目录。启用所需的数据库输出，避免多个任务同时向同一数据库写入。需要技术、投入或排放明细时，运行前检查输出过滤器是否保留相应节点。[官方运行和数据库输出说明](https://jgcri.github.io/gcam-doc/user-guide.html)
4. **检查求解。** 核对退出码、主日志中各目标时期的完成情况、未求解市场和数据库写入状态。以校准时期的输出核对关键基准量，并检查政策在预期市场和时期生效、约束型情景满足所设约束。[共享模型复现方法](../shared/model_reproduction_ZH.md)

## 查询并导出结果

模型完成写入后，用版本匹配的 ModelInterface 打开 `xmldb-location` 指向的 BaseX 数据库。先选定情景、地区和查询，检查少量结果的变量和单位，再使用同一查询批量导出 CSV。多个情景使用同一组地区、模型年份和查询定义。原始数据库、实际使用的查询 XML 和导出表应能相互追溯。[官方 ModelInterface 指南](https://jgcri.github.io/gcam-doc/user-guide.html#modelinterface)

| 研究对象 | 查询与输出口径 |
|---|---|
| 生产、需求和投入 | 分别提取部门或工艺产出、需求以及各项投入。保留产品或投入名称、模型年份和物理单位，核对查询返回的是供应、使用还是服务量。 |
| 技术成本、部门成本和市场价 | 分别提取 `technology/cost`、需要时的 `sector/cost`，以及 `Marketplace/market/price`。核对商品、市场地区、价格分母与货币基年。估算价值量时，先把数量换算到价格分母对应的物理单位。 |
| 排放与土地利用 | 排放保留污染物、来源部门、单位和时期，核对碳质量与 CO₂ 质量口径。土地利用保留分类、空间层级及面积单位。 |

整理成长表时，保留情景、地区或市场、模型年份、变量、数值和单位，按需加入部门、技术、投运期和投入品。GCAM-China 的省份映射应采用所选发行包定义。汇总互不重叠的省级数量时排除中国和全球合计行；计算加权均价时，注明权重对应的商品、时期及情景，单独处理零权重与缺省。通用的来源、缺测及单位核对见[共享数据质量方法](../shared/data_quality_ZH.md)。

AirMosaic 对已有输出提供结构检查、市场及技术数据提取、省级汇总和绘图。数据库布局、参数和 CSV 字段见[输出操作指南](../../skills/model/04_integrated_impacts/gcam/references/operations_ZH.md)。模型编译与启动按所选版本手工执行。

## 价格形成与成本传导

分析上游价格变化时，将商品市场、技术投入和单位产出接起来。以 GCAM-Core v8.2 的标准 Leontief 生产函数为例，`EnergyInput::getPrice()` 读取指定市场的投入价并换算单位，`Technology::getTotalInputCost()` 调用生产函数加总各项单位投入成本。投入系数固定时，某项直接成本变化为单位产出投入量乘对应市场价差。 [市场价格读取](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/functions/source/energy_input.cpp#L333-L338) · [生产函数](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/functions/source/minicam_leontief_production_function.cpp#L60-L70) · [技术成本](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/technologies/source/technology.cpp#L1227-L1248)

对采用成本定价的供应部门，`Subsector::getPrice()` 按工艺份额加权当期新增工艺成本，`Sector::getPrice()` 按子部门份额汇总，`SupplySector::calcFinalSupplyPrice()` 将部门供应价写入市场。重新求解可能同时改变其他投入价格和技术份额，因此比较时分别报告直接投入成本、总技术成本和模型市场价。 [子部门定价](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/sectors/source/subsector.cpp#L319-L345) · [部门定价](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/sectors/source/sector.cpp#L324-L338) · [供应价写入](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/sectors/source/supply_sector.cpp#L205-L216)

### 实证校准

从发电成本追踪到工业品实际售价时，按市场和时期匹配批发出清价、合同与账单购电价、单位产品电耗及出厂成交价。估计售价对成本的响应时，考虑其他投入价格、需求、竞争与合同滞后，并分别报告单位成本传导率、价格弹性和加价。模型情景价格用于解释所设机制，实际售价传导及负担归属需结合相应观测。 [制造业能源成本传导研究](https://www.aeaweb.org/articles?id=10.1257/app.20180474) · [成本与分配情景](cost_scenarios_ZH.md#情景设计)
