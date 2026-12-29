// Grows the bodies of the Exhibition and writes them down: `npm run pairs`.
//
// Mot's five places stand in a ring, and each meets the two beside it. The last 31 days are read at all five (`npm run pairs same`
// takes the days that are on file), and each body is grown from its own place's days, with the other one standing near: so there are
// ten, two of every place. And each place's body is grown once more, alone: those five are specimens, with a page of their own.
// All of them are looked over before anything is written: whether it is closed and in one piece, and whether its skin held.
//
// Readings and pairs go to src/grown/pairs; the five to src/content/grown and public/bodies, as those do that are published from the
// Creator. It takes about a minute, and leaves the computer some of its breath. The pictures of the five are not made here: after a
// new month they are taken again with a browser (see *Grown bodies* in the README).
//
// One of the five that a maker has changed in the Creator and published stays changed: what was moved by hand on it, its name and its
// words are taken from its file, and it is grown so here, alone and for the two it meets.

import { fork } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { availableParallelism, setPriority } from 'node:os';
import { gzipSync } from 'node:zlib';
import { bodyOf } from '../src/grown/body.ts';
import { besideOf, courseOf } from '../src/grown/course.ts';
import { FIRST, framed, sideOf } from '../src/grown/frame.ts';
import { keep, stamp } from '../src/grown/keep.ts';
import { fromMade, habitMade, stampOf, type Made } from '../src/grown/made.ts';
import { daysOf, type Row } from '../src/grown/nature.ts';
import { drives, FIVE, nameOf, placeOf } from '../src/grown/places.ts';
import { grow, type Beside, type Day, type Habit } from '../src/grown/sim.ts';
import { written } from '../src/grown/written.ts';
import { inspect } from '../src/export/stl.ts';
import { readMonth } from '../src/signals/month.ts';

const DIR = new URL('../src/grown/pairs/', import.meta.url), FILE = new URL('pairs.json', DIR), BODIES = new URL('../public/bodies/', import.meta.url), WORDS = new URL('../src/content/grown/', import.meta.url), SIDE = 290;
/** `to` is where its body is written */
interface Job { name: string; to: string; from: string; days: Day[]; habit: Habit; beside?: Beside }
interface Done { name: string; points?: number; pores?: number; wide?: number; sound?: boolean; size?: number[]; torn?: number; bytes?: number; took?: number; failed?: string }

/** how many cells were torn far wider than the rest: there should be none */
function torn(g: ReturnType<typeof grow>): number {
  const { x, ring, count, dead } = g.skin, all: number[] = [];
  for (let v = 0; v < count; v++) if (!dead[v]) { const R = ring[v], o = v * 3; let s = 0; for (let k = 0; k < R.length; k++) { const a = R[k] * 3, b = R[(k + 1) % R.length] * 3, p = [0, 1, 2].map((c) => x[a + c] - x[o + c]), q = [0, 1, 2].map((c) => x[b + c] - x[o + c]); s += Math.hypot(p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]); } all.push(s / 6); }
  all.sort((a, b) => a - b); const most = Math.max(40 * all[all.length >> 1], 0.02); return all.filter((v) => v > most).length;
}

