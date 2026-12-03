# GEOS-Chem 模拟

[English](geos_chem.md) | **中文**

## 科学作用

GEOS-Chem 在气象和初始/边界条件约束下，计算排放、化学生成/损失、输送/混合与沉降共同塑造的大气组成。正向情景研究模型轨迹如何随干预改变，伴随研究一个明确标量响应对大量控制量的局地变化率。若无恰当研究设计，两者都不能直接识别政策因果效应。[模型基础](https://doi.org/10.1029/2001JD000807)。

## 选择 GEOS-Chem 模型

| 模型 | 研究用途 | AirMosaic 方法与技能 |
|---|---|---|
| GEOS-Chem Classic | 经纬网格上的正向模拟。项目已有 [Classic 14.8.0](https://github.com/geoschem/GCClassic/releases/tag/14.8.0) 与 MERRA-2 的输送示踪试验。 | [正向场与单位](#正向场与单位) · [Classic 编译与运行指南](../../skills/model/03_atmospheric_transport/geos-chem/references/usage_ZH.md) |
| GEOS-Chem High Performance（GCHP） | 用 MPI 在均匀或拉伸立方球网格上做全球正向模拟。项目提供参考配置及 MEIC 区域排放清单替换教程。 | [GCHP 方法](gchp_ZH.md) · [GCHP 技能](../../skills/model/03_atmospheric_transport/gchp/SKILL_ZH.md) |
| GEOS-Chem Adjoint | 计算指定响应对初态或排放的局地灵敏度。项目用[公开 v35l 分支](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35)及其配套正向模型开展化学分量的正向、伴随和梯度检查。 | [伴随控制量与响应](#伴随控制量与响应) · [Adjoint 编译与运行指南](../../skills/model/03_atmospheric_transport/geos-chem/references/adjoint_ZH.md) |

[GEOS-Chem 技能](../../skills/model/03_atmospheric_transport/geos-chem/SKILL_ZH.md)汇集 Classic 和 Adjoint 的操作指南、配置模板与输出检查。各示范试验的适用范围见下文。

## 设计对比试验

运行前明确物种/家族、受体格点、层次、时段、单位、平均方式和控制量。区分排放干预、初态敏感性与气象变化；保持其他输入一致，研究交互作用时采用明确的因子设计。气象、清单、重启和辅助数据按产品、网格、垂直定义和实际时间覆盖匹配。4×5 网格代表大气体积，不能当作路边监测值；提高输出频率不能弥补空间代表性不足。

初态与预热长度取决于物种寿命和目标统计量，一小时输送示范不能证明化学平衡。科学应用还需检查初始化敏感性、充分的气象/排放覆盖和独立观测评价，并区分浓度、清单、气象与数值不确定性。

## 正向场与单位

保存原始浓度场及结束重启，并附情景、源码/程序、配置和输入来源。`SpeciesConcVV_*` 是干空气体积混合比；结束重启是瞬时状态，诊断可能是区间平均。转为环境质量浓度需要分子量、空气密度、温压及干湿空气约定；PM2.5 还需要合理的组分、粒径比例和气溶胶水约定。本 TransportTracers 案例未建立 PM2.5 化学能力。

核对真实时段和平均方式、坐标、混合压力层、物种、维度、单位及有限值。与观测比较时统一当地/UTC 时间含义、垂直定义和共同有效范围，区分仪器/代表性误差与模型偏差，并让评价独立于校准。向[影响评估](../04_integrated_impacts/health_impacts_ZH.md)传递原浓度情景、暴露定义及不确定性；将校准关系用于干预情景须单独论证。

## 伴随控制量与响应

### 受体目标与反向传播

用 $x_n$ 表示第 $n$ 步的大气示踪物状态， $E_n$ 是该步注入的排放。先选一个标量目标 $J$，例如某城市的地表平均 PM₂.₅，或某省的过早死亡人数。用 $q_n$ 表示目标通过浓度、暴露和权重公式直接得到的对 $x_n$ 的导数。若目标公式本身不显式依赖排放，反向链式法则为：

$$
x_{n+1}=F_n(x_n,E_n),\qquad
\lambda_N=q_N,\qquad
\lambda_n=q_n+
\left(\frac{\partial F_n}{\partial x_n}\right)^{T}\lambda_{n+1},\qquad
g_{E_n}=\left(\frac{\partial F_n}{\partial E_n}\right)^{T}\lambda_{n+1}.
$$

正向运行确定参考轨迹。反向运行读取检查点保存的状态，按相反顺序应用已启用过程的伴随。v35l 的 `CALC_ADJ_FORCE_FOR_SENS` 把目标导数加到 `STT_ADJ`，随后经化学、输送等已启用过程反传。给定一个标量目标，一次反向运行可得到多个排放控制量的梯度。受体掩膜决定在哪里评价目标，排放控制量及其扰动决定在哪里改变排放。 [伴随原理](https://doi.org/10.5194/acp-7-2413-2007) · [v35l 驱动](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/inverse_driver.f#L1099) · [强迫入口和反向过程](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/geos_chem_adj_mod.f#L802)。

### 将过早死亡设为目标

以固定基线死亡率的归因负担为例。 $r$ 表示受体格点， $a$ 表示年龄–性别组， $k$ 表示病因。 $P$ 为人数， $m$ 为匹配人群的年度基线死亡率，单位为每十万人。 $C_{\mathrm{ref}}$ 为参考浓度，暴露均值 $\bar C_r=\sum_n w_n C_{r,n}$，其中 $w_n$ 为归一化的时间权重。病因、适用人群和低于参考浓度时的处理须服从所选健康模型。 [健康影响方法](../04_integrated_impacts/health_impacts_ZH.md)。

$$
B_{r,a,k}=\frac{P_{r,a}\thinspace m_{r,a,k}}{100\thinspace 000},\qquad
J=\sum_{r,a,k} B_{r,a,k}
  \left[1-\frac{RR_{a,k}(C_{\mathrm{ref}})}
  {RR_{a,k}(\max(\bar C_r,C_{\mathrm{ref}}))}\right].
$$

$$
\frac{\partial J}{\partial \bar C_r}
=\sum_{a,k}B_{r,a,k}
  \frac{RR_{a,k}(C_{\mathrm{ref}})RR'_{a,k}(\bar C_r)}
       {RR_{a,k}(\bar C_r)^2}
\quad(\bar C_r>C_{\mathrm{ref}}).
$$

若风险表用分段线性插值， $RR'$ 取所在插值区间的斜率。按此规则，低于参考浓度时梯度为零。在参考浓度或插值节点处，应检查左右导数是否一致。将死亡斜率反传到每一步的地表示踪物时，要乘以时间权重 $w_n$、相应 PM₂.₅ 组分系数及单位换算因子。模式质量以 kg/box 表示时，换算为 µg/m³ 的因子为 $10^9/V_{r,n}$， $V$ 为该格点空气体积，单位 m³。得到的质量导数就是伴随强迫。死亡目标需要在求解器中接入相应的强迫计算。原型新增的 Fortran 逻辑同时更新标量 `COST_FUNC` 和 `STT_ADJ` 中的示踪物梯度。 [GEOS-Chem 死亡目标实例](https://doi.org/10.1038/s41612-024-00869-x)。

### v35l 怎样对排放参数求导

`READ_CONTROL_VARS_MENU` 读取初始场控制 `LICS` 和排放控制 `LADJ_EMS`。只做排放敏感性时，设置 `LSENS=T`、`LICS=F`、`LADJ_EMS=T`，并接通正向排放和所需大气过程。排放表的 `opt` 选定控制通道，`SF_DEFAULT` 设定初始排放乘数，1 表示保留清单量。`opt=F` 会将该通道输出的缩放梯度置零，正向排放量由清单和乘数决定。`REG_PARAM`、`ERROR`、`CORR_LX/LY` 用于反演的先验约束、误差和空间相关设置。 [控制参数读取](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/input_adj_mod.f#L1095) · [梯度筛选](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/inverse_mod.f#L4774)。

设 $s_{g,p,h}$ 为源格点 $g$、排放通道 $p$、时段组 $h$ 的线性缩放因子。对组内每个模式步 $n$，正向模型使用 $E_{g,p,n}=s_{g,p,h}E^0_{g,p,n}$， $E^0$ 为已映射到模式的原清单排放。于是：

$$
g_s(g,p,h)=\frac{\partial J}{\partial s_{g,p,h}}
=\sum_{n\in h} E^0_{g,p,n}\frac{\partial J}{\partial E_{g,p,n}}.
$$

以黑碳为例，正向的 `carbon_mod.f` 用 `ANTH_BLKC * EMS_SF` 计算人为源分量，`EMITHIGH` 再按垂直比例把排放加到各模式层。反向的 `EMITHIGH_ADJ` 用同一比例把各层敏感度汇总到 `BCSRC_ADJ`，随后乘 `ANTH_BLKC` 并累加到 `EMS_SF_ADJ`。`IDADJ_EBCPO_an` 和 `IDADJ_EBCPI_an` 分别对应人为疏水黑碳和亲水黑碳。核对的 BC 路径要求 `MMSCL=1`，整个运行窗口共用同一组缩放因子，基准排放仍可随时间变化。`MAKE_GDT_FILE` 将逐格点、时段组和通道的缩放梯度写入 `gctm.gdt.NN` 的 `IJ-GDE-$` 记录。缩放梯度已经包含排放量，从单位排放导数换算时乘一次即可。 [正向 BC 缩放](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/modified/carbon_mod.f#L3380) · [垂直注入的反向计算](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/carbon_adj_mod.f#L1462) · [缩放梯度累加](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/carbon_adj_mod.f#L1229) · [原生输出](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/inverse_mod.f#L1332)。

```fortran
! BCPO 在一个源格点和一个模式步的简化路径
bc_source = anthropogenic_bc * emission_scale + other_bc_sources
tracer_mass(:) = tracer_mass(:) + injection_fraction(:) * bc_source

! 伴随按反向顺序对相同操作求导
bc_source_adj = sum(injection_fraction(:) * tracer_mass_adj(:))
emission_scale_adj = emission_scale_adj + anthropogenic_bc * bc_source_adj
```

### 从源格点到部门或工厂

用部门或工厂 $A$ 自身的排放变化 $\Delta E_A$，逐物种、源格点、注入层和时段与单位排放梯度匹配。约定 $\Delta E_A>0$ 表示增排。边际目标变化和完全关闭该源的有限扰动响应分别为：

$$
\Delta J \simeq \sum_{g,l,p,n}
   \frac{\partial J}{\partial E_{g,l,p,n}}\Delta E_{A,g,l,p,n},
\qquad
D_A^{\mathrm{off}}=J(E^0)-J(E^0-E_A).
$$

如果目标工厂与汇总通道共享注入方式，且厂级排放在整个控制组内占固定比例，可以用通道的缩放梯度乘该厂排放份额和带符号的变化比例。若比例随时间、物种或注入层而变，就应保留这些维度并匹配对应导数，或在正向注入和伴随中增加独立厂级控制。一个源格点可以包含多家工厂，拆分需要厂级排放数据。 [点源敏感性与注入高度](https://pmc.ncbi.nlm.nih.gov/articles/PMC7494583/)。

Hu 等按部门和物种报告了增排 10% 的边际死亡响应。正文与补充图表说明了梯度乘排放的计算及汇总结果，公开脚本从已计算的图表输入开始。要确认该研究在何处拆分部门，还需要原始梯度和从清单生成汇总表的代码。整厂关停可采用[正向关源试验](emission_zero_out_ZH.md)计算有限扰动响应，尤其应考虑臭氧和二次颗粒物的非线性化学。 [Hu 等](https://doi.org/10.1038/s41612-024-00869-x) · [图表数据与脚本](https://figshare.com/articles/dataset/Data_and_code_availability/27935079)。

### 用同一控制量核对导数

若验证单个源格点，可令扰动方向 $d$ 只改变该格点的指定控制量。若验证整个部门，就让 $d$ 表示该情景的排放变化。两次独立正向计算保持目标、排放映射、重启和气象一致，分别在基准缩放 $s$ 上施加大小为 $\varepsilon$ 的正负扰动，检查：

$$
\frac{J(s+\varepsilon d)-J(s-\varepsilon d)}{2\varepsilon}
\simeq \nabla_s J(s)^{T}d.
$$

至少核对两个小扰动步长。报告绝对差异，并在差分信号可分辨时报告相对差异。健康目标原型已验证 GEMM 风险斜率通过三小时 v35l 化学分量反传到一次初始 BC 脉冲。工业排放清单只提供脉冲的空间权重，独立健康计算已用扰动浓度核对该梯度。上面的持续排放路径经过源码核对，科学应用前还需在相应模式过程、排放映射和暴露时段下做配对扰动验证。

### 多厂 GEMM 试验中的气溶胶反馈伴随

正向的 `AEROSOL_CONC` 将示踪物质量 $\mathbf m$ 转成五个在线浓度 $\mathbf a$，包括硫酸盐、硝酸盐和铵盐合并项，以及 BC、OC 各自的亲水项和疏水项。无机盐质量除以格点空气体积，原生光学模块将 OC 示踪物质量乘 2.1 后再除以体积。这个光学系数与示范暴露代理中使用的 1.8 具有不同用途。

令 $\boldsymbol\tau(\mathbf a)$ 为 `RDAER` 计算的光学厚度， $(\mathbf A(\mathbf a),\mathbf r_e(\mathbf a))$ 为它计算的粒子表面积及有效半径。固定该时步的气象与其他输入，气溶胶状态通过两条路径影响化学反应速率。

```math
\begin{aligned}
\mathbf a&\longrightarrow\boldsymbol\tau
  \xrightarrow{\text{FAST\_J}}\mathbf j_{\mathrm{ph}}
  \longrightarrow\mathbf k_{\mathrm{ph}},\\
\mathbf a&\longrightarrow(\mathbf A,\mathbf r_e)
  \xrightarrow{\text{CALCRATE}}\mathbf k_{\mathrm{het}}.
\end{aligned}
```

在固定相对湿度下，各类气溶胶在相应光学档内对光学厚度的贡献与其浓度成正比。湿表面积采用 $A_w=3a_w g^3/(\rho r_w)$，其中 $g$ 为吸湿后的半径增长因子， $\rho$ 为密度。BC 和 OC 同时有亲水、疏水项时，补丁遵循原生顺序，使用 $A=A_w+A_d$ 和 $r_e=(r_w A+r_d A_d)/(A+A_d)$。光学路径可改变同一大气柱多个高度的光解速率。表面积和半径改变格点内的非均相摄取速率，例如 N₂O₅ 水解。 [气溶胶正向代码](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/aerosol_mod.f#L910) · [伴随方法](https://doi.org/10.5194/acp-7-2413-2007)。

令 $\bar{\mathbf k}=\partial J/\partial\mathbf k$ 为 KPP 回传的速率灵敏度， $J$ 是 GEMM 死亡目标。新增质量状态灵敏度为

$$
\Delta\bar{\mathbf m}
=(D_{\mathbf m}\mathbf a)^\mathsf{T}
\big[(D_{\mathbf a}\mathbf k_{\mathrm{ph}})^\mathsf{T}
     +(D_{\mathbf a}\mathbf k_{\mathrm{het}})^\mathsf{T}\big]\bar{\mathbf k}.
$$

可选的[反馈补丁](../../skills/model/03_atmospheric_transport/geos-chem/templates/adjoint_v35l_factory_gemm/aerosol-feedback.patch)开启 KPP 内部的速率灵敏度，并保留原生速率控制设置。`FEEDBACK_SETUP` 分配反馈存储，`RDAER` 记录转换系数，`PHYSPROC` 保留计算基准速率时的气相浓度和原生分块顺序。`FEEDBACK_VJP` 用原 `FAST_J` 和 `CALCRATE` 重算。对第 $q$ 个气溶胶输入分量，计算 $\bar{\mathbf k}^{\mathsf T}[\mathbf k(\mathbf a+h_q\mathbf e_q)-\mathbf k(\mathbf a-h_q\mathbf e_q)]/(2h_q)$。光学路径每次在同一大气柱只扰动一个源层，同时累加各受影响目标层。重算前先核对基准反应速率。`PARTITION_ADJ` 完成后，`FEEDBACK_ACCUMULATE` 再把结果转换回 kg/格的状态空间并加入 `STT_ADJ`。这套实现用局部中心差分求反馈算子的导数，用离散伴随跨化学时步回传灵敏度。

每家工厂 $f$ 的每种污染物 $p$ 使用一个系数 $s_{fp}$，同时缩放属于该厂和物种的各条基准排放 $E_\nu$。`FACTORY_EMIT` 按格点、层、时刻和示踪物注入质量，反向在同一位置、时刻和单位下累加。

$$
\frac{\partial J}{\partial s_{fp}}=\sum_{\nu\in(f,p)} E_\nu
                    \bar m_\nu^{\mathrm{prechem}}.
$$

梯度单位为人／单位排放缩放因子。增加 10% 排放的线性估计是梯度乘 0.1，基准排放 $E_\nu$ 已在梯度中计算一次。示范直接注入合成示踪物质量，其中 NOₓ 按 NO₂ 当量进入原生 NOₓ 家族。常规清单排放保持关闭。

按单厂单物种或联合方向，从同一重启分别前向运行 $s+\varepsilon d$ 与 $s-\varepsilon d$，两条正向路径始终启用。用相同 GEMM 表和受体权重在 R 中根据浓度独立复算死亡目标，再用上式的中心差分比较伴随梯度或对应梯度之和。示范对 A 厂四个物种分别施加 ±10%，对 A、B、C 各厂施加四物种联合 ±10%，另做 A 厂联合 ±3%。逐项容差为绝对误差不超过 0.02 人／单位缩放，或相对中心差分的误差不超过 5%。局部反馈求导步长与排放扰动幅度分别检验。

三小时合成试验的一次反向积分输出 12 个梯度。加入两条路径后，8 组中心差分全部通过，原伴随通过 4 组。最大相对偏差为 0.50%，A 厂 BC 梯度为 54.3913，对应中心差分为 54.3828。内部差分步长从 0.001 减半至 0.0005 时，12 个梯度的最大绝对变化为 $6.69\times10^{-9}$ 人／单位缩放。该结果适用于这一化学分量中选定的 RDAER 路径。此反馈导数固定沙尘、海盐、气象以及不经过 RDAER 的直接反应速率依赖。示范暴露是合成的末时步地表代理，完整输送、实际死亡负担或工厂关停效果需单独检验。 [编译、配置及复跑](../../skills/model/03_atmospheric_transport/geos-chem/references/factory_gemm_ZH.md)。

### 初始 NOₓ 基准试验

v35l 示范控制量是无量纲地表初始 NOx 缩放 s(i,j,level=1)，基线为 1；NOx/Ox 保留原生化学家族定义。响应为结束时地表 Ox 质量 kg/box，全域目标可对所选地表质量求和。原生 `FD_GLOB` 同时扰动地表层所有水平格点的选定初态缩放，设计用于无输送分量；不能把这种格点比较直接迁移到耦合输送模型，或称为一般完整雅可比验证。

对预定 h=0.1、0.03、0.01 分别保存基线/正/负扰动正向状态与基线伴随。独立检查器在共同地表格点计算中心差分 [x(T;s+h)−x(T;s−h)]/(2h)，与对应基线伴随比较，报告 ||g_adj−g_FD||₂/||g_FD||₂、非零有限范数及局地异常。预设条件为相邻两档 h 的误差≤5%，属于数值条件，不是科学验收。应解释不同 h 下的截断和消减误差，不能看到结果后改阈值。

## 已示范边界与剩余不确定性

| 路线 | 证据与边界 |
|---|---|
| Classic 14.8.0 | 2019-01-01 00—01 UTC 退出零；浓度和重启各 21 个字段通过时间/网格/层次/物种/单位/平均方式/有限值检查，说明限定输送操作链成功。 |
| 公开 v35l | 2026-10-26 03—06 UTC，GEOS-FP、43 示踪物；最后九次原生调用完成。相对 L2 误差 1.4639%、2.6269%、6.2708%，两档较大步长达标，最小步长失败。3,312 地表格点的局地异常为 829/830/895 个（\|FD\|>1 且相对误差>5%）。 |

v35l 化学分量排除常规清单排放、输送、对流、PBL 混合、干湿沉降、acetone 海洋交换及沙尘沉降。原初始 NOₓ 路线保留原生气溶胶反馈提示。可选多厂 GEMM 路线开启合成示踪物注入和上述两条 RDAER 反馈。初态是 2005 年旧数据，仅修改时间元数据为明确的人工工作点，43 个物种名称没有 BPCH 内嵌独立确认。紫外反照率为旧气候态，原生 TOMS 对后续年份使用 2010。现代气象不能使这些输入成为真实 2026 大气场；用于实际排放敏感性、反演、污染重建或政策推断之前，需另行解决这些约束。

## 可复现记录与验收

保持两套成功配置、固定输入引用、源码改动、程序、输出及独立检查可访问，未使用版本与失败证据集中到可恢复历史索引。保留解释最终科学边界所需的失败依据，入门主线只展示当前成功路径。

[skill](../../skills/model/03_atmospheric_transport/geos-chem/SKILL_ZH.md)提供编译、完整模板、输入布局、参数含义、修改方法与输出检查。直接脚本尚无注册的 run-tool/MCP 模拟或调度适配器。退出零、完成标记、编译成功或数值条件通过，均不能替代物理评价和人工科学验收。

正向模型中的有限排放扰动可参阅[关源试验方法](emission_zero_out_ZH.md)。
