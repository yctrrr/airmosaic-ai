# GEOS-Chem simulation

**English** | [中文](geos_chem_ZH.md)

## Scientific role

GEOS-Chem represents atmospheric composition as the result of emissions, chemical production/loss, transport/mixing and deposition, conditional on meteorology and initial/boundary conditions. A concentration scenario asks how the modeled trajectory changes under an intervention. An adjoint asks how a defined scalar response changes locally with many controls. Neither operation identifies a causal policy effect without a suitable research design. [Model foundation](https://doi.org/10.1029/2001JD000807).

## Choose a GEOS-Chem route

| Model | Research use | AirMosaic method and skill |
|---|---|---|
| GEOS-Chem Classic | Forward simulation on a latitude–longitude grid. The project demonstrates transport tracers with [Classic 14.8.0](https://github.com/geoschem/GCClassic/releases/tag/14.8.0) and MERRA-2. | [Forward fields and units](#forward-fields-and-units) · [Classic build and run guide](../../skills/model/03_atmospheric_transport/geos-chem/references/usage.md) |
| GEOS-Chem High Performance (GCHP) | MPI-parallel global forward simulation on a uniform or stretched cubed-sphere grid. AirMosaic provides a reference configuration and a MEIC regional inventory replacement tutorial. | [GCHP method](gchp.md) · [GCHP skill](../../skills/model/03_atmospheric_transport/gchp/SKILL.md) |
| GEOS-Chem Adjoint | Local sensitivity of a specified response to initial conditions or emissions. The project demonstrates the chemistry component of the [public v35l fork](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35) with its own paired forward model. | [Adjoint controls and response](#adjoint-controls-and-response) · [Adjoint build and run guide](../../skills/model/03_atmospheric_transport/geos-chem/references/adjoint.md) |

The [GEOS-Chem skill](../../skills/model/03_atmospheric_transport/geos-chem/SKILL.md) collects the Classic and Adjoint guides, configuration templates and output checks. See the evidence below for the scope of the demonstrated runs.

## Design the comparison

State species/families, receptor cells, levels, period, units, averaging and the control before execution. Separate an emission intervention from initial-state sensitivity and meteorological variation. Hold other inputs fixed, or use an explicit factorial design when studying interactions. Match meteorology, inventories, restart and auxiliary data by product, grid, vertical definition and actual time coverage. A 4×5 grid cell represents an atmospheric volume rather than a roadside monitor; increasing output frequency cannot repair inadequate spatial support.

Initialization and spin-up depend on species lifetimes and the target statistic. A one-hour transport demonstration does not establish a chemically equilibrated atmosphere. Scientific applications require sensitivity to initialization, adequate meteorological/emission coverage and independent observational evaluation. Concentration, inventory, meteorological and numerical uncertainties should remain distinguishable.

## Forward fields and units

Preserve native concentration fields and end restart with scenario, source/binary identity, configuration and input provenance. `SpeciesConcVV_*` is dry-air volume mixing ratio; an end restart is instantaneous, while a diagnostic may be an interval average. Conversion to ambient mass concentration needs molecular mass, air density, temperature/pressure and dry/moist conventions. PM2.5 additionally needs a justified composition, size fraction and aerosol-water convention. This TransportTracers case does not establish PM2.5 chemistry.

Check the actual time interval and averaging convention, coordinates, hybrid pressure levels, species, dimensions, units and finite values. Match observations by local/UTC time semantics, vertical definition and common valid support. Separate instrumental and representation errors from model bias, and keep evaluation independent of calibration. Pass [impact assessment](../04_integrated_impacts/health_impacts.md) the original concentration scenario, derived exposure definition and uncertainty; calibration transfer to intervention scenarios requires its own justification.

## Adjoint controls and response

### Receptor objective and reverse-time propagation

Let $x_n$ contain the atmospheric tracer state at step $n$ and $E_n$ be the emissions injected during that step. Choose a scalar objective $J$, such as mean surface PM₂.₅ in a city or premature deaths in a province. Let $q_n$ be the direct derivative of that objective with respect to $x_n$, through its concentration, exposure and weighting formulas. For an objective with no explicit dependence on the emissions, the reverse chain rule is:

$$
x_{n+1}=F_n(x_n,E_n),\qquad
\lambda_N=q_N,\qquad
\lambda_n=q_n+
\left(\frac{\partial F_n}{\partial x_n}\right)^{T}\lambda_{n+1},\qquad
g_{E_n}=\left(\frac{\partial F_n}{\partial E_n}\right)^{T}\lambda_{n+1}.
$$

The forward run supplies the reference trajectory. During the reverse run, the model reloads checkpointed quantities and applies the adjoint of each enabled process in reverse order. In v35l, `CALC_ADJ_FORCE_FOR_SENS` adds the objective derivative to `STT_ADJ`. Subsequent reverse routines propagate it through chemistry, transport and other enabled processes. A single scalar objective yields a gradient field over many emission controls. A receptor mask specifies where the objective is evaluated. The emission control and its perturbation specify where emissions change. [Adjoint formulation](https://doi.org/10.5194/acp-7-2413-2007) · [v35l driver](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/inverse_driver.f#L1099) · [forcing and reverse processes](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/geos_chem_adj_mod.f#L802).

### Premature deaths as the objective

For the fixed-rate attributable burden, let $r$ index receptor cells, $a$ age–sex strata and $k$ causes. Use population counts $P$, matched baseline death rates $m$ per 100,000 per year, reference concentration $C_{\mathrm{ref}}$, and mean exposure $\bar C_r=\sum_n w_n C_{r,n}$ with normalized time weights. Select compatible endpoints and apply the reference rule of the health model. [Health impact method](../04_integrated_impacts/health_impacts.md).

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

With a piecewise-linear relative-risk lookup, use the slope of the active interval. Below the reference the derivative is zero under this floor rule. At the reference or an interpolation knot, check for distinct one-sided derivatives. Apply the chain rule for the exposure definition: each surface step receives its time weight $w_n$, together with the relevant PM₂.₅ component coefficient and mass-to-concentration conversion. For a component in kg per box, the latter is $10^9/V_{r,n}$, with box air volume $V$ in m³. The resulting derivative with respect to tracer mass is the adjoint forcing. A mortality objective needs its own forcing calculation in the solver. In the prototype, the added Fortran routine updates both the scalar `COST_FUNC` and the tracer gradient in `STT_ADJ`. [Published mortality objective in GEOS-Chem](https://doi.org/10.1038/s41612-024-00869-x).

### How v35l differentiates an emission control

`READ_CONTROL_VARS_MENU` reads `LICS` for initial-state controls and `LADJ_EMS` for emission controls. For emission-only sensitivity select `LSENS=T`, `LICS=F` and `LADJ_EMS=T`, and enable the relevant forward emissions and processes. In the emission table, `opt` selects active controls and `SF_DEFAULT` sets their initial multiplier. A multiplier of 1 preserves the reference input. `opt=F` zeroes the reported scale-factor gradient for that control and leaves the amount in the forward run governed by the inventory and its multipliers. `REG_PARAM`, `ERROR` and `CORR_LX/LY` describe prior and regularization settings for inversion. [Control parser](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/input_adj_mod.f#L1095) · [gradient filtering](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/inverse_mod.f#L4774).

For one linear scale $s_{g,p,h}$ at source grid cell $g$, emission channel $p$ and time group $h$, the forward mapping is $E_{g,p,n}=s_{g,p,h}E^0_{g,p,n}$ for $n\in h$, where $E^0$ is the unscaled inventory mapped to the model. Consequently:

$$
g_s(g,p,h)=\frac{\partial J}{\partial s_{g,p,h}}
=\sum_{n\in h} E^0_{g,p,n}\frac{\partial J}{\partial E_{g,p,n}}.
$$

In the BC path, `carbon_mod.f` uses `ANTH_BLKC * EMS_SF` for the anthropogenic contribution and `EMITHIGH` applies the vertical injection fractions. `EMITHIGH_ADJ` gathers the layer sensitivities into `BCSRC_ADJ`. The adjoint then multiplies by `ANTH_BLKC` and accumulates into `EMS_SF_ADJ`. The two anthropogenic channels are `IDADJ_EBCPO_an` for hydrophobic BC and `IDADJ_EBCPI_an` for hydrophilic BC. The checked BC path requires `MMSCL=1`, so the scale factor is shared across the run window even if the base emissions change with time. `MAKE_GDT_FILE` writes the scale gradients in `gctm.gdt.NN` under `IJ-GDE-$`, with horizontal cells, time groups and channel records. The scale gradient already includes the corresponding emissions. Use the inventory values once when forming it from a unit-emission derivative. [Forward BC scaling](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/modified/carbon_mod.f#L3380) · [BC injection adjoint](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/carbon_adj_mod.f#L1462) · [scale gradient accumulation](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/carbon_adj_mod.f#L1229) · [output writer](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/adjoint/inverse_mod.f#L1332).

```fortran
! Simplified BCPO path for a single source grid cell and time step
bc_source = anthropogenic_bc * emission_scale + other_bc_sources
tracer_mass(:) = tracer_mass(:) + injection_fraction(:) * bc_source

! Reverse the same operations in the adjoint
bc_source_adj = sum(injection_fraction(:) * tracer_mass_adj(:))
emission_scale_adj = emission_scale_adj + anthropogenic_bc * bc_source_adj
```

### From a source grid cell to a sector or facility

For sector or facility $A$, supply its own emission perturbation $\Delta E_A$ with the same species, source cells, injection layers and time intervals as the gradient. Positive $\Delta E_A$ increases emissions. The first-order change in $J$ and the finite zero-out response are:

$$
\Delta J \simeq \sum_{g,l,p,n}
   \frac{\partial J}{\partial E_{g,l,p,n}}\Delta E_{A,g,l,p,n},
\qquad
D_A^{\mathrm{off}}=J(E^0)-J(E^0-E_A).
$$

If facility emissions are a fixed fraction of an aggregate channel throughout a control group and share its injection profile, multiply the aggregate scale gradient by that fraction and the signed fractional change at the facility. Otherwise preserve the facility's time, species and vertical allocation and pair it with the corresponding derivatives, or add a facility control to both the forward injection and its adjoint. The same grid cell may contain multiple plants. An aggregate inventory alone cannot identify their individual emissions. [Point-source sensitivity and injection height](https://pmc.ncbi.nlm.nih.gov/articles/PMC7494583/).

Hu et al. report marginal mortality for 10% emission increases by sector and species. Their article and supplementary figures specify the gradient-times-emission calculation and its aggregated results. The shared scripts read precomputed figure tables. The raw gradients and the code that generates these tables from emissions would be needed to establish where the sector partition entered their implementation. Use a [forward zero-out experiment](emission_zero_out.md) for the finite closure effect, particularly when secondary aerosol formation or ozone chemistry responds nonlinearly. [Hu et al.](https://doi.org/10.1038/s41612-024-00869-x) · [Figure data and scripts](https://figshare.com/articles/dataset/Data_and_code_availability/27935079).

### Check the gradient against the same control

For a single source cell choose a direction $d$ with only that control active. For a sector-wide change choose a direction that represents the intervention. Keep the same objective, emissions mapping, restart and meteorology in two independent forward runs, with baseline $s$ and signed perturbations of magnitude $\varepsilon$. Check:

$$
\frac{J(s+\varepsilon d)-J(s-\varepsilon d)}{2\varepsilon}
\simeq \nabla_s J(s)^{T}d.
$$

Test more than one small perturbation and report both absolute discrepancies and relative discrepancies where the reference derivative is resolvable. The health-objective prototype propagated a GEMM risk derivative through the three-hour v35l chemistry component for one initial BC pulse patterned on industrial emissions. Independent mortality calculations from perturbed concentrations agreed with the adjoint for that pulse. The continuous inventory-emission pathway above was checked in source code. It still requires paired perturbation tests with the corresponding model processes, emissions mapping and exposure window before scientific use.

### Aerosol feedback in the factory GEMM experiment

In the forward model, `AEROSOL_CONC` maps tracer mass $\mathbf m$ to a vector $\mathbf a$ of five online concentrations: combined sulfate–nitrate–ammonium, hydrophilic BC and OC, and hydrophobic BC and OC. The combined inorganic mass is divided by air volume, and the native optics code multiplies the OC tracer mass by 2.1 before dividing by air volume. This optics factor is distinct from the coefficient 1.8 in the example's PM₂.₅ exposure proxy.

Write $\mathbf z_{\mathrm{ph}}=\boldsymbol\tau(\mathbf a)$ for the aerosol optical depth from `RDAER`, and $\mathbf z_{\mathrm{het}}=(\mathbf A(\mathbf a),\mathbf r_e(\mathbf a))$ for the surface area and effective radius it diagnoses. With meteorology and other explicit inputs fixed at the checkpoint, the chemistry rates have two dependencies:

```math
\begin{aligned}
\mathbf a&\longrightarrow\boldsymbol\tau
  \xrightarrow{\text{FAST\_J}}\mathbf j_{\mathrm{ph}}
  \longrightarrow\mathbf k_{\mathrm{ph}},\\
\mathbf a&\longrightarrow(\mathbf A,\mathbf r_e)
  \xrightarrow{\text{CALCRATE}}\mathbf k_{\mathrm{het}}.
\end{aligned}
```

At fixed relative humidity, each aerosol contribution to optical depth is linear in mass concentration within its optical bin. The wet surface area has the form $A_w=3a_w g^3/(\rho r_w)$, with hygroscopic radius growth $g$ and density $\rho$. For BC and OC, the patch follows the native sequence for combining wet and dry terms, including $A=A_w+A_d$ and $r_e=(r_w A+r_d A_d)/(A+A_d)$. These properties affect photolysis across layers of the same column and heterogeneous uptake within the grid box, including N₂O₅ hydrolysis. [Forward aerosol code](https://github.com/stevezhang1990/GEOS-Chem-adjoint-v35/blob/master/code/aerosol_mod.f#L910) · [Adjoint basis](https://doi.org/10.5194/acp-7-2413-2007).

Given the KPP rate adjoint $\bar{\mathbf k}=\partial J/\partial\mathbf k$, where $J$ is the GEMM mortality objective, the extra input-mass adjoint is

$$
\Delta\bar{\mathbf m}
=(D_{\mathbf m}\mathbf a)^\mathsf{T}
\big[(D_{\mathbf a}\mathbf k_{\mathrm{ph}})^\mathsf{T}
     +(D_{\mathbf a}\mathbf k_{\mathrm{het}})^\mathsf{T}\big]\bar{\mathbf k}.
$$

The optional [feedback patch](../../skills/model/03_atmospheric_transport/geos-chem/templates/adjoint_v35l_factory_gemm/aerosol-feedback.patch) enables internal rate adjoints in KPP while retaining the native rate-control settings. `FEEDBACK_SETUP` allocates feedback storage, `RDAER` records the conversion coefficients, and `PHYSPROC` preserves the original rate-calculation concentrations and block order. `FEEDBACK_VJP` replays the original `FAST_J` and `CALCRATE` operators. For aerosol input component $a_q$, it forms $\bar{\mathbf k}^{\mathsf T}[\mathbf k(\mathbf a+h_q\mathbf e_q)-\mathbf k(\mathbf a-h_q\mathbf e_q)]/(2h_q)$ at that chemistry step. For the optical path it perturbs one source layer per independent column and contracts over all affected target layers. `FEEDBACK_ACCUMULATE` maps the resulting correction back to `STT_ADJ` in kg-per-box coordinates after `PARTITION_ADJ`. The rate calculation uses the original block at the unperturbed point as a consistency check. This hybrid implementation uses centered differences inside the feedback operator and the discrete adjoint across model time steps.

For each plant $f$ and pollutant $p$, a single factor $s_{fp}$ multiplies the baseline mass $E_\nu$ at every injection record $\nu$ for that plant and pollutant. `FACTORY_EMIT` adds this scaled mass to the designated grid cell, layer, time and tracer. The matching reverse operation evaluates

$$
\frac{\partial J}{\partial s_{fp}}=\sum_{\nu\in(f,p)} E_\nu
                   \bar m_\nu^{\mathrm{prechem}}.
$$

The reported unit is deaths per unit scale, so a 10% increase gives the linear estimate $0.1\thinspace\partial J/\partial s_{fp}$. The factory result already includes $E_\nu$. The example injects synthetic tracer mass directly, including NOₓ in the native NOₓ family expressed as NO₂-equivalent mass. Conventional inventory emissions remain disabled.

Validate each single-plant and joint-species direction with fresh positive and negative forward cases that retain both feedback mechanisms. Use identical meteorology, restart, GEMM lookup and receiver weights. Recalculate the objective independently from concentrations in R, then compare its centered difference above with the matching factory gradient or sum of gradients. The demonstration uses ±10% for four A-plant single-species controls and A/B/C joint controls, with an additional ±3% A-plant joint check. It accepts absolute error ≤0.02 deaths per unit scale or relative error ≤5% of the centered difference. Check the internal feedback step separately from the end-to-end emission perturbation.

In the three-hour synthetic experiment, one reverse integration produced 12 gradients. All eight centered-difference comparisons passed with both paths enabled, compared with four for the legacy adjoint. The largest relative difference was 0.50%. The A-plant BC derivative was 54.3913 versus the reference 54.3828. Halving the internal step from 0.001 to 0.0005 changed any of the 12 gradients by at most $6.69\times10^{-9}$ deaths per unit scale. This validates the selected RDAER pathways for this chemistry component. Dust, sea salt, meteorology and direct rate dependencies outside RDAER are held fixed in this feedback derivative. The synthetic terminal exposure proxy and artificial initial state do not support a population estimate, a complete-transport adjoint, or a general plant shutdown inference. [Operations and reproduction](../../skills/model/03_atmospheric_transport/geos-chem/references/factory_gemm.md).

### Initial NOₓ benchmark

The demonstrated v35l control is dimensionless initial NOx scale s(i,j,level=1), baseline 1. NOx and Ox retain the native chemical-family definitions. The response is terminal surface Ox mass in kg/box; a global objective sums the selected surface masses. The native `FD_GLOB` test simultaneously perturbs the selected initial scale at every horizontal cell of the surface layer. It is designed for the no-transport component: its cellwise comparison must not be transferred to a coupled transport model or interpreted as a general full Jacobian test.

For each predeclared h=0.1,0.03,0.01, retain baseline/plus/minus forward states and the baseline adjoint. The independent checker computes the centered difference [x(T;s+h)−x(T;s−h)]/(2h) at the common surface cells and compares it with the matching baseline adjoint. It reports ||g_adj−g_FD||₂/||g_FD||₂, finite nonzero norms and local exceptions. The criterion is ≤5% at two neighboring h values; it is a numerical criterion, not scientific acceptance. Interpret cancellation and truncation across h without changing thresholds after inspecting results.

## Demonstrated boundary and remaining uncertainty

| Route | Evidence and limit |
|---|---|
| Classic 14.8.0 | 2019-01-01 00–01 UTC completed with exit zero; 21 concentration and 21 restart fields passed time/grid/levels/species/units/averaging/finite-content checks. Demonstrates the bounded transport operation chain. |
| Public v35l | 2026-10-26 03–06 UTC, GEOS-FP, 43 tracers; nine final native calls completed. Relative L2 errors 1.4639%, 2.6269%, 6.2708%; two larger steps met the criterion, the smallest failed. Local exception counts 829/830/895 of 3,312 surface cells (\|FD\|>1 and relative error>5%). |

The v35l chemistry component excludes conventional inventory emissions, transport, convection, PBL mixing, dry/wet deposition, acetone ocean exchange and dust settling. The standard initial-NOₓ profile retains the native warning about missing aerosol feedback. The optional factory GEMM profile adds synthetic tracer injection and the two RDAER feedback paths described above. Its initial field is a legacy 2005 payload with time metadata adapted to an explicitly artificial operating point; its 43 species names are not embedded independently in BPCH. UV is a legacy climatology and native TOMS is fixed to 2010 for later years. Modern meteorology does not turn these inputs into a realistic 2026 atmosphere. These constraints require separate resolution before real emission sensitivity, inversion, pollution reconstruction or policy inference.

## Reproducibility and acceptance

Keep the two successful configurations, their immutable input references, source changes, binaries, outputs and independent checks accessible. Consolidate unused versions and failure evidence into a recoverable history index. Preserve failures needed to explain the final scientific boundary without making them the beginner's main path.

The [skill](../../skills/model/03_atmospheric_transport/geos-chem/SKILL.md) contains compilation, complete templates, input layout, parameter meanings, changes and output checks. Direct helpers have no registered run-tool/MCP simulation or scheduler adapter. A zero exit, marker, source build or passing numerical criterion cannot replace physical evaluation and human scientific acceptance.

For a finite emission perturbation in a forward model, see the [emission zero-out method](emission_zero_out.md).
