# OpenAQ 站点数据获取及单日示例

[English](openaq.md) | **中文**

## 查询站点与注册 API Key

1. 用 [OpenAQ Explorer](https://explore.openaq.org/) 按城市或地图位置查站点。站点详情页 URL 的末尾是 `location_id`。
2. 在 [Sign up 注册页](https://explore.openaq.org/register) 注册。登录后进入 [Account settings](https://explore.openaq.org/account) 查看或更新 API Key。通过受保护的会话或遮蔽输入框提供 Key，API 请求使用 `X-API-Key` 请求头。[官方认证说明](https://docs.openaq.org/using-the-api/api-key)
3. 批量选站用 [`GET /v3/locations`](https://docs.openaq.org/api/operations/locations_get_v3_locations_get)。填 `parameters_id=2` 筛选 PM2.5，填 `iso` 筛选国家或用 `bbox` 限定地理范围。固定站用 `mobile=false`，研究只选参考监测站时用 `monitor=true`。分页读取并检查观测日期，保留站点 ID、经纬度、时区、提供者、站点类型和许可。[分页说明](https://docs.openaq.org/using-the-api/pagination)
4. 读取站点的 `sensors`，或用 `GET /v3/locations/{id}/sensors` 查询传感器。选取 `parameter.name=pm25` 的传感器，将其 `sensor_id` 用于 [`GET /v3/sensors/{id}/days`](https://docs.openaq.org/api/operations/sensor_daily_get_v3_sensors__sensors_id__days_get)。历史研究需核对目标日期的覆盖，保留传感器更换前后的各自序列。[传感器元数据](https://docs.openaq.org/resources/sensors)

## 单日 API 示例

以 [Del Norte](https://explore.openaq.org/locations/2178) 为例，站点 ID 为 `2178`，提供者为 AirNow，PM2.5 传感器 ID 为 `3920`，查询 `America/Denver` 当地 **2024-01-04**。在 Git 外的新结果目录运行，需要 Python 3.10 或以上版本、`requests` 和 IANA 时区库。Windows 环境缺时区库时可安装 `tzdata`。脚本从会话环境读取 Key，或提示遮蔽输入。请求日期前后留有余量，由代码精确选取站点当地的目标日期。

```python
import json
import os
from datetime import date, datetime
from getpass import getpass
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

base = "https://api.openaq.org/v3"
key = os.environ.get("OPENAQ_API_KEY") or getpass("OpenAQ API Key: ")

def get(endpoint, **params):
    response = requests.get(
        f"{base}/{endpoint}", params=params, headers={"X-API-Key": key},
        timeout=30, allow_redirects=False,
    )
    if response.status_code != 200:
        raise SystemExit(f"OpenAQ HTTP {response.status_code}")
    return response.json()["results"]

location, = get("locations/2178")
zone = ZoneInfo(location["timezone"])
sensor, = [
    item for item in location["sensors"]
    if item["id"] == 3920 and item["parameter"]["name"] == "pm25"
]
rows = get(f"sensors/{sensor['id']}/days",
           date_from="2024-01-03", date_to="2024-01-05")

def local_boundary(row, field):
    return datetime.fromisoformat(row["period"][field]["utc"].replace("Z", "+00:00")).astimezone(zone)

day, = [row for row in rows if local_boundary(row, "datetimeFrom").date() == date(2024, 1, 4)]
start = local_boundary(day, "datetimeFrom")
stop = local_boundary(day, "datetimeTo")
if (start.hour, start.minute, stop.hour, stop.minute, stop.date()) != (0, 0, 0, 0, date(2024, 1, 5)):
    raise SystemExit("Unexpected station-local day boundaries")
with Path("openaq-2178-20240104-api.json").open("x", encoding="utf-8") as output:
    json.dump({"location": location, "sensor_id": sensor["id"], "daily": day}, output,
              ensure_ascii=False, indent=2)
print(start.date(), day["value"], day["parameter"]["units"], day.get("coverage"))
```

2026-12-02 北京时间约 20:25 实测，该日 API 返回 **3.13 µg/m³**，观测时段为 **24/24**。实测响应的 `local` 字段以 UTC+08:00 表示。把 UTC 起止时间按 `America/Denver` 转换后，确认日窗为当地 2024-01-04 00:00 至 2024-01-05 00:00。保存结果时附覆盖率及取得时间。[时间约定](https://docs.openaq.org/using-the-api/dates-datetimes)

## 同日公共归档下载示例

S3 档案可免注册下载。对象 URL 模板为 `https://openaq-data-archive.s3.amazonaws.com/records/csv.gz/locationid={id}/year={yyyy}/month={mm}/location-{id}-{yyyymmdd}.csv.gz`。在新结果目录运行。Windows PowerShell 中用 `curl.exe`。

```sh
curl --fail --location --output location-2178-20240104.csv.gz https://openaq-data-archive.s3.amazonaws.com/records/csv.gz/locationid=2178/year=2024/month=01/location-2178-20240104.csv.gz
```

读取 gzip CSV，筛选 `parameter=pm25`、传感器 `3920`，按[站点方法](../../../../../methods/03_atmospheric_transport/pm25_stations_ZH.md#openaq-全球站点观测)核对日界和质量。实测字段包括 `sensors_id` 和 `units`。沙箱中同站同日的归档有 24 个有效小时，算术平均为 **3.195833 µg/m³**。记录两种日值的处理标识，实测差异的原因待核实。[归档格式](https://docs.openaq.org/aws/about) · [日均 API 聚合](https://docs.openaq.org/resources/measurements)

缺档、缺测小时和请求失败分别记录。扩展到长时段时，按站点和月份核对 S3 清单，查询元数据及日均时遵守 API 限额。随结果保留原始提供者、日期和许可。[API 限额](https://docs.openaq.org/using-the-api/rate-limits) · [OpenAQ 使用条款](https://docs.openaq.org/about/terms)
