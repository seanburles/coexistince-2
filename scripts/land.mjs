// The ground at each place: how much of it is under trees, how green it has been through the
// year, how far it rises and falls, and how much of it is sea. Run by hand, after climate.mjs:
//   node scripts/land.mjs            (or, for some places only: node scripts/land.mjs manaus hilo)
// Tree cover is NASA's MOD44B (yearly), greenness is NDVI from MOD13Q1 (every sixteen days),
// both asked of the ORNL DAAC for the two kilometres about the place. Height is the Copernicus
// model, asked of Open-Meteo for a grid of points thirteen kilometres across.
// What it learns is added to src/data/places.json beside the climate that is already there.

import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../src/data/places.json', import.meta.url);
const world = JSON.parse(readFileSync(file, 'utf8'));
const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
const round = (x, n = 0) => Math.round(x * 10 ** n) / 10 ** n;

async function ask(url, tries = 4) {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(60000) });
      if (r.ok) return await r.json();
      throw new Error(String(r.status));
    } catch (e) {
      if (k + 1 >= tries) throw new Error(`${e.message} from ${new URL(url).host}`);
      await new Promise((done) => setTimeout(done, 2500 * (k + 1)));
    }
  }
}

const MODIS = 'https://modis.ornl.gov/rst/api/v1';
// the composites of the last year, the same for every place
const all = (await ask(`${MODIS}/MOD13Q1/dates?latitude=45.56&longitude=-122.76`)).dates.slice(-23);
const cover = (await ask(`${MODIS}/MOD44B/dates?latitude=45.56&longitude=-122.76`)).dates.at(-1);

async function land(p) {
  // height: 49 points, 13 km across
  const lats = [], lons = [], wide = 0.06 / Math.max(0.2, Math.cos((p.lat * Math.PI) / 180));
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { lats.push((p.lat + i * 0.02).toFixed(4)); lons.push((p.lon + (j * wide) / 3).toFixed(4)); }
  const high = (await ask(`https://api.open-meteo.com/v1/elevation?latitude=${lats.join(',')}&longitude=${lons.join(',')}`)).elevation;
  const here = high[24];

  // cover: the share under trees, under other growth, and bare. A cell marked 200 is open water. A cell
  // marked 253 was never filled in (the product has gaps far north): it is not known, and is not called sea
  // (the satellite products stop short of Antarctica: asked for a place there, the service refuses. Its cover is then
  // not known, and is written as not known; its height, its relief and its sea are still had from the height model)
  const sub = await ask(`${MODIS}/MOD44B/subset?latitude=${p.lat}&longitude=${p.lon}&startDate=${cover.modis_date}&endDate=${cover.modis_date}&kmAboveBelow=1&kmLeftRight=1`, 2).then((d) => d.subset, () => null);
  const band = (name) => sub.find((s) => s.band === name).data;
  const tree = sub ? band('Percent_Tree_Cover') : [], dry = tree.map((_, i) => i).filter((i) => tree[i] <= 100);
  const of = (name) => (dry.length ? round(mean(dry.map((i) => band(name)[i]))) : null);
  const wet = tree.length ? tree.filter((v) => v === 200).length / tree.length : 0;

  // greenness through the year
  const green = [];
  for (let k = 0; sub && k < all.length; k += 10) {
    const part = all.slice(k, k + 10);
    const d = await ask(`${MODIS}/MOD13Q1/subset?latitude=${p.lat}&longitude=${p.lon}&band=250m_16_days_NDVI&startDate=${part[0].modis_date}&endDate=${part.at(-1).modis_date}&kmAboveBelow=1&kmLeftRight=1`);
    for (const s of d.subset) {
      const ok = s.data.filter((v) => v > -2000);
      if (ok.length >= s.data.length / 4) green.push([s.calendar_date, round(mean(ok) / 10000, 2)]);
    }
  }
  const g = green.map((x) => x[1]);
  return {
    height: round(here), relief: round(Math.max(...high) - Math.min(...high)),
    // the share of the points about it that are sea (the height model gives the sea as nothing)
    sea: round(Math.max(high.filter((h) => h === 0).length / high.length, wet), 2),
    tree: of('Percent_Tree_Cover'), growth: of('Percent_NonTree_Vegetation'), bare: of('Percent_NonVegetated'),
    green: g.length ? round(mean(g), 2) : 0, greenest: g.length ? Math.max(...g) : 0, leanest: g.length ? Math.min(...g) : 0,
    greenNow: green.length ? green.at(-1)[1] : 0, greenAt: green.length ? green.at(-1)[0] : null,
    trace: green,
  };
}

// (with names given, only those places are asked about: node scripts/land.mjs manaus hilo)
const only = process.argv.slice(2);
const queue = world.places.filter((p) => only.length === 0 || only.includes(p.id));
await Promise.all([0, 1, 2].map(async () => {
  for (let p; (p = queue.shift()); ) {
    try {
      p.land = await land(p);
      const { trace, ...short } = p.land;
      console.log(p.id.padEnd(14), JSON.stringify(short));
    } catch (e) {
      console.log(p.id.padEnd(14), 'FAILED', e.message);
    }
  }
}));
// (asked about some places only, the dates on file stand: they are the dates of the others' ground)
if (only.length === 0 || !world.land) world.land = { source: 'NASA MOD44B and MOD13Q1 (ORNL DAAC), Copernicus DEM (Open-Meteo)', link: 'https://modis.ornl.gov/', cover: cover.calendar_date, green: `${all[0].calendar_date} to ${all.at(-1).calendar_date}` };
writeFileSync(file, JSON.stringify(world, null, 2) + '\n');
console.log(`wrote land for ${world.places.filter((p) => p.land).length} of ${world.places.length} places`);
