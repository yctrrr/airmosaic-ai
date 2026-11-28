# 能源系统模型分类、比较与排放清单衔接

<!-- README-I18N:START -->

[English](energy_system_models.md) | **中文**

<!-- README-I18N:END -->

## 按研究问题选择模型

能源系统模型在指定空间和时间尺度上表征需求、技术、资源与政策。通用框架提供方程与求解软件，地区应用另需校准数据、网络、参数和情景。同一框架下，各应用的分辨率、部门覆盖及数据可得性也会不同。

| 主要研究问题 | 代表模型 | 比较时保留的信息 |
|---|---|---|
| 发电、储能和输电建多少、在哪里布局、怎样运行 | PyPSA、SWITCH、GenX、CISPO | 网络与天气年、运行时段及权重、投资期、装机、调度和系统成本。 [PyPSA](https://pypsa.org/) · [SWITCH](https://switch-model.org/) · [GenX](https://genxproject.github.io/GenX.jl/stable/) · [CISPO 研究](https://www.nature.com/articles/s41893-026-01941-5) |
| 电、热、氢等能源载体怎样通过网络和转换设备协同 | Calliope、部门耦合版 PyPSA | 转换效率、负荷曲线、存储与输送约束。 [Calliope](https://calliope.readthedocs.io/en/stable/) |
| 给定需求、资源和政策约束，长期采用何种技术与燃料组合 | TIMES、MESSAGEix、OSeMOSYS | 需求驱动因素、技术投运期、技术与能源品平衡、折现系统成本、装机与燃料路径。 [TIMES](https://iea-etsap.org/the-official-documentation/) · [MESSAGEix](https://docs.messageix.org/en/stable/) · [OSeMOSYS](https://osemosys.readthedocs.io/en/latest/) |
| 能源、经济、土地等系统怎样在同一情景下变化 | GCAM、MESSAGEix-GLOBIOM | 社会经济情景、区域聚合、技术选择或优化假设、部门能耗及排放路径。 [GCAM](https://jgcri.github.io/gcam-doc/overview.html) · [MESSAGEix-GLOBIOM](https://docs.messageix.org/en/stable/) |
| 给定装机在实际运行约束下能否可靠供电 | PLEXOS 的生产成本模拟、PRAS 的资源充裕度模拟 | 逐时调度、缺供电量、机组故障、天气样本和可靠性指标。 [PLEXOS](https://www.energyexemplar.com/plexos) · [PRAS](https://www.nrel.gov/docs/fy21osti/79698.pdf) |
| 节能、燃料替代及末端措施如何改变能耗、排放与成本 | LEAP、GAINS | 活动路径、技术实施率、因子、治理份额与措施成本。 [LEAP](https://www.sei.org/tools/leap-low-emissions-analysis-platform/) · [GAINS](https://gains.docs.iiasa.ac.at/model/index.html) |

中国应用中，PyPSA-China、SWITCH-China 面向电力系统，PyPSA-China 的 PIK 工作流以省级节点建模，支持全年 8,760 小时。China TIMES 2.0 覆盖全能源系统，已发表的灵活性案例通过嵌套代表性时段表示小时级约束。GCAM-China 在全球模型中显式表示中国省区。即使都报告煤耗或 CO₂，各应用的研究范围和求解机制也需单独核对。 [PyPSA-China](https://pypsa.github.io/PyPSA-China/stable/model/) · [SWITCH-China](https://github.com/switch-model/switch-china-open-model) · [China TIMES 2.0](https://www.nature.com/articles/s41467-026-71410-2) · [GCAM-China](https://umd-cgs.github.io/metarepo_gcam-china/metarepo.html)

## 文献中的 PyPSA 与 TIMES 对照

PyPSA 和 TIMES 都能在系统约束下优化投资和运行。下面的研究说明，部门覆盖、电网表示和时间分辨率会改变具体应用能回答的问题。

| 对照项 | PyPSA 应用 | TIMES 应用 | 文献与证据口径 |
|---|---|---|---|
| 部门覆盖 | **PyPSA-Eur** 的部门耦合版本表示电力、供热、交通和工业，可联合规划相关基础设施。 | **TIMES-Europe** 覆盖能源供应、建筑、工业和交通，并显式平衡电、热、氢和甲烷。 | 两套应用都支持多部门分析。 [Gaugl 等，2025，第 2.2 节](https://doi.org/10.1007/s00502-025-01345-x) |
| 输电与空间细度 | **PyPSA-Eur** 可保留高压电网的节点和线路，也可调整节点聚类的粒度。 | 对照中的 **TIMES-Europe** 采用一国一节点，通过区域交换表示跨国输电。 | 按国家聚合时，国内输电瓶颈可能被掩盖。 [Gaugl 等，2025，第 3.4 节](https://doi.org/10.1007/s00502-025-01345-x) |
| 储能与需求响应 | 所比较的 **PyPSA-Eur** 案例表示储能、调度、输电和电动汽车等可调负荷。 | 所比较的 **TIMES-Europe** 案例表示储能、调度和输电。**China TIMES 2.0** 还评估了负荷转移和车网互动。 | 按各应用实际启用的选项比较。 [Gaugl 等，2025，第 2.1 节](https://doi.org/10.1007/s00502-025-01345-x) · [张枢、陈文颖，2026](https://doi.org/10.1038/s41467-026-71410-2) |
| 中国应用的时间分辨率 | **PyPSA-China（PIK）**可用全年 8,760 小时表示省级系统运行。 | **China TIMES 2.0** 的论文案例采用 56 个嵌套代表时段，含部分逐小时细节。在其敏感性分析中，两种较粗的年内配置相对无年内约束的配置，使 2055 年火电装机增加 16%–21%。 | 百分比反映 China TIMES 2.0 内部的时间设定敏感性。 [PyPSA-China 模型说明](https://pypsa.github.io/PyPSA-China/stable/model/) · [张枢、陈文颖，2026](https://doi.org/10.1038/s41467-026-71410-2) |
| 共同情景框架下的数值差异 | 在德国氢能研究中，电解槽成本和效率更乐观时，**PyPSA-Eur** 给出的 2045 年电解制氢量比参照情景增加约 100 PJ。 | 基于 TIMES 的 **TAM-Supply** 在同一组情景比较中变化较小。 | 研究对齐了部分情景假设，各模型仍保留自身结构及部分输入。 [Siegle 等，工作论文修订稿，图 8](https://www.gerad.ca/en/papers/G-2025-74.pdf) |
| 长期规划与逐时运行的衔接 | 德国 PtX 研究用 **PyPSA-Eur** 按装机路径评估逐小时运行。中国会议研究用省级 **PyPSA-China–TIMES** 模型测试 48–72 小时的极端天气事件。 | 德国案例由 **TAM-Supply** 提供装机路径。中国案例先由年度基准情景确定发电、固定储能、省间输电容量，再调度极端天气事件。 | 两个案例检验规划方案在具体时段的运行表现。中国案例的证据来自会议摘要。 [德国 PtX 研究](https://www.sciencedirect.com/science/article/pii/S0360319926047130) · [丁琪、陈文颖，2026 年会议摘要](https://indico-cdex.ep.tsinghua.edu.cn/event/215/contributions/3135/) |

若要单独估计模型结构对储能、输电、煤耗或排放的影响，应先对齐需求、天气、技术成本、政策和结果口径，再让两套模型各自求解。这里的中国文献主要支持时间分辨率敏感性和规划–运行耦合分析。已核对来源中，PyPSA-China 与 China TIMES 同口径独立对跑仍缺公开证据。

## 对齐情景与成本口径

记录服务需求、基年校准、燃料热值、天气和时段权重、资源上限、存量投运期、政策与规划预见性。区分一次性投资、年化投资与运营支出，以及跨期折现系统成本。比较成本差前，对齐价格年、贴现率、系统边界和碳支付处理。先核对能源量、装机和排放，再用成本结果做下游分析。说明哪些条件外生给定，哪些结果由模型求解。

## 成本冲击如何改变模型价格

记录受到冲击的输入、单位和技术投运期，沿电力节点或能源品市场追踪变化，并注明读取的价格字段。电力节点边际价、工业购电价、单位生产成本和产品销售价对应供应链中的不同环节。先确认所用模型及情景覆盖到哪一环。

| 核对的实现 | 输入与计算 | 价格输出与口径 |
|---|---|---|
| **PyPSA 1.2.4** | 输入 `Generator.marginal_cost` 或燃料供应成本、转换设备 `Link.efficiency`、容量与流量上限、`Load.p_set` 及 `snapshot_weightings.objective`。`define_objective()` 建立加权成本目标，`define_nodal_balance_constraints()` 在每个节点和时段平衡发电、输送、储能及负荷。 | 在线性求解中，`assign_duals()` 将 `Bus-nodal_balance` 的对偶值写入 `n.buses_t.marginal_price`，`post_processing()` 再除以目标函数权重。所得价格衡量该节点和时段多满足一单位负荷的边际系统成本。输电和容量约束可能改变边际供给。 [目标函数与价格输出](https://github.com/PyPSA/PyPSA/blob/v1.2.4/pypsa/optimization/optimize.py) · [节点平衡](https://github.com/PyPSA/PyPSA/blob/v1.2.4/pypsa/optimization/constraints.py#L993-L1185) |
| **PyPSA-China（PIK）1.3.2** | `load_costs()` 读取规划年成本表，将投资年化并计入固定运维，生成 `VOM + fuel / efficiency` 技术成本项。设置冲击前，追踪相应技术实际采用的 `Generator` 或燃料节点与 `Link` 配置。`prepare_network.py` 写入分省负荷曲线。可通过 `heat_coupling` 启用供热耦合，例如热泵 `Link` 连接电与热。 | `solve_network.py` 调用 PyPSA 优化并导出网络。该发行版声明使用 PyPSA 0.35.1，省级电力节点的平衡对偶值输出为 `marginal_price`。计算覆盖已建模的能源载体与负荷。核对的工作流没有独立的水泥商品、工厂购电合同或销售定价方程。 [成本输入](https://github.com/PyPSA/PyPSA-China/blob/v1.3.2/workflow/scripts/add_electricity.py#L49-L118) · [网络输入](https://github.com/PyPSA/PyPSA-China/blob/v1.3.2/workflow/scripts/prepare_network.py) · [求解和导出](https://github.com/PyPSA/PyPSA-China/blob/v1.3.2/workflow/scripts/solve_network.py) · [PyPSA 0.35.1 价格输出](https://github.com/PyPSA/PyPSA/blob/v0.35.1/pypsa/optimization/optimize.py#L632-L705) |
| **TIMES 4.7.3** | `NCAP_COST` 和 `NCAP_FOM` 分别设置单位容量投资与固定运维，`ACT_COST` 设置单位活动的变动成本。`ACT_EFF` 或 `FLO_FUNC` 将活动量与商品流量关联，或定义商品组间的转换。`COM_PROJ` 设置需求，启用 `COM_ELAST` 时允许需求调整。这些参数与贸易和容量约束共同决定成本响应。 | `eqcombal.mod` 建立商品平衡，`rptmain.rpt` 将 `EQE_COMBAL.M` 或 `EQG_COMBAL.M` 的对偶值除以该时期各年的贴现因子之和，输出 `PAR_COMBALEM` 或 `PAR_COMBALGM`。所得年度未折现影子价格以单位商品为分母，区分地区、时期和时段。China TIMES 2.0 表示了水泥工艺，并报告电力边际成本。追踪具体水泥商品的影子价格仍需对应情景数据库与报表。 [参数定义](https://times.readthedocs.io/en/latest/part-2/03-parameters.html) · [平衡方程](https://github.com/etsap-TIMES/TIMES_model/blob/v4.7.3/eqcombal.mod) · [价格报表](https://github.com/etsap-TIMES/TIMES_model/blob/v4.7.3/rptmain.rpt#L240-L247) · [China TIMES 2.0](https://doi.org/10.1038/s41467-026-71410-2) |
| **GCAM-China v8，Core 8.2** | `OM-var` 改变指定投运期的发电技术成本。`minicam-energy-input` 指定投入商品，`market-name` 选择购入市场，`coefficient` 给出单位产出的投入量。生产函数按模型投入价格加总成本，再按模型份额汇总当期新增工艺成本。 | `technology/cost` 为技术成本，`Marketplace/market/price` 为商品市场价。对本次核对的供应部门，后者是按技术成本形成的模型供应价。 [技术输入](https://jgcri.github.io/gcam-doc/v8.2/en_technologies.html) · [供应价源码](https://github.com/JGCRI/gcam-core/blob/gcam-v8.2/cvs/objects/sectors/source/supply_sector.cpp#L205-L216) · [GCAM 源码路径与水泥案例](../04_integrated_impacts/gcam_ZH.md#gcam-china-电价向水泥价格传导) |

PyPSA 四小时沙箱中，燃气供应成本上升 5 个合成货币单位/MWh 燃料，机组转换效率为 50%。燃气处于边际的两个时段，负荷节点电价上升 10 个合成货币单位/MWh 电。其余两个时段由风电提供边际供给，节点电价维持为零。小幅增加负荷后重新求解，复核了原来的对偶值。该试验验证了算例的电力调度响应。工厂电费取决于购电如何结算。分析产品价格时，按[水泥案例的校准步骤](../04_integrated_impacts/gcam_ZH.md#实证校准)追踪结算电价、单位投入和售价。

## 从模型输出提取排放活动量

以情景、模型地区、时期、源部门、过程、技术或投运期、燃料为键，记录代表范围、单位、来源版本和燃料口径。把燃烧活动留在发电端或其他用能端所在地区，并保留原值和换算过程。

1. 优先提取进入燃烧过程的燃料流。只有发电量时，按一致的毛／净发电与低位／高位热值口径，用发电量除以效率得到燃料能量。热电联产把电、热分别保留用于核对，每份燃料仅计一次。调入电量和储能放电不产生本地燃烧活动。
2. MW 等功率量乘各时段代表小时数后得到能量。若结果字段已经是时段或时期能源量，先确认报表口径再汇总。同一燃料口径下 1 MWh = 3.6 GJ。计算地区能源平衡，并与同地域、同基年的能源平衡表核对。
3. 将地区、部门、过程、燃料和技术映射到清单。省级量下放到厂级需要独立的机组分配依据。匹配同活动口径的未治理排放因子和互斥的末端治理路线。使用已含治理的因子时，应采用与该因子匹配的核算路径。上游开采和电力调入与燃烧分开，避免重复计量。
4. 核对未匹配项与转换前后的燃料总量，分别处理燃烧 CO₂、SO₂、NOₓ 和一次 PM₂.₅。向大气模型交付前，另行校验点源、网格分配和时间变化。

排放因子与末端治理计算见[排放核算](../02_emission_inventory/emission_accounting_ZH.md)，厂级和网格分配见[空间清单方法](../02_emission_inventory/spatial_inventory_ZH.md)。具体操作见 [PyPSA](../../skills/model/01_socioeconomic_natural_change/pypsa/SKILL_ZH.md)、[PyPSA-China](../../skills/model/01_socioeconomic_natural_change/pypsa-china/SKILL_ZH.md) 和 [TIMES](../../skills/model/01_socioeconomic_natural_change/times/SKILL_ZH.md)。