if (process.send) {
  // --- one of those that do the growing: a body at a time ---
  process.on('message', (j: Job | 'end') => {
    if (j === 'end') process.exit(0); const t = performance.now(); let said: Done;
    try {
      const g = grow(j.days, j.habit, 24, undefined, j.beside), body = bodyOf(g), { pos, index } = body.print(body.last, 200, 0.8), r = inspect({ getAttribute: () => ({ array: pos }), getIndex: () => ({ array: index }) } as unknown as Parameters<typeof inspect>[0], 200), file = gzipSync(keep(g, j.from), { level: 9 });
      const { side, up } = sideOf(FIRST.turn, FIRST.rise, FIRST.lean), { x, y, z } = body.ball;
      writeFileSync(new URL(`${j.name}.new`, DIR), file); said = { name: j.name, points: g.strands.length, pores: body.came.pores.length, wide: Number(framed(body.outline, [x, y, z], side, up, FIRST.fov, FIRST.fill).wide.toFixed(3)), sound: r.sound, size: r.size.map((v) => Math.round(v)), torn: torn(g), bytes: file.length, took: Math.round(performance.now() - t) };
    } catch (e) { said = { name: j.name, failed: e instanceof Error ? e.stack ?? e.message : String(e) }; }
    process.send!(said);
  });
  process.send('ready');
} else {
  for (const d of [DIR, BODIES, WORDS]) mkdirSync(d, { recursive: true }); const same = process.argv[2] === 'same' && existsSync(FILE), days: Record<string, Row[]> = same ? JSON.parse(readFileSync(FILE, 'utf8')).days : {};
  if (!same) { const all = await Promise.all(FIVE.map((id) => readMonth(placeOf(id)!, { sure: true }))), to = all.map((r) => r.at(-1)!.date).sort()[0]; await Promise.all(FIVE.map(async (id, i) => { days[id] = all[i].at(-1)!.date === to ? all[i] : await readMonth(placeOf(id)!, { to, sure: true }); })); const spans = new Set(FIVE.map((id) => `${days[id][0].date} to ${days[id].at(-1)!.date}, ${days[id].length} days`)); if (spans.size > 1) throw new Error(`Their months are not the same: ${[...spans].join('; ')}`); console.log([...spans][0]); }
  // (what drives a place, and what warms it, has to be known on every day)
  for (const id of FIVE) { const p = placeOf(id)!, gone = days[id].filter((r) => drives(p).of(r) == null || r.ground == null); if (gone.length) throw new Error(`${id}: ${drives(p).name.toLowerCase()} or warmth is missing on ${gone.map((r) => r.date).join(', ')}`); }

  // (what is in the file of each already: what its maker has moved, and its words)
  const had = Object.fromEntries(FIVE.map((id) => { const f = new URL(`${id}.json`, WORDS); return [id, existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}]; })), madeOf = (id: string): Made => ({ place: id, other: had[id].other ?? 0, days: days[id], hands: had[id].hands ?? {}, tint: had[id].tint ?? {} });
  const pairs = FIVE.map((id, i) => [id, FIVE[(i + 1) % FIVE.length]] as const), jobs: Job[] = [], kept: { a: string; b: string; bodies: { file: string; from: string }[] }[] = [];
  for (const [a, b] of pairs) {
    const read = [a, b].map((id) => daysOf(days[id], placeOf(id)!.year)), course = courseOf(read[0], read[1]), bodies = [a, b].map((id, i) => {
      const habit = habitMade(madeOf(id)), beside = besideOf(course, SIDE, i === 0), name = `${id}.with.${i ? a : b}`, from = stamp([days[id], beside], habit); jobs.push({ name, to: new URL(`${name}.body`, DIR).href, from, days: read[i], habit, beside }); return { file: name, from };
    });
    kept.push({ a, b, bodies }); console.log(`${a} and ${b}`.padEnd(32), course.map((t) => ({ attract: '●', hesitate: '·', repel: '○' })[t.be]).join(''));
  }
  const five = FIVE.map((id) => { const made = madeOf(id), from = stampOf(made); jobs.push({ name: id, to: new URL(`${id}.body`, BODIES).href, from, ...fromMade(made).grow }); return { id, made, from }; });
  const out: Done[] = await new Promise((done) => {
    const got: Done[] = []; let next = 0, live = 0; const hand = (p: ReturnType<typeof fork>) => { if (next < jobs.length) p.send(jobs[next++]); else { p.send('end'); if (--live === 0) done(got); } };
    for (let i = 0; i < Math.min(jobs.length, Math.max(1, availableParallelism() - 3)); i++) { live++; const p = fork(new URL(import.meta.url), { execArgv: ['--no-warnings'] }); setPriority(p.pid!, 8); p.on('message', (m: Done | 'ready') => { if (m !== 'ready') { got.push(m); console.log(m.name.padEnd(32), m.failed ?? `${m.points} points, ${m.pores} pores, ${m.sound ? 'closed and in one piece' : 'NOT CLOSED OR NOT IN ONE PIECE'}, ${m.torn ? `${m.torn} CELLS TORN` : 'whole'}, ${m.size!.join(' × ')} mm, ${Math.round(m.bytes! / 1024)} KB, ${(m.took! / 1000).toFixed(1)} s`); } hand(p); }); }
  });
  const bad = out.filter((o) => o.failed || !o.sound || o.torn); if (bad.length) { for (const f of readdirSync(DIR)) if (f.endsWith('.new')) unlinkSync(new URL(f, DIR)); console.error(`${bad.length} of them did not come out whole, and nothing was written.`); process.exit(1); }
  const files = new Set(jobs.map((j) => j.to)); for (const f of readdirSync(DIR)) if (f.endsWith('.body') && !files.has(new URL(f, DIR).href)) unlinkSync(new URL(f, DIR));
  for (const j of jobs) { writeFileSync(new URL(j.to), readFileSync(new URL(`${j.name}.new`, DIR))); unlinkSync(new URL(`${j.name}.new`, DIR)); }
  const row = (o: object) => JSON.stringify(o).replace(/":/g, '": ').replace(/,"/g, ', "');
  writeFileSync(FILE, `{\n  "about": "One row to a day at each place. Weather, waves and rivers: Open-Meteo, modelled. The river by Grand Prismatic: USGS gauge ${placeOf('grand-prismatic')!.gauge}, measured. Earthquakes: USGS catalogue, within 300 km. Written by scripts/pairs.ts.",\n  "side": ${SIDE},\n  "pairs": [\n${kept.map((p) => `    ${row(p)}`).join(',\n')}\n  ],\n  "made": {\n${five.map(({ id, made: { other, hands, tint }, from }) => `    "${id}": ${row({ name: had[id].name ?? nameOf(id), other, hands, tint, from })}`).join(',\n')}\n  },\n  "days": {\n${FIVE.map((id) => `    "${id}": [\n${days[id].map((r) => `      ${row(r)}`).join(',\n')}\n    ]`).join(',\n')}\n  }\n}\n`);
  five.forEach(({ id, made, from }, i) => {
    const h = had[id], o = out.find((d) => d.name === id)!;
    writeFileSync(new URL(`${id}.json`, WORDS), written({ name: h.name ?? nameOf(id), order: h.order ?? i + 1, hidden: h.hidden || undefined, line: h.line, maker: h.maker, draft: h.draft, place: id, other: made.other, hands: made.hands, tint: made.tint, from, points: o.points!, pores: o.pores!, wide: o.wide!, days: made.days }));
  });
  console.log(`${jobs.length} bodies, ${(out.reduce((s, o) => s + o.bytes!, 0) / 1048576).toFixed(1)} MB in all`);
}
