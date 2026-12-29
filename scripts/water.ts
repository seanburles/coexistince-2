// Writes down what the water did at the places where that is measured: `npm run water`.
//
// The bodies of those places take their outline from it (src/grown/laid.ts). It is read from 2025 up to yesterday, from those who measure it
// (src/signals/water.ts), and written to src/grown/own.json: a line to each month, a number to each day, and null where nothing was
// measured. What could not be read just now stays as it was there. The areas at Dallol and at Blood Falls are not asked for here: they were
// measured in the pictures of a satellite, month by month, and are kept in that file as they are.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { negro, saltLake, seafloor, type Levels } from '../src/signals/water.ts';

type Kept = Record<string, Record<string, (number | null)[]>>;
const FILE = new URL('../src/grown/own.json', import.meta.url), had: { days: Kept; months: Record<string, Record<string, object>> } = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : { days: {}, months: {} };
const FROM = process.argv[2] ?? '2025-01-01', TO = new Date(Date.now() - 864e5).toISOString().slice(0, 10), long = (m: string) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).getUTCDate();
const ALL: [string, () => Promise<Levels>][] = [['axial.ashes', () => seafloor('ashes', FROM, TO)], ['axial.caldera', () => seafloor('caldera', FROM, TO)], ['manaus', () => negro(FROM, TO)], ['great-salt-lake', () => saltLake(FROM, TO)]];
await Promise.all(ALL.map(async ([key, read]) => {
  try {
    const got = await read(), by = (had.days[key] ??= {}); for (const [d, v] of got) { const m = d.slice(0, 7); (by[m] ??= Array(long(m)).fill(null))[Number(d.slice(8)) - 1] = v; }
    had.days[key] = Object.fromEntries(Object.entries(by).sort(([a], [b]) => (a < b ? -1 : 1))); console.log(key.padEnd(18), `${got.size} days read, up to ${[...got.keys()].sort().at(-1)}`);
  } catch (e) { console.log(key.padEnd(18), 'could not be read just now:', (e as Error).message); }
}));
const row = (o: unknown) => JSON.stringify(o).replace(/":/g, '": ').replace(/,"/g, ', "').replace(/,(?=[-\d[n])/g, ', '), lines = (o: Record<string, Record<string, unknown>>) => Object.entries(o).map(([k, by]) => `    "${k}": {\n${Object.entries(by).map(([m, r]) => `      "${m}": ${row(r)}`).join(',\n')}\n    }`).join(',\n');
const ABOUT = 'What the water did where that is measured. days: a line to each month, a number to each day. axial: how deep the sea floor lies, in m, by two sensors of the Ocean Observatories Initiative. manaus: how high the Rio Negro stands, in m, by the gauge of the Agência Nacional de Águas. great-salt-lake: how high the lake stands at Saltair, in m above the sea, by the USGS. Written by scripts/water.ts. months: areas in m², measured in as many pictures of Sentinel-2; of the pools at Dallol each with how far it lies from north to south and from west to east, in m, and how large it is';
writeFileSync(FILE, `{\n  "about": ${JSON.stringify(ABOUT)},\n  "days": {\n${lines(had.days)}\n  },\n  "months": {\n${lines(had.months)}\n  }\n}\n`);
