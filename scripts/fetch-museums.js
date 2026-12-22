import fetch from 'node-fetch';
import fs from 'fs';

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

const STATES = [
  ['AL',[30.14,-88.47,35.01,-84.89]],['AK',[54.77,-168.00,71.54,-129.99]],
  ['AZ',[31.33,-114.82,37.00,-109.04]],['AR',[33.00,-94.62,36.50,-89.64]],
  ['CA',[32.53,-124.41,42.01,-114.13]],['CO',[36.99,-109.06,41.00,-102.04]],
  ['CT',[40.95,-73.73,42.05,-71.79]],['DE',[38.45,-75.79,39.84,-75.05]],
  ['FL',[24.52,-87.63,31.00,-80.03]],['GA',[30.36,-85.61,35.00,-80.84]],
  ['HI',[18.91,-160.25,22.24,-154.81]],['ID',[41.99,-117.24,49.00,-111.04]],
  ['IL',[36.97,-91.51,42.51,-87.02]],['IN',[37.77,-88.10,41.76,-84.78]],
  ['IA',[40.38,-96.64,43.50,-90.14]],['KS',[36.99,-102.05,40.00,-94.59]],
  ['KY',[36.50,-89.57,39.15,-81.96]],['LA',[28.93,-94.04,33.02,-88.82]],
  ['ME',[43.06,-71.08,47.46,-66.95]],['MD',[37.91,-79.49,39.72,-74.99]],
  ['MA',[41.24,-73.51,42.89,-69.93]],['MI',[41.70,-90.42,48.19,-82.41]],
  ['MN',[43.50,-97.24,49.38,-89.49]],['MS',[30.17,-91.66,35.01,-88.10]],
  ['MO',[35.99,-95.77,40.61,-89.10]],['MT',[44.36,-116.05,49.00,-104.04]],
  ['NE',[39.99,-104.05,43.00,-95.31]],['NV',[35.00,-120.00,42.00,-114.04]],
  ['NH',[42.70,-72.56,45.31,-70.61]],['NJ',[38.93,-75.56,41.36,-73.89]],
  ['NM',[31.33,-109.05,37.00,-103.00]],['NY',[40.50,-79.76,45.02,-71.86]],
  ['NC',[33.84,-84.32,36.59,-75.46]],['ND',[45.94,-104.05,49.00,-96.55]],
  ['OH',[38.40,-84.82,42.00,-80.52]],['OK',[33.62,-103.00,37.00,-94.43]],
  ['OR',[41.99,-124.57,46.24,-116.46]],['PA',[39.72,-80.52,42.27,-74.69]],
  ['RI',[41.15,-71.91,42.02,-71.12]],['SC',[32.05,-83.35,35.22,-78.54]],
  ['SD',[42.48,-104.06,45.95,-96.44]],['TN',[34.98,-90.31,36.68,-81.65]],
  ['TX',[25.84,-106.65,36.50,-93.51]],['UT',[36.99,-114.05,42.00,-109.04]],
  ['VT',[42.73,-73.44,45.02,-71.46]],['VA',[36.54,-83.68,39.47,-75.24]],
  ['WA',[45.54,-124.73,49.00,-116.92]],['WV',[37.20,-82.64,40.64,-77.72]],
  ['WI',[42.49,-92.89,47.08,-86.25]],['WY',[40.99,-111.06,45.01,-104.05]],
  ['DC',[38.79,-77.12,38.99,-76.91]],
];

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function queryMirror(url, query) {
  const res = await fetch(url, {
    method: 'POST',
    body: 'data=' + encodeURIComponent(query),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  if (text.trim().startsWith('<')) throw new Error('Got XML (rate limited)');
  const json = JSON.parse(text);
  if (!json.elements) throw new Error('No elements');
  return json;
}

async function fetchState(state, bbox) {
  const [s, w, n, e] = bbox;
  const query = `[out:json][timeout:90];(node["tourism"~"^(museum|gallery)$"](${s},${w},${n},${e});way["tourism"~"^(museum|gallery)$"](${s},${w},${n},${e});relation["tourism"~"^(museum|gallery)$"](${s},${w},${n},${e}););out center tags;`;

  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) {
      console.log(`  Retry ${attempt} for ${state} after 30s...`);
      await sleep(30000);
    }
    for (const mirror of MIRRORS) {
      try {
        const data = await queryMirror(mirror, query);
        return data.elements;
      } catch (e) {
        console.log(`  ${mirror} failed: ${e.message}`);
      }
    }
  }
  console.log(`  WARNING: all mirrors failed for ${state} after 3 attempts, skipping`);
  return [];
}

async function fetchMuseums() {
  const seen = new Set();
  const museums = [];
  const today = new Date().toISOString().split('T')[0];

  for (const [state, bbox] of STATES) {
    process.stdout.write(`${state}... `);
    const elements = await fetchState(state, bbox);

    for (const el of elements) {
      const osmId = `${el.type}/${el.id}`;
      if (seen.has(osmId)) continue;
      seen.add(osmId);

      const tags = el.tags || {};
      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (!lat || !lng) continue;

      const stateTag = tags['addr:state'] || state;
      const stateSlug = stateTag.toLowerCase().replace(/[^a-z0-9]/g, '');

      museums.push({
        id: `mus_${stateSlug}_${el.id}`,
        name: tags['name'] || 'Unknown Museum',
        type: 'museum',
        subtype: tags['tourism'] || 'museum',
        address: tags['addr:street'] || null,
        city: tags['addr:city'] || null,
        state: tags['addr:state'] || state,
        zip: tags['addr:postcode'] || null,
        lat,
        lng,
        phone: tags['phone'] || tags['contact:phone'] || null,
        website: tags['website'] || tags['contact:website'] || null,
        hasEvents: false,
        osmId,
        lastUpdated: today,
      });
    }

    console.log(`${elements.length} (total: ${museums.length})`);
    await sleep(15000);
  }

  fs.writeFileSync('data/museums.json', JSON.stringify(museums, null, 2));
  console.log(`\nWrote ${museums.length} museums to data/museums.json`);
}

fetchMuseums().catch(err => { console.error(err); process.exit(1); });
