// Grows the bodies of the Exhibition, and the specimens, and writes them down: `npm run pairs`.
//
// Six places stand in a ring, and each meets the two beside it. For the Exhibition a whole season is read at all of them, three whole months, and
// each body is grown from its own place's days, three of them at a time, with the other one standing near: so there are twelve, two of
// every place. And each place's body is grown once more, alone, from one month: those six are specimens, with a page of their own. One more is
// grown besides them (MORE), as the Creator does it.
// All of them are looked over before anything is written: whether it is closed and in one piece, and whether its skin held.
//
// The season is one in which the water was measured at all six (`npm run water` reads that, and has to have gone before). `npm run pairs same`
// takes the days that are on file; and with names after that (`npm run pairs same blood-falls .and.`) only bodies whose name has one of these in it are
// grown anew, and the others stay as they are, if they are still grown from the same. Readings and pairs go to src/grown/pairs; the specimens to src/content/grown and public/bodies, as those do
// that are published from the Creator. It takes about two minutes, and leaves the computer some of its breath. Their pictures are not
// made here: they are taken with a browser (see *Grown bodies* in the README).
//
// One of the six that is hidden (`"hidden": true` in its file in src/content/grown) stands in no pair, and the two beside it meet instead: so the ring stays closed. It is grown
// as a specimen all the same, and comes back as soon as it is hidden no more.
//
// One of them that a maker has changed in the Creator and published stays changed: what was moved by hand on it, its name and its
// words are taken from its file, and it is grown so here, alone and for the two it meets.

import { fork } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { availableParallelism, getPriority, setPriority } from 'node:os';
import { gzipSync } from 'node:zlib';
import { bodyOf } from '../src/grown/body.ts';
import { bornOf } from '../src/grown/born.ts';
import { besideOf, fedOf, meetingOf } from '../src/grown/course.ts';
import { heldOf, lying } from '../src/grown/frame.ts';
import { gathered, gatherMonth, madeFrom, neighbour } from '../src/grown/gather.ts';
import { keep, recall, stamp } from '../src/grown/keep.ts';
import { daysMade, fromMade, habitMade, stampOf, type Made } from '../src/grown/made.ts';
import type { Row } from '../src/grown/nature.ts';
import { nameOf, placeOf, SIX } from '../src/grown/places.ts';
import { grow, type Beside, type Day, type Habit } from '../src/grown/sim.ts';
import { written } from '../src/grown/written.ts';
import { isRaw } from '../src/grown/rawbody.ts';
import { bare, loose, torn } from '../src/grown/whole.ts';
import { inspect } from '../src/export/stl.ts';
import { readDays } from '../src/signals/month.ts';

const DIR = new URL('../src/grown/pairs/', import.meta.url), FILE = new URL('pairs.json', DIR), BODIES = new URL('../public/bodies/', import.meta.url), WORDS = new URL('../src/content/grown/', import.meta.url);
/** the season of the Exhibition, how many of its days are grown together, and the month of the specimens */
const FROM = '2025-10-01', TO = '2025-12-31', EACH = 3, MONTH = '2025-12';
/** And what is grown besides the six, from a month that the Creator could be given too: an open basket out of the rain, from the place of Véspora, whose shape that was. Such a one meets one of the six, through its own month */
const MORE = [{ id: 'forest-park', month: '2026-11' }];
/** `to` is where its body is written */
interface Job { name: string; to: string; from: string; days: Day[]; habit: Habit; beside?: Beside }
interface Done { name: string; points?: number; pores?: number; wide?: number; span?: [number, number]; sound?: boolean; size?: number[]; torn?: number; bare?: number; /** of one of bars and sheets: how many plates are printed with its bone, and how many of them hang on nothing */ plates?: number; loose?: number; bytes?: number; took?: number; failed?: string }

