// How fast a body grows: by how good each of its days was for that.
//
// On a warm and damp day it lays more than on a cold and dry one. Water that is full of lime helps it to its bone, and sour water holds it back; and it
// grows best while the water of its own place stands high (water.ts), and on days that are warmer than is usual there. All of that comes to one number
// for a day: how many times as much it lays on it as on a usual one.
//
// So a body has days of its own. On a good day of the calendar more than one of them goes by, and on a poor one less. On each of those it lays the same,
// by the law of its kind: none of the seven has to know of this. Where its days were good it has come further by any date, with more ribs, forks and
// openings, and where they were poor it is smaller, and slower in all it does: in setting hard, in opening, in sending out a thorn. And over a season
// it hastens, and holds still. Each of its own days has the weather of the day of the calendar that it lies in; and no storm, earthquake or rain is left
// out for that, or counted twice.
//
// What can be told of it, and seen beside it, is on the day of the calendar (`told`): its labels, its chart, what comes out of it, and when.

import { ALONE } from './germ.ts';
import type { Build } from './plans.ts';
import { near, type Raw } from './raw.ts';
import { clamp, mix, type Day } from './sim.ts';
import type { Walled } from './walled.ts';

/** How many times as much as on a usual day is laid on one like that: for how warm it is in what it lives in, for how damp the air is, for how sour its water is or how full of lime, for how high the water of its place stands, and for how warm a day it is for that time of the year there */
const good = (d: Day): number => clamp(2 ** (((d.heat ?? 12) - 12) / 22), 0.45, 1.6) * mix(0.75, 1.25, d.moist ?? 0.5) * 2 ** (-0.45 * (d.acid ?? 0)) * mix(0.80, 1.20, d.own ?? 0.5) * 2 ** (0.8 * (d.warm - 0.5));
/** what is usual, of all places; how much of what sets one place apart from another counts, and within which bounds; and how much of what sets one day apart from the others */
const USUAL = 1.2, PLACE = 0.6, SLOWEST = 0.70, FASTEST = 1.22, DAY = 1.25;
/** how much a maker can move that: by so many times, at either end (hands.ts) */
const HAND = 0.36;

/** How fast it grew on each of its days, against a usual one. (Nothing grows by jerks: each day has some of the day before it, and of the next) */
export function speedOf(days: Day[], build?: Build): number[] {
  const g = days.map(good), n = g.length, mean = Math.exp(g.reduce((s, v) => s + Math.log(v), 0) / Math.max(1, n)), whole = clamp((mean / USUAL) ** PLACE, SLOWEST, FASTEST) * 2 ** (HAND * (build?.by?.fast ?? 0));
  const each = g.map((v) => clamp((v / mean) ** DAY, 0.40, 2.2)), even = each.map((v, i) => (each[Math.max(0, i - 1)] + 2 * v + each[Math.min(n - 1, i + 1)]) / 4), by = whole / (even.reduce((s, v) => s + v, 0) / Math.max(1, n)); return even.map((v) => near(v * by));
}

