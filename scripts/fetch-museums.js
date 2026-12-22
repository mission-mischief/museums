import fetch from 'node-fetch';
import fs from 'fs';

const MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

const QUERY = `
[out:json][timeout:180];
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

async function fetchFromMirror(url) {
  const res = await fetch(url, {
    method: 'POST',
    body: 'data=' + encodeURIComponent(QUERY),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.elements) throw new Error('No elements in response');
  return json;
}

async function fetchWithFallback() {
  for (const mirror of MIRRORS) {
    try {
      console.log(`Trying ${mirror}...`);
      const data = await fetchFromMirror(mirror);
      console.log(`Got ${data.elements.length} elements from ${mirror}`);
      return data;
    } catch (e) {
      console.log(`${mirror} failed: ${e.message}`);
    }
  }
  throw new Error('All Overpass mirrors failed');
}

async function fetchMuseums() {
  const data = await fetchWithFallback();

  const seen = new Set();
  const museums = data.elements.map(el => {
    const tags = el.tags || {};
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (!lat || !lng) return null;

    const osmId = `${el.type}/${el.id}`;
    if (seen.has(osmId)) return null;
    seen.add(osmId);

    const state = tags['addr:state'] || null;
    const stateSlug = state ? state.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    const numericId = el.id;

    return {
      id: `mus_${stateSlug}_${numericId}`,
      name: tags['name'] || 'Unknown Museum',
      type: 'museum',
      subtype: tags['tourism'] || 'museum',
      address: tags['addr:street'] || null,
      city: tags['addr:city'] || null,
      state,
      zip: tags['addr:postcode'] || null,
      lat,
      lng,
      phone: tags['phone'] || tags['contact:phone'] || null,
      website: tags['website'] || tags['contact:website'] || null,
      hasEvents: false,
      osmId,
      lastUpdated: new Date().toISOString().split('T')[0],
    };
  }).filter(Boolean);

  fs.writeFileSync('data/museums.json', JSON.stringify(museums, null, 2));
  console.log(`Wrote ${museums.length} museums to data/museums.json`);
}

fetchMuseums().catch(err => { console.error(err); process.exit(1); });