if (process.send) {
  // --- one of those that do the growing: a body at a time ---
  process.on('message', (j: Job | 'end') => {
    if (j === 'end') process.exit(0); const t = performance.now(); let said: Done;
    try {
      // (it is looked over as it is read back out of its file, for that is the one that is seen)
      const g = grow(j.days, j.habit, 24, undefined, j.beside), kept = keep(g, j.from), body = bodyOf(recall(kept)), { pos, index } = body.print(body.last, 200, 0.8), raw = isRaw(j.habit.build), r = inspect({ getAttribute: () => ({ array: pos }), getIndex: () => ({ array: index }) } as unknown as Parameters<typeof inspect>[0], 200), file = gzipSync(kept, { level: 9 });
      const { x, y, z } = body.ball, lies = lying(body.outline, [x, y, z], body.trunk!, j.habit.build!.kind);
      writeFileSync(new URL(`${j.name}.new`, DIR), file); said = { name: j.name, points: body.came.points.length, pores: body.came.pores.length, ...lies, sound: raw ? !r.open && r.crowded < 4 : r.sound, size: r.size.map((v) => Math.round(v)), ...(raw ? { torn: 0, bare: 0, plates: r.pieces - 1, loose: loose({ pos, index }) } : { torn: torn(g), bare: bare(g) }), bytes: file.length, took: Math.round(performance.now() - t) };
    } catch (e) { said = { name: j.name, failed: e instanceof Error ? e.stack ?? e.message : String(e) }; }
    process.send!(said);
  });
  process.send('ready');
} else {
  for (const d of [DIR, BODIES, WORDS]) mkdirSync(d, { recursive: true }); const same = process.argv[2] === 'same' && existsSync(FILE), days: Record<string, Row[]> = same ? JSON.parse(readFileSync(FILE, 'utf8')).days : {};
  if (!same) { await Promise.all(SIX.map(async (id) => { days[id] = await readDays(placeOf(id)!, FROM, TO, true); })); const spans = new Set(SIX.map((id) => `${days[id][0].date} to ${days[id].at(-1)!.date}, ${days[id].length} days`)); if (spans.size > 1) throw new Error(`Their days are not the same: ${[...spans].join('; ')}`); console.log([...spans][0]); }

  // (what is in the file of each already: what its maker has moved, and its words)
  const had = Object.fromEntries([...SIX, ...MORE.map((m) => m.id)].map((id) => { const f = new URL(`${id}.json`, WORDS); return [id, existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}]; })), hands = (id: string) => (had[id].kind ? { hands: had[id].hands ?? {}, tint: had[id].tint ?? {} } : { hands: {}, tint: {} });
  const read = Object.fromEntries(SIX.map((id) => [id, gathered(id, days[id])])), madeOf = (id: string): Made => { const g = read[id]; if (!g.measured) throw new Error(`${id}: what its water did in these days is not known. (npm run water)`); days[id] = g.days; return { ...madeFrom(g), ...hands(id), each: EACH }; };
  const ring = SIX.filter((id) => !had[id].hidden), pairs = ring.map((id, i) => [id, ring[(i + 1) % ring.length]] as const).slice(0, ring.length > 2 ? undefined : ring.length - 1), jobs: Job[] = [], kept: { a: string; b: string; bodies: { file: string; from: string }[]; child?: { file: string; from: string } }[] = [];
  for (const [a, b] of pairs) {
    const made = [a, b].map(madeOf) as [Made, Made], grown = made.map(daysMade), { course, deeds } = meetingOf(grown[0], grown[1], [made[0].ph, made[1].ph]), born = bornOf(made, deeds), bodies = [a, b].map((id, i) => {
      const held = heldOf(made[i].kind!, i === 0), habit = habitMade(made[i], held), beside = besideOf(course, held, i === 0, fedOf(deeds, i as 0 | 1, course.length)), name = `${id}.with.${i ? a : b}`, from = stamp([grown[i], beside], habit); jobs.push({ name, to: new URL(`${name}.body`, DIR).href, from, days: grown[i], habit, beside }); return { file: name, from };
    });
    // (and the new one, if they make one)
    const child = born && { file: `${a}.and.${b}`, from: stamp(born.grow.days, born.grow.habit) }; if (child) jobs.push({ name: child.file, to: new URL(`${child.file}.body`, DIR).href, from: child.from, ...born.grow });
    kept.push({ a, b, bodies, ...(child ? { child } : {}) }); console.log(`${a} and ${b}`.padEnd(36), course.map((t) => ({ attract: '●', hesitate: '·', repel: '○' })[t.be]).join(''), deeds.map((d) => `${d.does} ${d.from + 1}-${d.to}${d.does === 'gives' ? ` (${[a, b][d.who]})` : d.does === 'makes' ? ` (${born!.kind}, wall of ${born!.wall})` : ''}`).join(', '));
  }
  const six = SIX.map((id) => { const made: Made = { ...madeFrom(gathered(id, days[id].filter((r) => r.date.startsWith(MONTH))), had[id].kind ? had[id].other ?? 0 : 0), ...hands(id) }, from = stampOf(made); jobs.push({ name: id, to: new URL(`${id}.body`, BODIES).href, from, ...fromMade(made).grow }); return { id, made, from }; });
  const more = await Promise.all(MORE.map(async ({ id, month }) => {
    const on = same && had[id].days, made: Made = { ...madeFrom(on ? gathered(id, had[id].days) : await gatherMonth(id, month), had[id].other ?? 0), ...hands(id) }, { from: _f, ...met } = on && had[id].beside ? had[id].beside : await neighbour(made), from = stampOf(made); jobs.push({ name: id, to: new URL(`${id}.body`, BODIES).href, from, ...fromMade(made).grow });
    // (and the one that it meets, which feels it from its first day on: so that both can be seen at once)
    const other: Made = { ...met, other: 0, hands: {}, tint: {} }, [mine, its] = [made, other].map(daysMade), { course, deeds } = meetingOf(mine, its, [made.ph, other.ph]), held = heldOf(other.kind!, false), habit = habitMade(other, held), beside = besideOf(course, held, false, fedOf(deeds, 1, course.length)), with_ = stamp([its, beside], habit);
    jobs.push({ name: `${id}.beside`, to: new URL(`${id}.beside.body`, BODIES).href, from: with_, days: its, habit, beside }); console.log(`${id} and ${met.place}`.padEnd(36), course.map((t) => ({ attract: '●', hesitate: '·', repel: '○' })[t.be]).join(''), deeds.map((d) => `${d.does} ${d.from + 1}-${d.to}`).join(', '));
    return { id, made, from, beside: { ...met, from: with_ } };
  }));
  // (those that can stay: of each of them it is known what it was grown from)
  const only = process.argv.slice(3), was = new Map<string, string>([...(existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')).pairs as typeof kept).flatMap((p) => [...p.bodies, ...(p.child ? [p.child] : [])]).map((o) => [o.file, o.from] as const) : []), ...Object.keys(had).flatMap((id) => [[id, had[id].from as string], [`${id}.beside`, had[id].beside?.from as string]] as const)]);
  const stays = new Set(only.length ? jobs.filter((j) => !only.some((w) => j.name.includes(w)) && was.get(j.name) === j.from && existsSync(new URL(j.to))).map((j) => j.name) : []); if (only.length) { console.log(`${stays.size} stay as they are`); for (let i = jobs.length - 1; i >= 0; i--) if (stays.has(jobs[i].name)) jobs.splice(i, 1); }
  const out: Done[] = await new Promise((done) => {
    const got: Done[] = []; if (!jobs.length) done(got); let next = 0, live = 0; const hand = (p: ReturnType<typeof fork>) => { if (next < jobs.length) p.send(jobs[next++]); else { p.send('end'); if (--live === 0) done(got); } };
    for (let i = 0; i < Math.min(jobs.length, Math.max(1, availableParallelism() - 3)); i++) { live++; const p = fork(new URL(import.meta.url), { execArgv: ['--no-warnings'] }); setPriority(p.pid!, Math.max(8, getPriority())); p.on('message', (m: Done | 'ready') => { if (m !== 'ready') { got.push(m); console.log(m.name.padEnd(32), m.failed ?? `${m.points} arms, ${m.pores} pores, ${m.sound ? (m.plates ? `closed, and its ${m.plates} sheets or crystals too` : 'closed and in one piece') : 'NOT CLOSED OR NOT IN ONE PIECE'}, ${m.torn || m.bare ? `${m.torn} CELLS TORN, ${m.bare} ARMS BARE` : m.loose ? `${m.loose} SHEETS HANG ON NOTHING` : 'whole'}, ${m.size!.join(' × ')} mm, ${Math.round(m.bytes! / 1024)} KB, ${(m.took! / 1000).toFixed(1)} s`); } hand(p); }); }
  });
  const bad = out.filter((o) => o.failed || !o.sound || o.torn || o.bare || o.loose); if (bad.length) { for (const f of readdirSync(DIR)) if (f.endsWith('.new')) unlinkSync(new URL(f, DIR)); console.error(`${bad.length} of them did not come out whole, and nothing was written.`); process.exit(1); }
  const files = new Set([...jobs.map((j) => j.to), ...[...stays].map((n) => new URL(`${n}.body`, DIR).href)]); for (const f of readdirSync(DIR)) if (f.endsWith('.body') && !files.has(new URL(f, DIR).href)) unlinkSync(new URL(f, DIR));
  for (const j of jobs) { writeFileSync(new URL(j.to), readFileSync(new URL(`${j.name}.new`, DIR))); unlinkSync(new URL(`${j.name}.new`, DIR)); }
  const row = (o: object) => JSON.stringify(o).replace(/":/g, '": ').replace(/,"/g, ', "');
  const whole = (id: string) => { const { place: _p, days: _d, each: _e, ...made } = madeOf(id); return row({ name: had[id].name ?? nameOf(id), ...made }); };
  writeFileSync(FILE, `{\n  "about": "One row to a day at each place. Weather, waves and rivers: Open-Meteo, modelled. The river by Grand Prismatic: USGS gauge ${placeOf('grand-prismatic')!.gauge}, measured. own: what the water did where that is measured (src/grown/own.json). Earthquakes: USGS catalogue, within 300 km. Written by scripts/pairs.ts.",\n  "each": ${EACH},\n  "pairs": [\n${kept.map((p) => `    ${row(p)}`).join(',\n')}\n  ],\n  "made": {\n${SIX.map((id) => `    "${id}": ${whole(id)}`).join(',\n')}\n  },\n  "days": {\n${SIX.map((id) => `    "${id}": [\n${days[id].map((r) => `      ${row(r)}`).join(',\n')}\n    ]`).join(',\n')}\n  }\n}\n`);
  [...six.map((s) => ({ ...s, beside: undefined })), ...more].forEach(({ id, made, from, beside }, i) => {
    const h = had[id], o = out.find((d) => d.name === id) ?? h, { place: _p, days: rows, hands: _h, tint: _t, other, ...lies } = made;
    writeFileSync(new URL(`${id}.json`, WORDS), written({ name: h.name ?? nameOf(id), order: i < SIX.length ? i + 1 : h.order ?? i + 1, hidden: h.hidden || undefined, line: h.line, maker: h.maker, draft: h.draft, place: id, other, ...lies, hands: made.hands, tint: made.tint, from, points: o.points!, pores: o.pores!, wide: o.wide!, span: o.span!, beside, days: rows }));
  });
  console.log(`${jobs.length} bodies, ${(out.reduce((s, o) => s + o.bytes!, 0) / 1048576).toFixed(1)} MB in all`);
}
