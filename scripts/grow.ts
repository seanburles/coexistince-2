// Grows the bodies from their readings and writes them down, so that nobody has to wait for them: `npm run grow`, or `npm run grow 2025-06` for one.
// To be run again whenever the readings, the habit or the way they grow (src/grown/sim.ts) change. It takes some seconds for each, and always comes out the same.

import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { keep, stamp } from '../src/grown/keep.ts';
import { habitOf, MONTHS } from '../src/grown/months.ts';
import { grow, readings } from '../src/grown/sim.ts';

const at = new URL('../src/grown/', import.meta.url), only = process.argv[2];
for (const { month } of MONTHS) {
  if (only && only !== month) continue;
  const { days } = JSON.parse(readFileSync(new URL(`grand-prismatic-${month}.json`, at), 'utf8')), habit = habitOf(month), grown = grow(readings(days), habit, 24), body = keep(grown, stamp(days, habit)), file = gzipSync(body, { level: 9 });
  writeFileSync(new URL(`grand-prismatic-${month}.body`, at), file); console.log(`Grand Prismatic, ${month}: ${grown.strands.length} points, ${grown.skin.count} cells, ${(file.length / 1024).toFixed(0)} KB (${(body.length / 1024).toFixed(0)} KB as it is read)`);
}
