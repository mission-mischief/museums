# museums

Standalone data repo for [Mission Mischief](https://missionmischief.online) — a community discovery game that sends players on real-world missions at real nearby locations.

**Live data:** https://mission-mischief.github.io/museums/data/museums.json

**Records:** <!-- RECORD_COUNT_START -->19670<!-- RECORD_COUNT_END -->

---

## Schema

```json
{
  "id": "mus_az_118127518",
  "name": "Heard Museum",
  "type": "museum",
  "subtype": "museum",
  "address": "2301 N Central Ave",
  "city": "Phoenix",
  "state": "AZ",
  "zip": "85004",
  "lat": 33.4734,
  "lng": -112.0740,
  "phone": "+1-602-252-8840",
  "website": "https://heard.org",
  "hasEvents": false,
  "osmId": "node/118127518",
  "lastUpdated": "2025-01-06"
}
```

| Field | Type | Notes |
|---|---|---|
| `id` | string | `mus_{state}_{osmNumericId}` |
| `name` | string | |
| `type` | string | Always `museum` |
| `subtype` | string | `museum` or `gallery` |
| `address` | string\|null | |
| `city` | string\|null | |
| `state` | string\|null | |
| `zip` | string\|null | |
| `lat` | number | |
| `lng` | number | |
| `phone` | string\|null | |
| `website` | string\|null | |
| `hasEvents` | boolean | Always `false` |
| `osmId` | string | e.g. `node/118127518` |
| `lastUpdated` | string | ISO date |

---

## Refresh schedule

GitHub Action runs every Monday at 5AM UTC. Validates ≥ 15,000 records before committing — aborts if Overpass returns a bad result.

---

## Data source

All data sourced from **OpenStreetMap** via the **Overpass API**.

> © OpenStreetMap contributors — [ODbL](https://opendatacommons.org/licenses/odbl/)

---

## License

Code: [MIT](LICENSE) — Data: [ODbL](https://opendatacommons.org/licenses/odbl/)
