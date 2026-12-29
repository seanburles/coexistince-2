// What is usual at each place in each month of the year, out of the last ten: for a body that lies on its side is grown by how its days
// compare with the same month in other years there (src/grown/water.ts). Run by hand when a place is added, or once in a while:
//   node scripts/usual.mjs [place…]
// It asks the archive of Open-Meteo for ten years of days at a place, which is a large thing to ask for: so it takes one place every three
// minutes, and the whole of it a little more than an hour. What it finds goes to src/grown/usual.json.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FILE = new URL('../src/grown/usual.json', import.meta.url), YEARS = 10;
/** by month, from the lowest day to the highest in ten steps: how hard the wind blew, how warm the air was, and how much fell on the days on which some did */
export function stepsOf(d) {
  const steps = (a, n) => { const b = a.filter((v) => typeof v === 'number').sort((p, q) => p - q); return b.length < 11 ? Array(11).fill(b.length ? Math.round(b[b.length >> 1] * 10) / 10 : 0) : Array.from({ length: 11 }, (_, i) => { const f = i / 10 * (b.length - 1), k = Math.min(b.length - 2, Math.floor(f)); return Math.round((b[k] + (b[k + 1] - b[k]) * (f - k)) * 10 ** n) / 10 ** n; }); };
  return Object.fromEntries(Array.from({ length: 12 }, (_, m) => { const key = String(m + 1).padStart(2, '0'), on = d.time.flatMap((t, i) => (t.slice(5, 7) === key ? [i] : [])); return [key, { wind: steps(on.map((i) => d.wind_speed_10m_mean[i]), 1), air: steps(on.map((i) => d.temperature_2m_mean[i]), 1), wet: steps(on.map((i) => d.precipitation_sum[i]).filter((v) => v >= 0.2), 1) }]; }));
}
export function write(all) {
  const row = (o) => JSON.stringify(o).replace(/":/g, '": ').replace(/,"/g, ', "');
  writeFileSync(FILE, `{\n  "about": "What is usual at each place in each month: from the lowest of its days to the highest, in ten steps, over ten years. wind in km/h, air in °C, wet in mm (only of the days on which some fell). Open-Meteo archive; written by scripts/usual.mjs",\n  "places": {\n${Object.entries(all).map(([id, by]) => `    "${id}": {\n${Object.entries(by).map(([m, r]) => `      "${m}": ${row(r)}`).join(',\n')}\n    }`).join(',\n')}\n  }\n}\n`);
}
export const had = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')).places : {});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const places = JSON.parse(readFileSync(new URL('../src/grown/places.json', import.meta.url), 'utf8')).places, want = process.argv.slice(2), all = places.filter((p) => !want.length || want.includes(p.id)), to = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10), from = `${Number(to.slice(0, 4)) - YEARS}${to.slice(4)}`;
  for (const [i, p] of all.entries()) {
    if (i) await new Promise((d) => setTimeout(d, 200000));
    const r = await fetch(`https://archive-api.open-meteo.com/v1/archive?latitude=${p.lat}&longitude=${p.lon}&start_date=${from}&end_date=${to}&daily=temperature_2m_mean,precipitation_sum,wind_speed_10m_mean&timezone=GMT`, { signal: AbortSignal.timeout(90000) });
    if (!r.ok) { console.log(p.id.padEnd(18), 'could not be read:', r.status); continue; } write({ ...had(), [p.id]: stepsOf((await r.json()).daily) }); console.log(p.id.padEnd(18), 'done');
  }
}
