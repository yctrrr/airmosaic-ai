# GCHP 原生配置与运行指南

[English](setup.md) | **中文**

## 1. 准备运行目录和编译环境

入门示例使用 **GCHP 14.8.0、标准 fullchem、MERRA-2、全球均匀 C24、2019-07-01 UTC 一天**。首次运行可按单节点 6 个 MPI 进程准备，依据站点资源与输入规模核对内存和磁盘。切换版本时按所选发行版的系统要求搭建环境，用同一套编译器、MPI、NetCDF-C/Fortran、ESMF 和 UDUNITS2 编译并运行，避免混用不兼容组件。[系统要求](https://gchp.readthedocs.io/en/14.8.0/getting-started/requirements.html)

在 Linux 上设置已有的外部任务路径 `GCHP_ROOT`、准备生成的新运行目录绝对路径 `GCHP_RUN`、加载上述库的环境脚本绝对路径 `GCHP_ENV` 及获准的编译并行数 `BUILD_JOBS`。`GCHP_RUN` 采用无空格路径。在生成器中选择标准 `fullchem`、`MERRA-2`，提供所准备的 `ExtData` 路径，将生成目录指向 `GCHP_RUN`。无需在生成的运行目录启用 Git 跟踪。

```bash
GCHP_VERSION=14.8.0
GCHP_SRC="$GCHP_ROOT/GCHP-$GCHP_VERSION"
git clone --branch "$GCHP_VERSION" --recurse-submodules https://github.com/geoschem/GCHP.git "$GCHP_SRC"
cd "$GCHP_SRC/run"
./createRunDir.sh

cd "$GCHP_RUN"
./setEnvironmentLink.sh "$GCHP_ENV"
source ./gchp.env
cmake -S "$GCHP_SRC" -B build -DRUNDIR="$GCHP_RUN"
cmake --build build --parallel "$BUILD_JOBS"
cmake --install build
test -x ./gchp
```

`CodeDir` 和 `runScriptSamples` 关联到所选源码。发行版升级时重新生成运行目录，按需迁移科学设置、清单与诊断，重新核对对应的变量和重启格式。[GCHP 14.8.0 发布版](https://github.com/geoschem/GCHP/releases/tag/14.8.0) · [官方编译流程](https://gchp.readthedocs.io/en/14.8.0/getting-started/quick-start.html)

## 2. 配置参数与输入

| 文件 | 参数与示例设置 |
|---|---|
| `setCommonRunSettings.sh` | `CS_RES=24` 每面边长的格点数。`STRETCH_GRID=OFF` 为均匀网格。`TOTAL_CORES=6`、`NUM_NODES=1`、`NUM_CORES_PER_NODE=6` 设置 MPI 并行，实际分配须与分解匹配。`Run_Duration="00000001 000000"` 为一天。执行脚本，把设置写入 `GCHP.rc`、`CAP.rc` 等配置 |
| `cap_restart`、`Restarts/` | `20190701 000000` 为 UTC 起点。示例使用官方 C24 fullchem 初始场 `GEOSChem.Restart.fullchem.20190701_0000z.c24.nc4`，由生成器链接到 `Restarts/GEOSChem.Restart.20190701_0000z.c24.nc4`，检查链接目标存在且日期、物种、垂直层和网格匹配 |
| `ExtData.rc` | MAPL 变量到文件和时间模板的映射。核对选定的 MERRA-2 输送与气象变量、排放和化学辅助场。自定义排放文件时检查相关 ExtData 映射是否也需同步修改 |
| `geoschem_config.yml` | 模拟类型、物种、化学和过程选项。生成器选标准 fullchem。常用过程开关在 `setCommonRunSettings.sh` 中修改后重新应用 |
| `HEMCO_Config.rc`、`HEMCO_Diagn.rc` | 前者定义清单、单位及物种转换、层、掩膜和优先级。后者定义排放诊断。示例保留生成时的清单组合并记录选择，避免把 Classic 配置整份移植到 GCHP |
| `HISTORY.rc` | 启用 `AerosolMass` 集合并保留 `PM25`，用 `AerosolMass.monthly: 0` 按短时段输出，`AerosolMass.frequency` 和 `.duration` 均设为 `010000`，模式 `time-averaged`。核对 `AutoUpdate_Diagnostics=OFF`，否则需在设置脚本同步配置。需要核对清单时同时配置 `Emissions` 的输出时段和字段 |

从官方数据入口查找版本配套的气象、化学、排放与重启目录。按 `ExtData.rc`、HEMCO 所选路径及日期清点文件，可用官方 `bashdatacatalog` 检查公开集合的缺项。覆盖起止边界所需的文件，单独核查自定义排放和初始场。样查 NetCDF 变量、量纲、坐标、垂直层及时间编码。缺文件或日期、网格不匹配时先处理输入。[配置文件说明](https://gchp.readthedocs.io/en/14.8.0/user-guide/configuration-files.html) · [输入与数据目录](https://gchp.readthedocs.io/en/14.8.0/user-guide/getting-input-data.html)

示例初始场已在官方 S3 的 `GEOSCHEM_RESTARTS/GC_14.8.0/` 目录中查到。该路径相对存储桶根目录，下载后在本地 `ExtData` 下保持同样的相对路径。[公开 C24 重启文件](https://geos-chem.s3.amazonaws.com/GEOSCHEM_RESTARTS/GC_14.8.0/GEOSChem.Restart.fullchem.20190701_0000z.c24.nc4)

替换全球清单的部分排放时，参阅 [MEIC 区域替换教程](regional_emissions_ZH.md)，同步修改 HEMCO、ExtData 和诊断配置。

使用拉伸网格时设 `STRETCH_GRID=ON`，用 `CS_RES` 指定基础网格，`STRETCH_FACTOR` 指定加密程度，`TARGET_LAT` 和 `TARGET_LON` 指定加密区中心。选择基于风场计算平流的气象和运行目录。准备匹配的重启场，也可用 GCPy 对兼容的重启场重网格。重启文件中的拉伸因子和目标经纬度属性须与设置一致。重新执行 `setCommonRunSettings.sh`，核对新网格的时间步长、MPI 分解及诊断覆盖范围。[官方拉伸网格配置](https://gchp.readthedocs.io/en/14.8.0/supplement/stretched-grid.html)

## 3. 启动短试验与验收

在已分配计算资源的目录中运行。原生 `gchp.local.run` 示例使用 `mpirun`。按集群要求选用相应的站点运行脚本及 MPI 启动器，并保持 MPI 进程数与设置一致。

```bash
cd "$GCHP_RUN"
./setCommonRunSettings.sh
./setRestartLink.sh
./runScriptSamples/gchp.local.run
```

1. 对比起点与计划终点。示例应到达 `20190702 000000`，有可读的终点重启文件、正常结束日志和覆盖所选时段的小时诊断。示例启动脚本会更新 `cap_restart` 和重启链接，重试或分情景时从保留的初始场在新目录开始。
2. 在 `OutputDir/` 中核对时间戳、平均窗口、变量及单位、网格坐标、填充值和缺失比例。14.8.0 的 `AerosolMass` 第 1 层是地表，重启文件和 `Emissions` 集合第 1 层是大气顶。面积积分排放通量时使用实际格点面积，对照各部门输入总量。交接原生立方球输出时附网格几何信息。[GCHP 输出文件](https://gchp.readthedocs.io/en/14.8.0/user-guide/output_files.html)
3. 保存版本、生成选项、配置、数据来源和运行日志。MPI/库错误先核对编译与运行环境，输入错误按首条缺失的文件或变量追溯配置，诊断缺失先检查集合启用状态和输出时段。同时核验退出状态和实际产物。[官方运行指南](https://gchp.readthedocs.io/en/14.8.0/user-guide/running.html)
