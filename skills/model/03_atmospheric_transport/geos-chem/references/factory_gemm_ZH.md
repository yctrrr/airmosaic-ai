# v35l 多厂 GEMM 气溶胶反馈伴随

[English](factory_gemm.md) | **中文**

这条可选路线将 v35l 化学分量与三家虚构工厂、每厂四种排放控制和 GEMM 死亡目标组合。已验证 **2026-10-26 03:00–06:00 UTC**、GEOS-FP、全球 4°×5°、47 层、43 示踪物。示范使用人工重启和末时步地表 PM₂.₅ 暴露代理。原版初始 NOₓ 算例继续参见[伴随入门手册](adjoint_ZH.md)。

## 1. 准备和编译

按[原版手册第 1–3 节](adjoint_ZH.md)准备公开 v35l 源码、物理输入和 Intel Fortran / NetCDF 环境。设 `AIRMOSAIC_REPO` 为本仓库，`GC_ROOT` 为 Git 外已有试验根，`GC_SOURCE` 为根目录下的上游源码，`GC_SETTINGS` 为原指南的伴随配置 JSON。健康计算还需 `Rscript`、`data.table`、`readxl`，以及 `RR_LOOKUP_DIR` 中已获授权的外部 `GEMM_lookup.xlsx`。

```bash
export GC_SKILL="$AIRMOSAIC_REPO/skills/model/03_atmospheric_transport/geos-chem"
export GC_BUILD="$GC_ROOT/results/v35l_factory_build"
export GC_PREPARED="$GC_ROOT/results/v35l_factory_prepared"
export GC_WORK="$GC_ROOT/results/v35l_factory_gemm"

python "$GC_SKILL/scripts/prepare_v35l.py" --root "$GC_ROOT" --source "$GC_SOURCE" \
  --output "$GC_BUILD" --version v35l --profile factory-gemm --execute
(
  cd "$GC_BUILD" || exit
  make -f Makefile -f airmosaic_module_dependencies.mk -j1 gckpp_adj_Global.o geos \
    HDF=no SAT_NETCDF=no LIDORT=no USE_MKL=no \
    "GC_BIN=$(dirname "$(command -v nf-config)")" \
    "GC_INCLUDE=$(nf-config --includedir)" "GC_LIB=$(nf-config --prefix)/lib" \
    'FFLAGS=-mcmodel=large -cpp -w -O2 -auto -noalign -convert big_endian -fp-model precise -qopenmp -Dmultitask -DAIRMOSAIC_CHEM_COMPONENT'
) > "$GC_BUILD/build.log" 2>&1
test -s "$GC_BUILD/geos"
```

每次构建、配置和试验使用单独的新路径。`--profile factory-gemm` 依次应用既有化学分量补丁、厂级排放与 GEMM 钩子、气溶胶反馈补丁。构建记录保留实际源码标识和应用的补丁。该构建与原 v35l 可执行文件分开存放。

## 2. 配置并运行

起止时刻使用 `2026-10-26T03:00:00Z` / `2026-10-26T06:00:00Z` 和已验证的 v35l 物理输入。`fd_steps` 保留原设置的三档并包含 0.1，便于脚本读取 `step_0p1` 的原生输入。多厂脚本在新情景中关闭 `FD_GLOB`、设定 05:00 UTC 的目标施加强迫时刻并单独写入 `ITER`。基准先正向再反向。另 16 个情景各自仅跑正向，都保留原生气溶胶反馈。

```bash
python "$GC_SKILL/scripts/configure_run.py" --mode adjoint --root "$GC_ROOT" \
  --source "$GC_SOURCE" --settings "$GC_SETTINGS" --run "$GC_PREPARED" --execute
python "$GC_SKILL/scripts/run_factory_gemm.py" prepare --root "$GC_ROOT" \
  --work "$GC_WORK" --lookup-dir "$RR_LOOKUP_DIR" --execute

ulimit -s unlimited
export OMP_STACKSIZE=256M
python "$GC_SKILL/scripts/run_factory_gemm.py" run --root "$GC_ROOT" \
  --work "$GC_WORK" --prepared "$GC_PREPARED" --binary "$GC_BUILD/geos" \
  --feedback both --feedback-step 0.001
python "$GC_SKILL/scripts/run_factory_gemm.py" run --root "$GC_ROOT" \
  --work "$GC_WORK" --prepared "$GC_PREPARED" --binary "$GC_BUILD/geos" \
  --feedback both --feedback-step 0.001 --execute
```

