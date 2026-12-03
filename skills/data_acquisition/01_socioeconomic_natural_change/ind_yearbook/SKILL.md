---
name: ind-yearbook
description: Select annual statistical tables and economic or population census aggregates. Industrial-yearbook processing templates require an explicitly selected private extension.
metadata:
  access: local_private
---

# Statistical yearbooks and censuses

**English** | [中文](SKILL_ZH.md)

Use the [yearbook and census method](../../../../methods/01_socioeconomic_natural_change/statistical_yearbooks.md) to select annual statistics, economic census results or population census results and verify the population and reference time. Acquire public census tables through official releases. Dedicated industrial-yearbook procedures, configuration and code require the separate local private extension.

Select the [local capability configuration](../../../../harness/usage/local-capabilities.md) explicitly; the default state is `private_extension_required`. No implementation is read or downloaded automatically.

With the industrial-yearbook extension selected, `yearbook_regional_sector_template` and `yearbook_product_output_template` remain adaptation templates. No automatic download or turnkey processing capability is added.
