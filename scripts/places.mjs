// The places that a grown body can come from, and between which ends the readings of each move in the course of a year.
// Run by hand when the year should be renewed, after climate.mjs and land.mjs, and then `npm run pairs`:
//   node scripts/places.mjs [place…]
// (with the names of some it asks for those alone, and leaves the others as they are)
// It asks Open-Meteo for the last twelve whole months: its archive for the weather (a reanalysis: a model's account of the weather
// that was, not a gauge standing in the place), its marine service for the waves and the tide and its flood service for the rivers. What was
// already learnt of a place (src/data/places.json) is taken from there. What it finds is written to src/grown/places.json.

import { readFileSync, writeFileSync } from 'node:fs';

const world = JSON.parse(readFileSync(new URL('../src/data/places.json', import.meta.url), 'utf8')), FROM = world.from, TO = world.to;

// (the river by the first of them has a gauge in it: how much runs there, and how warm it is, is measured and not modelled)
const gauged = async (gauge) => {
  const d = await ask(`https://waterservices.usgs.gov/nwis/dv/?format=json&sites=${gauge}&parameterCd=00060,00010&statCd=00003&startDT=${FROM}&endDT=${TO}&siteStatus=all`), of = (code) => d.value.timeSeries.find((s) => s.variable.variableCode[0].value === code)?.values.flatMap((q) => q.value).map((v) => Number(v.value)).filter((v) => v > -1000) ?? [];
  return { river: of('00060').map((v) => v * 0.0283168), warm: of('00010') };
};

// (five places more, which only grown bodies come from. What is known of the ground there is asked for as land.mjs does it;
// the satellites' account of what grows stops short of Antarctica, and of the open sea there is none)
const MORE = [
  { id: 'grand-prismatic', name: 'Grand Prismatic', region: 'Yellowstone, Wyoming', kind: 'Hot spring', lat: 44.525, lon: -110.838, gauge: '06036905' },
  { id: 'dallol', name: 'Dallol', region: 'Danakil, Ethiopia', kind: 'Acid springs', lat: 14.24, lon: 40.3 },
  { id: 'blood-falls', name: 'Blood Falls', region: 'Taylor Glacier, Antarctica', kind: 'Outflow under ice', lat: -77.72, lon: 162.27 },
  { id: 'axial', name: 'Axial Seamount', region: 'Juan de Fuca Ridge, Pacific', kind: 'Volcano under the sea', lat: 45.95, lon: -130 },
  { id: 'great-salt-lake', name: 'Great Salt Lake', region: 'Great Basin, Utah', kind: 'Salt lake', lat: 41.17, lon: -112.45 },
];

const ask = async (url, may = false) => {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(40000) }); if (r.ok) return await r.json();
      // (there is no sea at most of them, and no river at some: that is an answer too)
      if (may && r.status === 400) return null; throw new Error(String(r.status));
    } catch (e) { if (k >= 3) throw new Error(`${e.message} from ${new URL(url).host}`); await new Promise((d) => setTimeout(d, 2500 * (k + 1))); }
  }
};
const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length), round = (x, n = 1) => Math.round(x * 10 ** n) / 10 ** n, numbers = (a) => (a ?? []).filter((v) => typeof v === 'number');
/** what a tenth of its days lie under, its middle, and what a tenth lie over */
const ends = (a) => { const b = numbers(a).sort((x, y) => x - y); if (b.length < 60) return null; const at = (f) => round(b[Math.floor(f * (b.length - 1))], 3); return [at(0.1), at(0.5), at(0.9)]; };