默认四个模型线程，每个情景最多 480 秒。给基准和 16 个串行扰动预留时间和重启、检查点空间。改变模式、单独做扰动检查或重试时使用新的工作目录。

| 设置 | 含义 |
| --- | --- |
| `inputs/factory_emissions.csv` | 合成排放时序，单位为 kg 示踪物／次注入。每行保留 UTC 时刻、工厂、物种、示踪物和原生 1 起点 `i,j,l`。NOₓ 以 NO₂ 当量计。同厂同物种共用一个缩放因子。 |
| `inputs/cells.csv` | 四个合成受体及原生格点索引、外加 PM₂.₅ 背景浓度（µg/m³）。 |
| `inputs/population.csv`、`inputs/mortality.csv` | 按受体、年龄、性别区分的合成人口人数和每十万人的基线死亡率。 |
| `inputs/objective.dat` | R 生成的原生目标输入，含 GEMM-total（NCD+LRI）均值风险节点、2.4 µg/m³ 参照及各组基线死亡数。 |
| `--feedback` | `both` 同时回传两条路径，`photolysis` 只回传光解，`heterogeneous` 只回传非均相路径，`off` 使用原反向路径。四种模式的正向配置一致。 |
| `--feedback-step` | 局部反馈速率求导的相对步长，默认 0.001。可在新目录用 0.0005 检查稳定性。 |
| `--case` | 可重复指定情景。在新目录加 `--case baseline` 可单测某路径或步长。端到端验收需 17 个情景齐全。 |

示范保留原生硫酸盐和碳质化学。常规清单、输送、对流、边界层混合和干湿沉降沿用化学分量设置。反馈导数固定沙尘、海盐、气象和 RDAER 之外的直接反应速率依赖。末个化学步的地表 PM₂.₅ 代理为固定背景加 SO₄、NO₃、NH₄、BC 和 1.8×OC，质量先按空气体积转换为浓度。改变日期、网格、暴露窗口或控制量需要新的成对设计。

## 3. 验证梯度

```bash
python "$GC_SKILL/scripts/check_factory_gemm.py" verify --root "$GC_ROOT" \
  --work "$GC_WORK" --lookup-dir "$RR_LOOKUP_DIR"
```

验收脚本检查基准正反向、54 条注入配对及其独立累加的 12 项梯度。R 根据正向浓度独立计算 GEMM 死亡目标。每个方向用 `(J_plus - J_minus)/(2*h)` 比较对应的伴随梯度或梯度和。示范容差为绝对偏差不超过 0.02 人／单位缩放，或相对中心差分的偏差不超过 5%。

| 输出 | 核对内容 |
| --- | --- |
| `native/<case>/run.json`、`diagnostics.log`、`feedback.log` | 情景完成状态、原生目标和注入记录，以及开启反馈时基准的三个化学步检查。 |
| `evaluation/factory_gradients.csv`、`injection_gradients.csv` | 12 项缩放梯度，以及每条注入的基准质量乘伴随灵敏度。 |
| `evaluation/r_mortality.csv`、`finite_difference_comparison.csv`、`verification.json` | R 独立复算、八组梯度比较和数值验收状态。 |

此前三小时沙箱中，两条反馈同时启用时 8/8 通过，原伴随 4/8 通过。更新后的最大相对偏差为 0.50%。两条路径的正反向公式见[科学方法](../../../../../methods/03_atmospheric_transport/geos_chem_ZH.md#多厂-gemm-试验中的气溶胶反馈伴随)，数据和工具交接见[工作流](../../../../../workflows/v35l_factory_gemm/README_ZH.md)。该数值验收适用于此合成化学算例。
