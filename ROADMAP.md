# missionmischief-museums — Repo Roadmap & Handoff Notes

## What This Repo Is

Standalone data repo for Mission Mischief.
Collects every museum and art gallery in the USA from OpenStreetMap,
stores as flat JSON, serves via GitHub Pages at zero cost.

Fetch URL:
```
https://mission-mischief.github.io/museums/data/museums.json
```

---

## Repo Structure

```
missionmischief-museums/
├── data/
│   └── museums.json
├── scripts/
│   └── fetch-museums.js
├── .github/
│   └── workflows/
│       └── refresh.yml
└── ROADMAP.md
```

---

## Data Source

**Overpass API (OpenStreetMap)**
- Free, no account, no API key
- Endpoint: `https://overpass-api.de/api/interpreter`
- Two OSM tags captured: `tourism=museum` and `tourism=gallery`
- Expect ~8,000-12,000 results for USA

---

## The Overpass Query

```
[out:json][timeout:120];
area["ISO3166-1"="US"]->.usa;
(
  node["tourism"="museum"](area.usa);
  way["tourism"="museum"](area.usa);
  relation["tourism"="museum"](area.usa);
  node["tourism"="gallery"](area.usa);
  way["tourism"="gallery"](area.usa);
  relation["tourism"="gallery"](area.usa);
);
out center tags;
```

---

## Output Schema

```json
{
  "id": "mus_ca_sandiego_001",
  "name": "San Diego Natural History Museum",
  "type": "museum",
  "subtype": "museum",
  "address": "1788 El Prado",
  "city": "San Diego",
  "state": "CA",
  "zip": "92101",
  "lat": 32.7315,
  "lng": -117.1497,
  "website": "https://www.sdnhm.org",
  "hasEvents": false,
  "osmId": "way/123456789",
  "lastUpdated": "2025-01-01"
}
```

- `subtype` — either `museum` or `gallery` from OSM tag
- Everything else identical to libraries schema for consistency

---

## The Fetch Script — scripts/fetch-museums.js

```js
import fetch from 'node-fetch';
import fs from 'fs';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

const QUERY = `
[out:json][timeout:120];
area["ISO3166-1"="US"]->.usa;
(
  node["tourism"="museum"](area.usa);
  way["tourism"="museum"](area.usa);
  relation["tourism"="museum"](area.usa);
  node["tourism"="gallery"](area.usa);
  way["tourism"="gallery"](area.usa);
  relation["tourism"="gallery"](area.usa);
);
out center tags;
`;

async function fetchMuseums() {
  const response = await fetch(OVERPASS_URL, {
    method: 'POST',
    body: 'data=' + encodeURIComponent(QUERY)
  });

  const data = await response.json();
  const museums = data.elements.map((el, index) => {
    const tags = el.tags || {};
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;

    if (!lat || !lng) return null;

    const city = tags['addr:city'] || '';
    const state = tags['addr:state'] || '';
    const citySlug = city.toLowerCase().replace(/[^a-z0-9]/g, '');
    const stateSlug = state.toLowerCase().replace(/[^a-z0-9]/g, '');
    const subtype = tags['tourism'] || 'museum';

    return {
      id: `mus_${stateSlug}_${citySlug}_${index}`,
      name: tags['name'] || 'Unknown Museum',
      type: 'museum',
      subtype,
      address: tags['addr:street'] || '',
      city,
      state,
      zip: tags['addr:postcode'] || '',
      lat,
      lng,
      website: tags['website'] || tags['contact:website'] || null,
      hasEvents: false,
      osmId: `${el.type}/${el.id}`,
      lastUpdated: new Date().toISOString().split('T')[0]
    };
  }).filter(Boolean);

  const seen = new Set();
  const deduped = museums.filter(m => {
    if (seen.has(m.osmId)) return false;
    seen.add(m.osmId);
    return true;
  });

  fs.writeFileSync('data/museums.json', JSON.stringify(deduped, null, 2));
  console.log(`Written ${deduped.length} museums to data/museums.json`);
}

fetchMuseums().catch(console.error);
```

---

## GitHub Action — .github/workflows/refresh.yml

```yaml
name: Refresh Museums Data

on:
  schedule:
    - cron: '0 5 * * 1'   # Every Monday 5AM UTC (offset from libraries)
  workflow_dispatch:

jobs:
  refresh:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install dependencies
        run: npm install

      - name: Fetch museums from Overpass
        run: node scripts/fetch-museums.js

      - name: Commit updated data
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "github-actions[bot]@users.noreply.github.com"
          git add data/museums.json
          git diff --staged --quiet || git commit -m "chore: refresh museums data $(date -u +%Y-%m-%d)"
          git push
```

---

## package.json

```json
{
  "name": "missionmischief-museums",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "fetch": "node scripts/fetch-museums.js"
  },
  "dependencies": {
    "node-fetch": "^3.3.2"
  }
}
```

---

## GitHub Pages Setup

1. Repo Settings → Pages → Deploy from branch → main → /root
2. Add `.nojekyll` file at root
3. Add `_config.yml` at root: `plugins: []`
4. Live at: `https://mission-mischief.github.io/museums/data/museums.json`

---

## First Run Checklist

- [ ] Create repo on GitHub as `missionmischief-museums`
- [ ] Enable GitHub Pages
- [ ] Add `.nojekyll` and `_config.yml`
- [ ] Copy scripts and package.json
- [ ] `npm install` + `npm run fetch` locally
- [ ] Commit and push `data/museums.json`
- [ ] Add GitHub Action workflow
- [ ] Manual trigger to verify
- [ ] Confirm live at GitHub Pages URL

---

## Status
- [ ] Repo created
- [ ] Initial data seeded
- [ ] GitHub Action running
- [ ] GitHub Pages live