/** how high the sea came up on each of its days, as src/grown/nature.ts reckons it: half of what lies between low and high water, and the waves on top of that */
const reach = (d) => (d?.daily?.time ?? []).map((day) => { const of = (key) => (d.hourly?.time ?? []).flatMap((t, k) => (t.startsWith(day) && typeof d.hourly[key]?.[k] === 'number' ? [d.hourly[key][k]] : [])), level = of('sea_level_height_msl'), waves = of('wave_height'), tide = level.length >= 20 ? Math.max(...level) - Math.min(...level) : null; return tide === null && !waves.length ? null : (tide ?? 0) / 2 + (waves.length ? mean(waves) : 0); });
/** its year, as climate.mjs reckons it */
const yearOf = (d) => {
  const months = new Map(); d.time.forEach((t, i) => { const v = d.temperature_2m_mean[i]; if (v !== null) months.set(t.slice(0, 7), [...(months.get(t.slice(0, 7)) ?? []), v]); }); const by = [...months.values()].map(mean), light = numbers(d.daylight_duration).map((s) => s / 3600);
  return { rain: round(numbers(d.precipitation_sum).reduce((s, x) => s + x, 0), 0), snow: round(numbers(d.snowfall_sum).reduce((s, x) => s + x, 0), 0), temperature: round(mean(numbers(d.temperature_2m_mean))), warmest: round(Math.max(...by)), coldest: round(Math.min(...by)), longestDay: round(Math.max(...light)), shortestDay: round(Math.min(...light)) };
};
/** and its ground: how much of it is under trees, and how much is sea */
const groundOf = async ({ lat, lon }) => {
  const lats = [], lons = [], wide = 0.06 / Math.max(0.2, Math.cos(lat * Math.PI / 180)); for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { lats.push((lat + i * 0.02).toFixed(4)); lons.push((lon + j * wide / 3).toFixed(4)); }
  const high = (await ask(`https://api.open-meteo.com/v1/elevation?latitude=${lats.join(',')}&longitude=${lons.join(',')}`)).elevation, MODIS = 'https://modis.ornl.gov/rst/api/v1/MOD44B';
  const trees = await ask(`${MODIS}/dates?latitude=45.56&longitude=-122.76`).then((d) => d.dates.at(-1).modis_date).then((on) => ask(`${MODIS}/subset?latitude=${lat}&longitude=${lon}&startDate=${on}&endDate=${on}&kmAboveBelow=1&kmLeftRight=1`, true)).then((d) => d?.subset?.find((s) => s.band === 'Percent_Tree_Cover')?.data ?? [], () => []), dry = trees.filter((v) => v <= 100);
  return { tree: dry.length ? round(mean(dry) / 100, 2) : 0, sea: round(high.filter((h) => h === 0).length / high.length, 2) };
};

const all = [...world.places.map((p) => ({ id: p.id, name: p.name, region: p.region, kind: p.kind, lat: p.lat, lon: p.lon, had: p })), ...MORE], want = process.argv.slice(2), FILE = new URL('../src/grown/places.json', import.meta.url), had = want.length ? JSON.parse(readFileSync(FILE, 'utf8')).places : [], out = all.map((p) => had.find((q) => q.id === p.id)), queue = all.flatMap((p, i) => (!want.length || want.includes(p.id) ? [i] : []));
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let i; (i = queue.shift()) !== undefined; ) {
    const { had, ...p } = all[i], at = `latitude=${p.lat}&longitude=${p.lon}&start_date=${FROM}&end_date=${TO}`;
    const [w, sea, river, ground, gauge] = await Promise.all([
      ask(`https://archive-api.open-meteo.com/v1/archive?${at}&daily=temperature_2m_mean,precipitation_sum,snowfall_sum,daylight_duration,wind_speed_10m_mean,shortwave_radiation_sum,soil_temperature_0_to_7cm_mean&timezone=GMT`),
      ask(`https://marine-api.open-meteo.com/v1/marine?${at}&daily=wave_height_max&hourly=wave_height,sea_level_height_msl&timezone=GMT`, true), ask(`https://flood-api.open-meteo.com/v1/flood?${at}&daily=river_discharge`, true), had ? { tree: round((had.land?.tree ?? 0) / 100, 2), sea: had.land?.sea ?? 0 } : groundOf(p), p.gauge ? gauged(p.gauge) : null,
    ]);
    const c = had?.climate, year = c ? { rain: c.rain, snow: c.snow, temperature: c.temperature, warmest: c.warmest, coldest: c.coldest, longestDay: c.longestDay, shortestDay: c.shortestDay } : yearOf(w.daily);
    out[i] = { ...p, year: { ...year, ...ground, ends: { wind: ends(w.daily.wind_speed_10m_mean), sun: ends(w.daily.shortwave_radiation_sum), ground: ends(gauge?.warm ?? w.daily.soil_temperature_0_to_7cm_mean), waves: ends(sea?.daily?.wave_height_max), reach: ends(reach(sea)), river: ends(gauge?.river ?? river?.daily?.river_discharge) } } };
    console.log(p.id.padEnd(16), JSON.stringify(out[i].year));
  }
}));
const row = (o) => JSON.stringify(o).replace(/":/g, '": ').replace(/,"/g, ', "').replace(/(\d),(-?\d)/g, '$1, $2');
writeFileSync(FILE, `{\n  "source": "Open-Meteo: archive (ERA5 reanalysis), marine and flood services; ground from NASA MOD44B and the Copernicus height model",\n  "link": "https://open-meteo.com/",\n  "from": "${FROM}",\n  "to": "${TO}",\n  "about": "ends: what a tenth of the days of that year lie under, its middle, and what a tenth lie over. wind in km/h, sun in MJ a square metre, ground in °C (of the water, where there is a gauge in it), waves in m, reach (half the tide, and the waves) in m, river in m³ a second. tree and sea: the share of the ground about it",\n  "places": [\n${out.map((p) => `    ${row(p)}`).join(',\n')}\n  ]\n}\n`);
console.log(`wrote ${out.length} places, ${FROM} to ${TO}`);
