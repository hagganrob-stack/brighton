// Venues that aren't pubs (pie and mash shops, board game cafes) plus a speakeasy check, from SerpApi's Google Maps
// engine, cached in data/raw/ like the pub sweeps. Writes data/raw/venues-<topic>.json for review; the curated list
// used by the blog lives in data/venues.json.
// Usage: SERPAPI_KEY=... node scripts/collect-venues.mjs
import path from 'node:path';
import { readJson, writeJson } from './lib/util.mjs';

const KEY = process.env.SERPAPI_KEY;
if (!KEY) throw new Error('SERPAPI_KEY is not set.');
const TOPICS = [
  ['pie-and-mash', 'pie and mash'],
  ['board-game-cafe', 'board game cafe'],
  ['speakeasy', 'speakeasy bar'],
];
const CENTRE = { lat: 50.8255, lng: -0.1395 };

for (const [topic, q] of TOPICS) {
  const file = path.join('data/raw', `venues__${topic}.json`);
  let data = await readJson(file);
  if (!data) {
    const u = new URL('https://serpapi.com/search.json');
    for (const [k, v] of Object.entries({ engine: 'google_maps', type: 'search', q, ll: `@${CENTRE.lat},${CENTRE.lng},14z`, hl: 'en', gl: 'uk', api_key: KEY })) u.searchParams.set(k, v);
    const res = await fetch(u);
    if (!res.ok) throw new Error(`SerpApi ${res.status} for ${q}`);
    data = await res.json();
    delete data.search_metadata?.json_endpoint;
    await writeJson(file, data);
  }
  console.log(`\n## ${q}`);
  for (const r of data.local_results || [])
    console.log(`${r.title} | ${Array.isArray(r.type) ? r.type[0] : r.type} | ${r.address} | ${r.rating} (${r.reviews}) | ${r.website || '-'} | ${r.open_state || ''}`);
}
