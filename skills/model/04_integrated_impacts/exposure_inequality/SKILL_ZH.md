---
name: exposure-inequality
description: 使用同网格浓度、人口和固定或逐年社会经济排序，计算年均大气 PM2.5 暴露不平等。
compatibility: "R >=4.1 with Cairo PDF support; data.table, jsonlite, fs; external UTF-8 CSVs"
metadata:
  version: "1.0.0"
---

# 分析 PM₂.₅ 暴露不平等

<!-- README-I18N:START -->

[English](SKILL.md) | **中文**

<!-- README-I18N:END -->

本 Skill 比较不同经济组的总暴露或分来源暴露。先按[方法](../../../../methods/04_integrated_impacts/exposure_inequality_ZH.md)确定排序和来源范围，输入已经在统一网格上对齐的年均 PM₂.₅ 与人口。直接 R 入口离线运行，栅格处理、数据获取和来源归因由上游提供。本入口未注册 run-tool 或 MCP 适配器。

1. 将 [task.json](examples/task.json)、[grid.csv](examples/grid.csv) 和 [exposure.csv](examples/exposure.csv) 复制到仓库外的新目录，将 `project_root` 设置为该目录即可准备虚构示例。真实分析使用已授权的输入，输出放在外部项目的新目录。
2. 指定 `years`，在 `sources` 中列出各浓度序列，在 `denominator_sources` 中列出构成 EDI 分母的分项。仅分析总暴露时，两处都只填总暴露序列。用 `rank_indicator` 和 `rank_unit` 声明排序指标及单位。
3. 固定分组设 `rank_mode: fixed`，同一网格各年重复已预先算好的 `rank_value`，并从 `years` 中指定 `group_reference_year`。逐年重排设 `rank_mode: year_specific`、`group_reference_year: null`。`rank_order` 选 `low_to_high` 或 `high_to_low`，`group_basis` 选 `grid_count` 或 `population`，`group_count` 设为 2–10。固定的等人口分组采用所声明参考年的人口划组。人口加权暴露和集中指数均使用所分析年份的人口。
4. 按下列命令先检查配置和文件是否存在，再校验输入、计算和输出。

| 文件 | 必需字段 |
|---|---|
| `grid_csv` | `region_id,grid_id,year,population,rank_value`。每个网格、每个选定年份各一行，人口为非负有限人数。 |
| `exposure_csv` | `region_id,grid_id,year,source,concentration`。浓度为年均 PM₂.₅，单位 µg/m³。同一地区、网格、年份、来源最多一行。 |

仅保留各年都有排序值和全部所选浓度的网格。浓度表缺记录、浓度缺失或排序值缺失会缩小共同支持范围。若网格–人口名录漏掉某个网格的一年，程序会停止，因为无法计算覆盖率。各年使用一致的网格边界与人口口径。

```sh
Rscript --vanilla skills/model/04_integrated_impacts/exposure_inequality/scripts/run_exposure_inequality.R --config "<external-project>/task.json"
Rscript --vanilla skills/model/04_integrated_impacts/exposure_inequality/scripts/run_exposure_inequality.R --config "<external-project>/task.json" --execute
```

`group-exposure.csv` 给出网格数、组人口、组均值、绝对差和 EDI，`area-exposure.csv` 给出全区均值和集中指数，`group-assignments.csv` 保留分组和分位秩，`population-coverage.csv` 给出保留人口。检查 `group-exposure-gaps.pdf` 和 `run-receipt.json`。空组均值未定义。出现负值的来源序列仍计算绝对差，集中指数和 EDI 留空。分母为零或含有负值序列时，该地区当年的 EDI 留空。比较前检查覆盖率及各组人口是否均衡。若写出失败，保留产生的文件并在新目录复试。

虚构示例每年保留 6 人中的 4 人。2020 年，来源 A 的全区均值为 5 µg/m³，集中指数为 −0.15，第 1 组绝对差为 3 µg/m³，EDI 为 3/7。来源 B 的组间差异和集中指数均为零。这些结果检验算术和已准备输入的接口。真实应用还需核查输入及科学口径。
