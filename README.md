# missionmischief-museums

Standalone data repo for [Mission Mischief](https://github.com/mission-mischief) — a community discovery engine that sends players on real-world missions at real nearby locations.

This repo collects every museum and art gallery in the USA and serves it as flat JSON via GitHub Pages at zero cost.

**Live data URL:**
```
https://mission-mischief.github.io/museums/data/museums.json
```

---

## How Mission Mischief uses this data

Mission Mischief generates one-of-a-kind mission cards by pairing 51 mission templates with real locations near the player. Museums and art galleries are one of the core location pools — players get sent to do something ridiculous and kind at a real institution near them.

The app fetches this JSON once, caches it in localStorage, and refreshes it every 24 hours. No database. No backend. No cost.

---

## Data source & attribution

All location data is sourced from **OpenStreetMap** via the **Overpass API**.

> © OpenStreetMap contributors
> Data is available under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/).
> Map tiles and data © [OpenStreetMap](https://www.openstreetmap.org/copyright)

OpenStreetMap data is free to use under the ODbL, which requires:
- Attribution to OpenStreetMap contributors
- Any derived databases to be shared under the same license

This repo satisfies attribution by crediting OpenStreetMap here and in the data pipeline. The `osmId` field on every record links back to the original OSM element.

---

## Refresh schedule

A GitHub Action runs every Monday at 5AM UTC, re-fetches all USA museums and galleries from Overpass, and commits the updated `data/museums.json`.

---

## License

Code in this repo is licensed under the [MIT License](LICENSE).

Data (`data/museums.json`) is derived from OpenStreetMap and is licensed under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/).
