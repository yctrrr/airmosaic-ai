# 健康方法与来源说明

[English](methodology.md) | **中文**

维护中的 PAF 公式、率单位、年龄/性别分母、反事实暴露及不确定性解释统一见[健康方法](../../../../../methods/04_integrated_impacts/health_impacts_ZH.md)。查表接口和历史模板边界见[操作参考](operations_ZH.md)。

保留本技能历史参考：

- Burnett R, Chen H, Szyszkowicz M 等（2018）. Global estimates of mortality associated with long-term exposure to outdoor fine particulate matter. *PNAS*, 115(38), 9592–9597.
- Burnett RT, Pope CA III 等（2014）. An integrated risk function for estimating the Global Burden of Disease attributable to ambient fine particulate matter exposure. *EHP*, 122(4), 397–403.
- GBD 2019 Risk Factors Collaborators（2020）. Global burden of 87 risk factors in 204 countries and territories, 1990–2019. *The Lancet*, 396(10258), 1223–1249.
- 历史笔记：“Burnett RT, Spadaro JV, et al. (2022). An updated global exposure mortality model for fine particulate matter. Draft manuscript.” 该草稿引用不完整、未经核实，不可据此确定曲线版本或数值假设。

原参考中通用零 TMREL、所有 IER 年龄不变及示意 RR 值比较，均不应当作通用默认。每个任务需选定准确的发表曲线表、病因及适用年龄。查表接口与独立参数来源的核实范围分别记录；未开展真实人群健康计算。

新增核实范围：[ER 来源记录](exposure_response_ZH.md)提供真实 GEMM 参数单元格和已发表的对数线性系数；新版来源为 [WHO HRAPIE-2 2025](https://www.who.int/publications/i/item/9789289062633)表 2，确切版本和适用范围以来源记录为准，不能仅凭本书目推断。


本地 GEMM/MRBRT 查找表接口已接入，见[操作说明](operations_ZH.md)，并完成真实查表配合虚构健康输入的检查。这不解决独立作者参数单元格提取的问题，也不表示已支持完整 IER；尚无真实人群健康估计通过科学验收。
