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

async function fetchWithRetry(retries = 5, delay = 10000) {
  for (let i = 0; i < retries; i++) {
    const response = await fetch(OVERPASS_URL, {
      method: 'POST',
      body: 'data=' + encodeURIComponent(QUERY)
    });

    if (response.ok) return response.json();

    console.log(`Attempt ${i + 1} failed (HTTP ${response.status}). Retrying in ${delay / 1000}s...`);
    await new Promise(r => setTimeout(r, delay));
    delay *= 2;
  }
  throw new Error('Overpass API unavailable after multiple retries.');
}

async function fetchMuseums() {
  const data = await fetchWithRetry();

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
      id: stateSlug && citySlug ? `mus_${stateSlug}_${citySlug}_${index}` : `mus_${el.type}_${el.id}`,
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
