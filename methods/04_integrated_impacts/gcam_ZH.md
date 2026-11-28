# 解释 GCAM 情景输出

[English](gcam.md) | **中文**

GCAM 将社会经济假设、能源与土地系统、技术及气候政策连接为内部一致的情景。比较基准与干预时，应固定模型版本、地区定义及报告年份。情景差值以模型假设为条件，不等于经验识别的因果效应。

## 准备模型实验

先选择模型变体、版本及科学上要改变什么，再决定软件操作。未修改且兼容的发行包可以使用自带二进制和 XML。改变 C++ 行为需要源码编译，改变数据系统的处理可能需要重建匹配的输入 XML。这些操作针对模型的不同部分，不能相互替代。

1. 明确问题、基准与干预、模拟时期及产物，记录哪些假设保持相同、哪些发生变化，将模型、输入及二进制身份一起保留。
2. 选择兼容发行包或固定版本构建，分别核对运行环境与科学假设。构建成功不证明输入或校准正确。
3. 准备独立任务副本，明确配置、输入引用、日志及输出位置。配置名和相对路径取决于所选分支。保留原情景，避免多个任务同时写同一数据库。
4. 运行要求的实验，检查进程退出状态、要求时期是否完成、求解失败和数据库写入情况。看似成功的信息不足以证明数值运行成功。
5. 解释情景差异前，检查校准、核算一致性、地区与时间覆盖，以及相关假设的敏感性，将技术完成与科学验收分开。

已有 XML 不必为每个实验重新生成。重建输入可能改变校准与数据来源，因此必要时记录受影响模块和生成版本。原生模型输出保留任务身份；经检查及人工审核后，选定衍生成果才可登记复用。命令、平台差异、存储位置和人工适配项见[编译运行参考](../../skills/model/04_integrated_impacts/gcam/references/build-and-run_ZH.md)。

## 数量、价格与组件

提取前先确定对象：市场价格、部门产出、物理需求还是技术成本/投入组件。名称相似的 XML 节点未必分母相同。相乘前核对价格单位、数量单位、货币基年及聚合层级。模型价格不能自动解释为实际交易价或已验证的企业治理单位成本。

技术组件和取决于模型核算边界及系数。区分能源/材料投入、非能源成本和产出单位，避免中间投入重复计费或将所有组件视作独立支出。衍生指标保留源节点标签。

## GCAM-China 电价向水泥价格传导

### 输入与源码路径

