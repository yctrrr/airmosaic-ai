# OpenAQ station acquisition and one-day example

**English** | [中文](openaq_ZH.md)

## Find stations and get an API key

1. Find a station in the [OpenAQ Explorer](https://explore.openaq.org/). The last segment of its station URL gives `location_id`.
2. Register through [Sign up](https://explore.openaq.org/register), then sign in and open [Account settings](https://explore.openaq.org/account) to view or rotate the API key. Supply the key through a protected session or a masked prompt. API requests use the `X-API-Key` header. [Official authentication guide](https://docs.openaq.org/using-the-api/api-key)
3. For a station inventory, call [`GET /v3/locations`](https://docs.openaq.org/api/operations/locations_get_v3_locations_get) with `parameters_id=2` for PM2.5, plus `iso` for country or `bbox` for spatial scope. Use `mobile=false` when studying fixed stations, and `monitor=true` when the scope requires reference monitors. Paginate and inspect observation dates. Retain IDs, coordinates, time zone, provider, monitor type and licenses. [Pagination](https://docs.openaq.org/using-the-api/pagination)
4. Inspect the station's `sensors` or call `GET /v3/locations/{id}/sensors`. Select a sensor with `parameter.name=pm25`. Use its `sensor_id` in [`GET /v3/sensors/{id}/days`](https://docs.openaq.org/api/operations/sensor_daily_get_v3_sensors__sensors_id__days_get). For a historical study, check coverage during the target dates and retain separate sensor eras. [Sensor metadata](https://docs.openaq.org/resources/sensors)

## One local day through the API

The worked example is [Del Norte](https://explore.openaq.org/locations/2178), AirNow station `2178`, PM2.5 sensor `3920`, on 2024-01-04 in `America/Denver`. Run the example in a fresh results directory outside Git with Python 3.10+, `requests` and IANA time-zone data. Windows environments without time-zone data can install `tzdata`. The code reads the key from the session environment or a masked prompt. The date query includes padding and the code selects the exact station-local day.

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

The 2026-12-02 check at about 20:25 UTC+08:00 returned this day's API value of **3.13 µg/m³** and **24 observed of 24 expected**. The response's `local` timestamp was serialized with UTC+08:00 in that client. Converting the UTC period boundaries using `America/Denver` restored 2024-01-04 00:00 through 2024-01-05 00:00. Save the API response with its coverage and retrieval time. [Time conventions](https://docs.openaq.org/using-the-api/dates-datetimes)

## The same day in the public archive

The S3 archive is public. Its object URL pattern is `https://openaq-data-archive.s3.amazonaws.com/records/csv.gz/locationid={id}/year={yyyy}/month={mm}/location-{id}-{yyyymmdd}.csv.gz`. Download in a fresh output directory. In Windows PowerShell use `curl.exe`.

```sh
curl --fail --location --output location-2178-20240104.csv.gz https://openaq-data-archive.s3.amazonaws.com/records/csv.gz/locationid=2178/year=2024/month=01/location-2178-20240104.csv.gz
```

Read the gzip CSV, filter `parameter=pm25` and sensor `3920`, then apply the archive day boundaries and quality rules in the [station method](../../../../../methods/03_atmospheric_transport/pm25_stations.md#global-observations-via-openaq). Observed field names include `sensors_id` and `units`. The same-day sandbox archive yielded 24 valid hourly values and an arithmetic mean of **3.195833 µg/m³**. Keep both processing labels when comparing products. The reason for the observed difference was unresolved. [Archive layout](https://docs.openaq.org/aws/about) · [Daily API aggregation](https://docs.openaq.org/resources/measurements)

Record absent objects, missing hours and HTTP failures separately. For longer runs, inventory the S3 prefixes by station and month, and follow the API limits when querying metadata or daily values. Retain provider attribution, dates and source terms with the results. [API rate limits](https://docs.openaq.org/using-the-api/rate-limits) · [OpenAQ terms of use](https://docs.openaq.org/about/terms)
