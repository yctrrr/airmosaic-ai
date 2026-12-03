---
name: ind-yearbook
description: 按统计总体与参考时间选择年度统计、经济普查或人口普查汇总表。工业年鉴整理模板需显式启用本地私有扩展。
metadata:
  access: local_private
---

# 统计年鉴与普查

[English](SKILL.md) | **中文**

按[统计年鉴与普查方法](../../../../methods/01_socioeconomic_natural_change/statistical_yearbooks_ZH.md)选择年度统计、经济普查或人口普查，先核对统计总体和参考时间。公开普查资料从官方渠道取得。历史工业年鉴的专用操作、配置及代码由独立的本地私有扩展维护。

通过[本地能力配置](../../../../harness/usage/local-capabilities_ZH.md)显式启用；默认状态为 `private_extension_required`，不会自动读取或下载实现。

启用工业年鉴私有扩展后保留 `yearbook_regional_sector_template` 和 `yearbook_product_output_template` 两个需适配的模板；没有新增自动下载或一键处理能力。