沙箱采用 GCAM-China v8 发行包、Core 8.2 程序和 SSP2 配对情景。冲击仅将 `elec_segments_CHINA.xml` 中 2030 年新增煤电的十项 `input-OM-var/OM-var` 提高 **3.60 个 1975 年不变价美元/MWh 电**，即受影响技术每 GJ 电增加 1 个 1975 年美元。随后重新求解发电组合、区域供电和工业供电价格。 [电力技术参数](https://jgcri.github.io/gcam-doc/v8.2/en_technologies.html#electricity-technologies)

1. **区域供电 → 工业用电。** `electd_CHINA.xml` 定义 `elect_td_ind`，其上游投入为 `electricity domestic supply`，由 `market-name` 指定电网市场，`coefficient` 指定单位交付所需的电量，`input-cost` 给出非能源成本。以安徽 2030 年为例，每交付 1 GJ 工业用电需要从 `East China Grid` 取得 1.0416455 GJ，并计入 0.6316 个 1975 年美元/GJ 交付电量的非能源成本。该技术单位成本中的电力投入项等于区域供电价乘 1.0416455。
2. **工业用电 → 水泥技术成本。** `cement_CHINA.xml` 将水泥工艺接到本省 `elect_td_ind`，同时纳入水泥过程热和石灰石等投入。`EnergyInput::getPrice()` 读取指定市场价格并换算单位。`Technology::getTotalInputCost()` 调用生产函数，标准 `MinicamLeontiefProductionFunction::calcCosts()` 将单位产出所需的各项投入量与对应价格相乘后加总。用电系数给定时，直接电费变化等于吨电耗乘工业电价差。 [读取市场价](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/functions/source/energy_input.cpp#L333-L338) · [投入成本](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/functions/source/minicam_leontief_production_function.cpp#L60-L70) · [技术成本](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/technologies/source/technology.cpp#L1227-L1248)
3. **水泥技术成本 → 模型商品价。** `Subsector::getPrice()` 按模型工艺份额加权当期新增工艺成本，`Sector::getPrice()` 按子部门份额进一步汇总，`SupplySector::calcFinalSupplyPrice()` 把供应价写入市场。工艺替代可以改变价格。本次水泥配置没有另行估计企业销售加价如何调整。GCAM 可选的基于利润的停产规则作用于存量工艺产量。 [工艺加权](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/sectors/source/subsector.cpp#L319-L345) · [部门加权](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/sectors/source/sector.cpp#L324-L338) · [写入市场](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/sectors/source/supply_sector.cpp#L205-L216) · [停产规则](https://jgcri.github.io/gcam-doc/v8.2/en_technologies.html#general-technologies)

### 2030 年沙箱配对结果

| 全国加权指标 | 单位 | 基准 | 冲击 | 差值 |
|---|---|---:|---:|---:|
| 工业用电价 | 1975 年不变价美元/GJ | 10.5463 | 11.2118 | +0.6655 |
| 吨水泥技术成本 | 1975 年不变价美元/吨水泥 | 19.9423 | 20.2611 | +0.3188 |
| 模型水泥市场价 | 1975 年不变价美元/吨水泥 | 19.9423 | 20.2611 | +0.3188 |

两组均收敛至 2030 年，各覆盖 31 个省级工业电力市场和水泥市场。工业电价按各省基准水泥用电量加权，水泥成本及价格按各省基准产量加权。两组 2030 年均只有普通水泥工艺产出，在原生结果导出精度下，逐省水泥市场价等于该工艺的当期技术成本。对于数据库只记录当期产量的存量批次，吨成本沿用同省同工艺的当期技术成本。

基准吨电耗为 **117.01 kWh/吨**。分省用基准水泥用电量乘工业电价差，加总后除以基准水泥总产量，得到直接电费增加 **0.2803 个 1975 年美元/吨**。模型水泥价格变化比这一项多约 **0.0385 个 1975 年美元/吨**，这部分尚未逐项分解。沙箱试验编号为 `202611221738_gcam_cement_cost_shock`，可查阅其 `analysis/comparison.csv`、`analysis/cement_electricity_component.csv` 和 `analysis/independent_readback.json`。

### 实证校准

- **发电成本 → 电力批发价。** 用同一电区和时段的发电成本变化与现货出清价配对，考虑需求、阻塞和燃料技术构成。沙箱的冲击分母是指定新增煤电的运维成本增量。实证估计应明确边际发电成本的口径。 [广东电力现货市场的实证研究](https://ae.ruc.edu.cn/docs/2026-04/b120b5728f3743529589e2fcc61d5267.pdf)
- **批发价 → 工厂实际购电价。** 用厂级购电量、电费账单和合同结构匹配现货敞口，并计入适用的输配电费、线损和其他费用。按实际结算周期估计批发价变动在购电价上的体现程度。 [《电力现货市场基本规则》第三十四条](https://zfxxgk.ndrc.gov.cn/web/iteminfo.jsp?id=20272)
- **工厂电费 → 水泥出厂价。** 用相同工艺边界及时期的实测电量和产量核对吨电耗。用实际成交价、销量和其他成本驱动因素，估计每吨边际成本增加一个货币单位时，出厂价变化多少。考虑合同滞后、地区需求与竞争。价格传导率、百分比变化的弹性、加价水平和最终经济归宿需分别报告。制造业能源成本研究可为识别方法提供依据，所研究水泥市场的电价传导仍需匹配数据估计。 [制造业能源成本传导研究](https://www.aeaweb.org/articles?id=10.1257/app.20180474) · [治理成本与负担情景](cost_scenarios_ZH.md#情景设计)

## 区域比较

GCAM-China 与官方 GCAM-Core 的地区和部门结构不同，省码需按所选发行包映射。省级汇总排除 China/Global 聚合行，并显式报告缺省。全国数量只能在单位兼容、互不重叠时求和；全国价格仅在权重及分母兼容时才可按数量加权，零权重需明确解释。

配对情景保持相同地区及部门。分别报告结构、数量及单位价变化；固定年份比较不能说明完整时间路径。插值和缺年假设需可见。

## 证据与限制

检查情景/年份/地区覆盖、唯一行、单位、非有限值及组件闭合，保留基准/干预配对和来源。输出检查只验证数据库访问及结构；提取和绘图不证明求解收敛、校准质量或科学验收。

命令、配置、产物及编译排错统一见 [GCAM 技能](../../skills/model/04_integrated_impacts/gcam/SKILL_ZH.md)。没有模拟启动器；编译及配置修改仍为人工任务。历史专门参考提供[模型差异](../../skills/model/04_integrated_impacts/gcam/references/gcam-china-vs-official.md)及[单位解释](../../skills/model/04_integrated_impacts/gcam/03_data_extraction/references/price-unit-interpretation.md)。
