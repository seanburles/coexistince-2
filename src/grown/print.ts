// The skeleton of a grown body as it is to be printed: the same net, with no thread finer than a printer can hold.
//
// It is one closed surface as it was grown, so there is nothing to mend. All that is done to it is that its finest threads,
// and the plates and struts of its second wall, are given the least thickness asked for, at the size asked for; and that a
// pore too small to stay open at that is filled, and so are the fine holes through its junctions. The free spikes of the
// second wall are left out: they are shorter than they would have to be thick, and would only snap off.
// Only the skeleton: what lives in it is soft.

import { dayOf, lifeOf, poser } from './life.ts';
import { netOf, type Net } from './net.ts';
import { isRaw, rawSkeleton } from './rawbody.ts';
import { rounded, shapeOf } from './shape.ts';
import type { Grown } from './sim.ts';

export interface Print { pos: Float32Array; index: Uint32Array; /** how many of its pores are open, and how many were as it was grown */ open: number; were: number; /** how many of its threads had to be made stouter, of how many */ stouter: number; threads: number; /** what is printed with its bone as closed pieces that go into it: its sheets, and the flakes of salt on it; and how many pieces that comes to. (`both`: it is two that have grown together, so there is the other one, and the net between them, besides) */ set?: { sheets: number; salt: number; parts: number; both?: boolean } }

/** `mm` is how long its longest side is to be, and `least` the thinnest a thread may be, both in millimetres. */
export function printOf(net: Net, mm: number, least: number): Print {
  const lo = [9, 9, 9], hi = [-9, -9, -9], see = (v: number, c: number) => { lo[c] = Math.min(lo[c], v); hi[c] = Math.max(hi[c], v); };
  net.J.forEach((v, o) => see(v, o % 3)); for (const way of net.needles.values()) way.forEach((v, o) => see(v, o % 3));
  // (half the least thickness, in the body's own measure; a thread is drawn a tenth narrower at its middle than its number says)
  const size = Math.max(...hi.map((v, c) => v - lo[c])), half = least / 2 * size / mm, to = half / 0.9, thick: Net = { ...net, wide: net.wide.map((v) => Math.max(v, to)), deep: net.deep.map((v) => Math.max(v, half)), tidy: true, least: half, shut: net.shut.slice(), fill: net.fill.slice(), pin: new Uint8Array(net.junctions), inner: { ...net.inner, way: net.inner.way.map((w) => (w === 1 ? 1 : 0)) } };
  let open = 0, were = 0, stouter = 0, threads = 0; for (let e = 0; e < net.threads; e++) if (!net.gone[e]) { threads++; if (net.wide[e] < to) stouter++; }
  for (let i = 0; i < net.cells.length; i++) {
    if (net.shut[i]) continue; if (net.fill[i] > 0.9) { thick.shut[i] = 1; thick.fill[i] = 0; continue; } were++;
    // (the widest round hole that is left of it once its walls are that stout: under half a millimetre across it would only fill up with powder or resin)
    if (!net.walls[i].some((s) => net.gone[s < 0 ? -s - 1 : s]) && clear(thick, i) * (1 - 0.7 * net.fill[i]) * mm / size < 0.25) thick.shut[i] = 1; else open++;
  }
  const shape = shapeOf(thick), pos = new Float32Array(shape.corners * 3), kind = new Float32Array(shape.corners * 4), r = rounded(shape), out = new Float32Array(r.corners * 3); shape.place(thick, pos, kind); r.place(pos, kind, out, new Float32Array(r.corners * 4));
  return { pos: out, index: r.index, open, were, stouter, threads };
}

/** the same of a body as it stands on its last day. Nothing is worked out of what lives in it, so this takes a few seconds only */
export const skeletonOf = (g: Grown, mm: number, least: number): Print => { if (isRaw(g.build)) return rawSkeleton(g, mm, least); const net = netOf(g), life = lifeOf(g, net); return printOf(dayOf(g, net, poser(g, net, life)(life.days[life.days.length - 1])), mm, least); };

/** how wide a round hole goes through a pore between its walls: half its width, or less than nothing where the walls meet */
function clear({ J, Jn, M, wide, loop, walls }: Net, i: number): number {
  const js = loop[i], n = js.length, c = [0, 0, 0], up = [0, 0, 0]; for (const j of js) for (let k = 0; k < 3; k++) { c[k] += J[j * 3 + k] / n; up[k] += Jn[j * 3 + k]; }
  const l = Math.hypot(up[0], up[1], up[2]) || 1, [a, b, d] = up.map((v) => v / l), s = Math.abs(a) < 0.8 ? [0, -d, b] : [d, 0, -a], sl = Math.hypot(s[0], s[1], s[2]), u = s.map((v) => v / sl), v = [b * u[2] - d * u[1], d * u[0] - a * u[2], a * u[1] - b * u[0]];
  // (its walls as lines in the plane of the pore, each from the junction before it, by its middle, to its own)
  const line: number[][] = [], flat = (P: Float32Array | Float64Array | number[], q: number) => { const x = P[q * 3] - c[0], y = P[q * 3 + 1] - c[1], z = P[q * 3 + 2] - c[2]; return [x * u[0] + y * u[1] + z * u[2], x * v[0] + y * v[1] + z * v[2]]; };
  for (let k = 0; k < n; k++) { const w = walls[i][k], e = w < 0 ? -w - 1 : w, m = flat(M, e); line.push([...flat(J, js[(k + n - 1) % n]), ...m, wide[e]], [...m, ...flat(J, js[k]), wide[e]]); }
  const near = (x: number, y: number) => { let best = 9, nx = 0, ny = 0; for (const [ax, ay, bx, by, w] of line) { const ex = bx - ax, ey = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1))), dx = x - ax - ex * t, dy = y - ay - ey * t, r = Math.hypot(dx, dy), free = r - w; if (free < best) { best = free; nx = dx / (r || 1); ny = dy / (r || 1); } } return [best, nx, ny]; };
  // (from its middle, away from whichever wall is nearest, by smaller and smaller steps)
  let x = 0, y = 0, most = -9, step = 0; for (const [ax, ay] of line) step = Math.max(step, Math.hypot(ax, ay)); step *= 0.25;
  for (let k = 0; k < 60; k++) { const [free, nx, ny] = near(x, y); most = Math.max(most, free); x += nx * step; y += ny * step; step *= 0.93; }
  return most;
}
