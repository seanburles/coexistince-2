// The places, and a year of each one's weather. Run by hand when the year should be renewed:
//   node scripts/climate.mjs
// (or, for some places only, the others keeping the year they have: node scripts/climate.mjs mcmurdo)
// It asks Open-Meteo's archive (a reanalysis: a model's account of the weather that was, not
// a gauge standing in the place) for the last twelve whole months, and writes what it learns
// to src/data/places.json. The site is built from that file; nothing is asked at build time.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// (the ground, written by land.mjs, is kept: this script renews the weather only)
const FILE = new URL('../src/data/places.json', import.meta.url);
const before = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : { places: [] };

const PLACES = [
  ['forest-park', 'Forest Park', 'Portland, Oregon', 45.56, -122.76, 'Temperate forest'],
  ['hoh', 'Hoh Rainforest', 'Washington', 47.86, -123.93, 'Temperate rainforest'],
  ['manaus', 'Reserva Ducke', 'Manaus, Brazil', -2.93, -59.97, 'Equatorial rainforest'],
  ['monteverde', 'Monteverde', 'Costa Rica', 10.3, -84.81, 'Cloud forest'],
  ['cherrapunji', 'Cherrapunji', 'Meghalaya, India', 25.27, 91.73, 'Monsoon hills'],
  ['hilo', 'Hilo', 'Hawaiʻi', 19.72, -155.09, 'Wet tropical island'],
  ['papeete', 'Papeete', 'Tahiti', -17.54, -149.57, 'Tropical island'],
  ['male', 'Malé', 'Maldives', 4.18, 73.51, 'Coral atoll'],
  ['atacama', 'San Pedro de Atacama', 'Chile', -22.91, -68.2, 'High desert'],
  ['death-valley', 'Death Valley', 'California', 36.46, -116.87, 'Hot desert'],
  ['tamanrasset', 'Tamanrasset', 'Sahara, Algeria', 22.79, 5.53, 'Desert mountains'],
  ['sossusvlei', 'Sossusvlei', 'Namib, Namibia', -24.73, 15.29, 'Coastal desert'],
  ['alice-springs', 'Alice Springs', 'Australia', -23.7, 133.88, 'Red desert'],
  ['ulaanbaatar', 'Ulaanbaatar', 'Mongolia', 47.92, 106.92, 'Cold steppe'],
  ['chamonix', 'Chamonix', 'French Alps', 45.92, 6.87, 'Alpine valley'],
  ['niseko', 'Niseko', 'Hokkaido, Japan', 42.8, 140.69, 'Snow country'],
  ['tromso', 'Tromsø', 'Norway', 69.65, 18.96, 'Arctic coast'],
  ['longyearbyen', 'Longyearbyen', 'Svalbard', 78.22, 15.65, 'High Arctic'],
  ['reykjavik', 'Reykjavík', 'Iceland', 64.15, -21.94, 'Subarctic coast'],
  ['ushuaia', 'Ushuaia', 'Tierra del Fuego', -54.8, -68.3, 'Subpolar coast'],
  ['mcmurdo', 'McMurdo Sound', 'Ross Island, Antarctica', -77.85, 166.67, 'Polar coast'],
  // (two places known for one animal each: the golden jellyfish of a lake of sea water, and the monarchs that winter in one fir forest. The last word is that animal: a body of the place is built after it. See `Place.after` in src/model/creature.ts)
  ['jellyfish-lake', 'Jellyfish Lake', 'Eil Malk, Palau', 7.16, 134.38, 'Marine lake', 'medusa'],
  ['el-rosario', 'El Rosario', 'Michoacán, Mexico', 19.59, -100.26, 'Monarch fir forest', 'butterfly'],
];
// (with names given, only those places are asked about: the rest keep the year that is on file)
const only = process.argv.slice(2);

const now = new Date();
const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0));
const start = new Date(Date.UTC(end.getUTCFullYear() - 1, end.getUTCMonth() + 1, 1));
const day = (d) => d.toISOString().slice(0, 10);
const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
const round = (x, n = 1) => Math.round(x * 10 ** n) / 10 ** n;

const out = [];
for (const [id, name, region, lat, lon, kind, after] of PLACES) {
  const had = before.places.find((o) => o.id === id);
  if (only.length > 0 && !only.includes(id) && had?.climate) { out.push({ ...had, name, region, kind, lat, lon, ...(after ? { after } : {}) }); continue; }
  const url =
    `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${day(start)}&end_date=${day(end)}` +
    '&daily=temperature_2m_mean,precipitation_sum,snowfall_sum,wind_speed_10m_max,daylight_duration,relative_humidity_2m_mean&timezone=GMT';
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${id}: ${r.status}`);
  const d = (await r.json()).daily;
  const ok = (k) => d[k].filter((x) => x !== null);
  // the months, to find the warmest and the coldest
  const months = new Map();
  d.time.forEach((t, i) => {
    if (d.temperature_2m_mean[i] === null) return;
    const m = t.slice(0, 7);
    months.set(m, [...(months.get(m) ?? []), d.temperature_2m_mean[i]]);
  });
  const monthly = [...months.values()].map(mean);
  const light = ok('daylight_duration').map((s) => s / 3600);
  out.push({
    id, name, region, kind, lat, lon, ...(after ? { after } : {}),
    land: before.places.find((o) => o.id === id)?.land,
    climate: {
      rain: round(ok('precipitation_sum').reduce((s, x) => s + x, 0), 0),
      wetDays: ok('precipitation_sum').filter((x) => x >= 1).length,
      snow: round(ok('snowfall_sum').reduce((s, x) => s + x, 0), 0),
      temperature: round(mean(ok('temperature_2m_mean'))),
      warmest: round(Math.max(...monthly)),
      coldest: round(Math.min(...monthly)),
      humidity: round(mean(ok('relative_humidity_2m_mean')), 0),
      wind: round(mean(ok('wind_speed_10m_max'))),
      longestDay: round(Math.max(...light)),
      shortestDay: round(Math.min(...light)),
    },
  });
  console.log(id.padEnd(14), JSON.stringify(out.at(-1).climate));
  await new Promise((done) => setTimeout(done, 400));
}

writeFileSync(
  new URL('../src/data/places.json', import.meta.url),
  JSON.stringify({ source: 'Open-Meteo archive (ERA5 reanalysis)', link: 'https://open-meteo.com/en/docs/historical-weather-api', from: only.length > 0 && before.from ? before.from : day(start), to: only.length > 0 && before.to ? before.to : day(end), land: before.land, places: out }, null, 2) + '\n',
);
console.log(`wrote ${out.length} places, ${day(start)} to ${day(end)}`);