/** Before any of its bone is laid there is a small ball of what lives in it, and nothing else (germ.ts): so on its first morning its own clock stands somewhat before the first of that. In so many days of the calendar it has made up for it (or in that part of all of them, if there are only a few), and most of it at the beginning */
const LATE = 9, FEW = 0.6, /** (one that is made by two others is no more than a speck for so many days longer: its coming is to be seen) */ BORN = 0.6;
export interface Beat {
  /** on which of its own days the first of it is laid: it begins a little before that */ begins(first: number): void;
  /** its own days, with the weather that each of them had; and its plan, for so many of them */ days: Day[]; build: Build;
  /** how many of its own days are over at a time of the calendar; and at what time so many of them are */ on(t: number): number; back(own: number): number;
  /** what was made of its own days, said by those of the calendar */ told(raw: Raw): Raw; walled(w: Walled): Walled;
}
/** (what grows between two others has the days of the calendar, and its bone goes through so many of its own in each of them: knit.ts) */
export const evenly = (days: Day[], build: Build, pace = 1): Beat => { const told = (l: Raw['strands']) => l.map((s) => ({ ...s, at: s.at.map((v, i) => (i % 5 === 4 ? v / pace : v)) })); return { begins: () => {}, days, build, on: (t) => t * pace, back: (own) => own / pace, told: (r) => ({ ...r, strands: told(r.strands), soft: told(r.soft) }), walled: (w) => w }; };
/** into how many parts a day is cut, to know when each of its own days comes */
const PARTS = 24;
export function beatOf(days: Day[], build: Build): Beat {
  const n = days.length, speed = speedOf(days, build), at = (t: number) => { const x = clamp(t - 0.5, 0, n - 1), i = Math.min(n - 2, Math.floor(x)); return n < 2 ? speed[0] : mix(speed[i], speed[i + 1], x - i); };
  const sum = new Float64Array(n * PARTS + 1); for (let k = 0; k < n * PARTS; k++) sum[k + 1] = sum[k] + at((k + 0.5) / PARTS) / PARTS;
  // (it has whole days, and as many of them as come nearest to that)
  const many = Math.max(4, Math.round(sum[n * PARTS])), by = many / sum[n * PARTS]; for (let k = 1; k <= n * PARTS; k++) sum[k] *= by;
  const on0 = (t: number): number => { if (t <= 0) return t; if (t >= n) return many + t - n; const x = t * PARTS, k = Math.floor(x); return mix(sum[k], sum[k + 1], x - k); };
  const back0 = (own: number): number => { if (own <= 0) return own; if (own >= many) return n + own - many; let a = 0, b = n * PARTS; while (b - a > 1) { const m = (a + b) >> 1; if (sum[m] <= own) a = m; else b = m; } return (a + (own - sum[a]) / (sum[b] - sum[a])) / PARTS; };
  let late = 0; const until = Math.min(LATE, FEW * n), on = (t: number): number => on0(t) - late * clamp(1 - t / until) ** 1.5;
  const back = (own: number): number => { if (!late || own >= on0(until)) return back0(own); let a = 0, b = until; if (own <= on(0)) return 0; for (let k = 0; k < 22; k++) { const m = (a + b) / 2; if (on(m) <= own) a = m; else b = m; } return (a + b) / 2; };
  // --- which days of the calendar lie in each of its own. Of several the strongest storm counts, and all the rain; and where one is spread over some of its own, what happened on it happened on the first of these only ---
  const lie: number[][] = Array.from({ length: many }, () => []); days.forEach((_, c) => lie[clamp(Math.floor(on0(c + 0.5)), 0, many - 1)].push(c));
  const much = (d: Day) => (d.quake > 0 ? 2 : 0) + d.wind + Math.min(1.5, (d.mm ?? 0) / 10), of = lie.map((l, i) => (l.length ? l.reduce((a, c) => (much(days[c]) > much(days[a]) ? c : a)) : clamp(Math.floor(back0(i + 0.5)), 0, n - 1))), shook = lie.map((l) => l.filter((c) => days[c].quake > 0).sort((a, c) => days[c].quake - days[a].quake)[0]);
  const mine = lie.map((l, i): Day => {
    const d = days[of[i]]; if (!l.length) return { ...d, quake: 0, ...(d.mm === undefined ? {} : { mm: 0 }), ...(d.hard === undefined ? {} : { hard: 0 }) }; if (l.length === 1) return d;
    const all = l.map((c) => days[c]), storm = all.reduce((a, x) => (x.wind > a.wind ? x : a)), mean = (k: keyof Day) => near(all.reduce((s, x) => s + (x[k] ?? 0), 0) / all.length), sum_ = (k: keyof Day) => near(all.reduce((s, x) => s + (x[k] ?? 0), 0));
    return { ...d, warm: mean('warm'), flow: mean('flow'), cold: mean('cold'), wet: Math.max(...all.map((x) => x.wet)), wind: storm.wind, wx: storm.wx, wz: storm.wz, quake: Math.max(...all.map((x) => x.quake)), ...(d.moist === undefined ? {} : { moist: mean('moist') }), ...(d.own === undefined ? {} : { own: mean('own') }), ...(d.mm === undefined ? {} : { mm: sum_('mm') }), ...(d.hard === undefined ? {} : { hard: sum_('hard') }) };
  });
  // --- and back: whatever has a day on it. What is told of a day stands within the day that it is told of ---
  const every = <T extends Float32Array | number[]>(a: T, each: number, k: number): T => { const to = a.slice() as T; for (let i = k; i < to.length; i += each) to[i] = back(to[i]); return to; }, sign = (own: number, quake?: boolean): number => { const i = clamp(Math.floor(own - 0.08), 0, many - 1); return quake && shook[i] !== undefined ? shook[i]! + 0.15 : own > 0 ? clamp(back(own), of[i] + 0.1, of[i] + 1) : own; };
  const gaps = (l: Walled['outlets']): Walled['outlets'] => l.map((o) => ({ ...o, day: back(o.day), ...(o.rim ? { rim: { ...o.rim, ...(o.rim.opens === undefined ? {} : { opens: back(o.rim.opens) }) } } : {}) }));
  return {
    begins: (first) => { late = ALONE + (build.part === undefined ? 0 : BORN) - Math.min(0, first); }, days: mine, on, back, build: build.part === undefined ? build : { ...build, part: build.part * many / n },
    told: (r) => ({ ...r, strands: r.strands.map((s) => ({ ...s, at: every(s.at, 5, 4) })), soft: r.soft.map((s) => ({ ...s, at: every(s.at, 5, 4) })), hollows: r.hollows.map((h) => ({ ...h, day: back(h.day) })), panels: r.panels.map((p) => ({ ...p, day: p.day.map(back), from: back(p.from) })), line: every(r.line, 6, 5),
      thorns: r.thorns.map((t) => ({ ...t, day: sign(t.day) })), ...(r.marks ? { marks: r.marks.map((m) => ({ ...m, day: sign(m.day, m.shook) })) } : {}), ...(r.hull ? { hull: every(r.hull, 5, 4) } : {}), ...(r.gaps ? { gaps: gaps(r.gaps) } : {}), ...(r.salts ? { salts: r.salts.map((s) => ({ ...s, day: back(s.day) })) } : {}), ...(r.bare === undefined ? {} : { bare: back(r.bare) }) }),
    walled: (w) => ({ ...w, outlets: gaps(w.outlets), pores: w.pores.map(back), spines: every(w.spines, 5, 4) }),
  };
}
