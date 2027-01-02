// What the wall of a body is like that is grown along a trunk: how thick it is, where it is a closed shell, and what stands up from it. (Kept from before:
// see laid.ts. The walls of the bodies that the site shows are laid by walled.ts.)
//
// Each way of growing has a wall of its own. A shell that winds has a crust of salt: flat plates, a row of them for each day that its shore
// drew back, and the further it moved on that day the further they stand off.
// A pod is made of bands that lie over one another, and the colder it was the closer they follow. A shield is a crust in plates, and light
// comes through the cracks between them. Rooms are sieves, with small round pores all over. A stem is fluted along its length. A mantle is lace,
// and a basket is open.
//
// How a body grows and what its wall is like are two different things. One that two others have made together grows as the one of them does,
// and has the wall of the other: a shell that winds, with the sieve of a row of rooms; a round shield in bands.

import { SHELLS, type Laid } from './laid.ts';
import { chance as dealt, clamp, mix, ownWander, smooth, type Day } from './sim.ts';
import type { Build } from './plans.ts';
import { alongWall, SLICE, spot, sunk, type Trunk } from './trunk.ts';

/** The way that dried ground cracks: into plates, no two alike. How far a place is from the nearest crack, as a part of how large a plate is */
function cracked(x: number, y: number, z: number, lot: number): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = 9, b = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const r = dealt(((X + i) * 73856093) ^ ((Y + j) * 19349663) ^ ((Z + k) * 83492791) ^ (lot * 7919)), d = Math.hypot(X + i + r() - x, Y + j + r() - y, Z + k + r() - z); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a;
}

export interface Wall {
  /** how thick it is at a place, from clear lace to a closed plate */ coat(x: number, y: number, z: number): number;
  /** how likely a pore there is shut from the first: only a shell has such */ shut(x: number, y: number, z: number): number;
  /** The lines that growing left in it, by how many of them there are up to a place. A shell has some for every day, that follow its edge. In a plate of salt they run round inside its rim, as in a crystal that has grown from its edges */ lines(x: number, y: number, z: number): number;
  /** on which piece of it a place lies: a plate of salt, or a band of a pod. Where two of these meet there is a step (less than nothing where there are no pieces) */ piece(x: number, y: number, z: number): number;
  /** how far what lies there stands up from the wall, and which way: x, y, z of that go to `to`. What is part of a step is drawn onto the edge between its own piece and the other one: so that runs straight, and not from corner to corner of the cells there. It gives back the day it rises on, or less than nothing where nothing stands up */ raise(x: number, y: number, z: number, to: Float32Array | number[], own?: number, other?: number): number;
}

/** A crust of salt. How long a row of its plates is at the least, for how broad the shell is there; how many times as broad as long a plate is; how steeply it stands off on a day when nothing moved, how much more for how far its water moved, and
 *  the steepest there is; how many of them have come loose, and how much further those stand off; and how far to the side one can lean */
const SALT = { long: 0.52, broad: 1.22, least: 0.20, more: 1.5, most: 0.56, loose: 0.15, further: 1.75, leans: 0.17 };
/** a plate of it: a place on the wall, the way out there, the way its face looks, a place on that face; the day it was laid on, how long it is, and how milky */
interface Flake { p: number[]; f: number[]; q: number[]; day: number; long: number; milk: number }
/** how high the edge of a band stands, for how broad the pod is; and how far it reaches back over the one before it, for how high it stands */
const BAND = { high: 0.150, over: 0.60 };
/** how many lines a shell has for each of its days, and how far apart those in a plate of salt are */
const LINES = 6, RIMS = 0.0115;
/** how high a plate stands over its cracks */
const PLATE = 0.034;
/** how many flutes a stem has, and how high they stand for how broad it is */
const FLUTES = 7, FLUTE = 0.20;

export function wallOf(T: Trunk, days: Day[], b: Build, bone = 1): Wall {
  const kind: Laid = b.wall ?? b.kind, shell = SHELLS.has(kind), wander = ownWander(b.lot), lot = b.lot ?? 0, n = T.length / SLICE, nd = days.length, day = (t: number) => days[Math.min(nd - 1, Math.max(0, Math.floor(t)))], out = [0, 0, 0, 0], F = { day: 0, u: 0, v: 0, w: 0, h: 0, at: 0, fin: 0, past: 0, a: [0, 0, 0], e: [0, 0, 0], n: [0, 0, 0] };
  /** where a place lies on it: its day, how far out to the side and how far up it lies there for how broad and how high that is */
  const find = (x: number, y: number, z: number) => { const s = spot(T, x, y, z); F.day = s.day; F.u = s.side / s.w; F.v = s.up / s.h; F.w = s.w; F.h = s.h; F.at = s.at; F.fin = s.fin; F.past = s.past; for (let c = 0; c < 3; c++) { F.a[c] = s.a[c]; F.e[c] = s.e[c]; F.n[c] = s.n[c]; } return F; };
  // (how far its water moved on each day, against the day before)
  const moved = days.map((d, i) => Math.abs((d.own ?? 0.5) - (days[i - 1]?.own ?? d.own ?? 0.5)));
  /** where a rib is highest, and how it falls off from there: slowly behind it, and at once before it, as a ledge does that water has left */
  const crest = (d: number) => { const f = d - Math.floor(d), q = f < 0.64 ? f / 0.64 : (1 - f) / 0.36; return smooth(0, 1, q) ** 1.35; };
  // (the bands of a pod: on which day each begins. The colder it is, the sooner the next one)
  const bands = [0]; if (kind === 'slit') { let t = 0; while (t < nd) { t += mix(4.4, 2.9, clamp(day(t).cold)); bands.push(t); } }
  const band = (d: number) => { let i = 0; while (i + 1 < bands.length && bands[i + 1] <= d) i++; const end = bands[i + 1] ?? nd; return clamp((d - bands[i]) / Math.max(0.5, end - bands[i])); };
  /** how far the trunk goes in a day, about one of its slices */
  const pace = (at: number) => { const i = Math.max(0, Math.min(n - 1, Math.round(at)) - 6) * SLICE, j = Math.min(n - 1, Math.round(at) + 6) * SLICE; return Math.hypot(T[j] - T[i], T[j + 1] - T[i + 1], T[j + 2] - T[i + 2]) / Math.max(0.05, T[j + 5] - T[i + 5]); };
  /** (they are bowed, as the tail plates of a woodlouse are) */
  const bowed = (f: typeof F) => clamp(f.day + 0.9 * f.u * f.u - 0.35, 0, nd), banded = (f: typeof F) => band(bowed(f));
  const plate = (x: number, y: number, z: number) => { const bend = 0.10, X = x + bend * (wander(x * 3, y * 3, z * 3, 421) - 0.5), Y = y + bend * (wander(x * 3, y * 3, z * 3, 431) - 0.5); return cracked(X * 3.3, Y * 2.2, z * 3.3, lot); };
  // (The crust: where each of its plates lies. A row is as long as the shell has gone on in a day or, where that is too little for a plate, in a few; and each row stands between those of the one before it, as bricks do)
  const flakes: Flake[] = []; if (kind === 'ledges' && n > 2) {
    const rnd = dealt(lot * 131 + 57), t3 = [0, 0, 0], on = (d: number, a: number) => { let i = 0, j = n - 1; while (j - i > 1) { const m = (i + j) >> 1; if (T[m * SLICE + 5] <= d) i = m; else j = m; } const o = i * SLICE, q = j * SLICE, k = clamp((d - T[o + 5]) / (T[q + 5] - T[o + 5] || 1)), c = [0, 1, 2].map((v) => mix(T[o + v], T[q + v], k)), s = spot(T, c[0], c[1], c[2]), w = s.w, h = Math.cos(a) < 0 ? s.h * T.belly : s.h, p = c.map((v, x) => v + s.e[x] * Math.sin(a) * w + s.n[x] * Math.cos(a) * h), out = [0, 1, 2].map((x) => s.e[x] * Math.sin(a) / w + s.n[x] * Math.cos(a) / h); alongWall(spot(T, p[0], p[1], p[2]), t3); const u = out[0] * t3[0] + out[1] * t3[1] + out[2] * t3[2], l = Math.hypot(...out.map((v, x) => v - u * t3[x])) || 1; return { p, t: t3.slice(), n: out.map((v, x) => (v - u * t3[x]) / l), r: (w + h) / 2 }; };
    for (let d = 0, row = 0; d < nd; row++) {
      const a = on(d, 0), b0 = on(d, Math.PI / 2); let to = d + 1, long = 0; for (; ; to++) { const b = on(Math.min(nd, to), 0), b1 = on(Math.min(nd, to), Math.PI / 2); long = (Math.hypot(...b.p.map((v, x) => v - a.p[x])) + Math.hypot(...b1.p.map((v, x) => v - b0.p[x]))) / 2; if (to >= nd || long > Math.max(0.044, Math.min(0.13, SALT.long * b.r))) break; }
      const mid = (d + Math.min(nd, to)) / 2, r = on(mid, 0).r, many = Math.max(5, Math.min(24, Math.round(2 * Math.PI * r / (SALT.broad * long)))), far = Math.max(...moved.slice(Math.floor(d), Math.min(nd, to)));
      for (let k = 0; k < many; k++) {
        const a = 2 * Math.PI * (k + 0.5 * (row % 2) + 0.42 * (rnd() - 0.5)) / many, at = on(clamp(mid + 0.42 * (rnd() - 0.5) * (to - d), 0, nd), a), loose = rnd() < SALT.loose ? SALT.further : 1, inner = mix(0.35, 1, smooth(-0.85, 0.10, Math.cos(a))), up = Math.min(SALT.most * loose, (SALT.least + SALT.more * far) * mix(0.7, 1.3, rnd()) * loose) * inner, lean = SALT.leans * 2 * (rnd() - 0.5), side = [at.t[1] * at.n[2] - at.t[2] * at.n[1], at.t[2] * at.n[0] - at.t[0] * at.n[2], at.t[0] * at.n[1] - at.t[1] * at.n[0]], f = at.n.map((v, x) => v - up * at.t[x] - lean * side[x]), l = Math.hypot(...f), high = 0.5 * up * long - 0.10 * (SALT.broad * long) ** 2 / (2 * r);
        flakes.push({ p: at.p, f: f.map((v) => v / l), q: at.p.map((v, x) => v + at.n[x] * high), day: mid, long, milk: rnd() });
      }
      d = to;
    }
  }
  /** on which plate a place is, how far it is from the edge of that, which way that lies, and whether the plate beyond it is an older one: so this one comes out from under it there */
  const on = { flake: null as Flake | null, off: 9, way: [0, 0, 0], under: false }, flakeAt = (x: number, y: number, z: number, d: number) => {
    let best = 9, a = null as Flake | null; for (const o of flakes) { if (Math.abs(o.day - d) > 7) continue; const q = (x - o.p[0]) ** 2 + (y - o.p[1]) ** 2 + (z - o.p[2]) ** 2; if (q < best) { best = q; a = o; } } on.flake = a; on.off = 9; if (!a) return on;
    for (const o of flakes) { if (o === a || Math.abs(o.day - a.day) > 5) continue; const l = Math.hypot(o.p[0] - a.p[0], o.p[1] - a.p[1], o.p[2] - a.p[2]), e = ((x - o.p[0]) ** 2 + (y - o.p[1]) ** 2 + (z - o.p[2]) ** 2 - best) / (2 * l); if (e < on.off) { on.off = e; on.under = o.day < a.day - 0.2; for (let c = 0; c < 3; c++) on.way[c] = (o.p[c] - a.p[c]) / l; } } return on;
  };
  const flute = (f: typeof F) => (0.5 + 0.5 * Math.cos(FLUTES * Math.atan2(f.u, f.v))) ** 1.3;
  /** (what is well off the wall lies on an arm, or on a sheet: none of this is there) */
  const by = (x: number, y: number, z: number) => Math.max(0, -sunk(T, x, y, z, out));
  // (a maker can have more bone or less of it: then what is neither open nor closed goes the one way or the other, and what is quite open or a plate stays that)
  const lean = 2 ** (-1.25 * Math.log2(bone) / 1.1), much = (v: number) => (lean === 1 ? clamp(v) : clamp(v) ** lean);

  return {
    coat(x, y, z) {
      const away = by(x, y, z), f = find(x, y, z), u = Math.abs(f.u), back = f.v > 0 ? Math.exp(-((f.u / Math.max(0.03 / f.w, 0.20)) ** 2)) : 0, on = clamp(f.day - 2.4 * Math.min(1.2, u) + 1.1 * (wander(x * 4, y * 4, z * 4, 401) - 0.5), 0, nd - 1), i = Math.min(nd - 2, Math.floor(on)), part = smooth(0.2, 0.8, on - i), of = (k: 'cold' | 'moist' | 'own', none: number) => mix(days[i][k] ?? none, days[i + 1][k] ?? none, part), cold = of('cold', 0.5), dry = smooth(0.55, 0.05, of('moist', 0.6)), own = of('own', 0.5), w = wander(x * 5.5, y * 5.5, z * 5.5, 409), off = Math.exp(-Math.min(9, away) / 0.30);
      // (its sheets: clear in the hollows of their folds, and milky on the ridges)
      if (f.fin > 0.01 && u > 0.95) { const q = clamp((u - 0.9) * f.w / f.fin), k = Math.min(n - 1, Math.round(f.at)) * SLICE, fold = T[k + 7] / (0.050 + 0.120 * own); return much(mix(0.16, 1.02, smooth(-0.55, 0.5, fold)) * mix(0.60, 1, smooth(0.0, 0.35, q)) * mix(1, 0.55, smooth(0.80, 1, q)) * mix(0.75, 1.25, w)); }
      // (one plate of salt is as clear as glass, and the next as white as milk; and each is clearest where it comes out from under the last)
      if (kind === 'ledges') { const s = flakeAt(x, y, z, f.day), k = s.flake; return much((k ? mix(0.34, 1.02, smooth(0.10, 0.75, k.milk)) - (s.under ? 0.22 * smooth(0.5, 0, s.off / k.long) : 0) : 0.7) + 0.14 * (cold - 0.5) + 0.12 * (w - 0.5)) * off; }
      if (kind === 'slit') { const q = banded(f); return much(mix(1.0, 0.46, smooth(0.05, 0.85, q)) * mix(0.86, 1.10, cold) + 0.16 * (w - 0.5)) * off; }
      if (kind === 'shield') { const c = plate(x, y, z), fine = cracked(x * 7.5, y * 7.5, z * 7.5, lot + 1); return much(mix(0.12, mix(0.62, 0.98, smooth(0.10, 0.42, c)) * mix(0.72, 1, smooth(0.02, 0.10, fine)) * mix(0.86, 1.06, Math.max(cold, dry)), smooth(0.03, 0.12, c))) * off; }
      // (a room is a sieve: the older it is the thicker its wall, and where it was blown the widest that is thin)
      if (kind === 'rooms') return much(mix(0.80, 0.60, smooth(0, nd, f.day)) + 0.24 * (w - 0.5) + 0.10 * (cold - 0.5)) * off;
      let all = (0.20 + 0.72 * cold + 0.42 * dry) * mix(0.45, 1.40, smooth(0.2, 0.8, w)) * mix(1.1, 0.72, smooth(0.35, 0.85, u));
      if (kind === 'basket') all = (0.10 + 0.42 * cold + 0.38 * (1 - own)) * mix(0.5, 1.4, smooth(0.2, 0.8, w)); else if (kind === 'waist') all = Math.max(0.94 * flute(f), 0.55 * all); else all = Math.max(0.95 * back, all);
      return much(all) * off;
    },
    shut(x, y, z) {
      if (!shell || by(x, y, z) > 0.035) return 0; const f = find(x, y, z); if (Math.abs(f.past) > 0.36 * f.h || (f.fin > 0.01 && Math.abs(f.u) > 0.95)) return f.past < 0 ? 1 : 0; const w = wander(x * 7, y * 7, z * 7, 443);
      // (a plate is closed, and the cracks round it are lace. What set in the rain has pores in its furrows; and here and there is one that never closed)
      if (kind === 'shield') return smooth(0.045, 0.10, plate(x, y, z));
      // (A crust and a pod begin smooth. As long as they are that small a crack would be one round hole or two, and those look out of a wall like eyes)
      if (f.day < 3.5 + 1.5 * w) return 1;
      if (kind === 'ledges') { const s = flakeAt(x, y, z, f.day), rain = smooth(0.45, 0.85, day(f.day).wet); return s.off > 0.016 || !s.under ? 1 : 1 - Math.max(0.62 * rain, 0.42 * smooth(0.50, 0.65, w)); }
      return 1 - 0.40 * smooth(0.60, 0.80, w) * smooth(0.35, 0.8, banded(f));
    },
    lines(x, y, z) { const f = find(x, y, z); if (kind === 'ledges') return flakeAt(x, y, z, f.day).off / RIMS; return LINES * (kind === 'slit' ? bowed(f) : f.day); },
    piece(x, y, z) { if (kind === 'ledges') { const s = flakeAt(x, y, z, find(x, y, z).day); return s.flake ? flakes.indexOf(s.flake) : -1; } if (kind !== 'slit') return -1; const d = bowed(find(x, y, z)); let i = 0; while (i + 1 < bands.length && bands[i + 1] <= d) i++; return i; },
    raise(x, y, z, to, own = -1, other = -1) {
      to[0] = to[1] = to[2] = 0; if (kind === 'mantle' || kind === 'basket' || kind === 'rooms') return -1; const away = by(x, y, z), near = Math.exp(-((away / 0.030) ** 2)); if (near < 0.02) return -1;
      const f = find(x, y, z); if (f.fin > 0.01 && Math.abs(f.u) > 0.95) return -1; const r = Math.sqrt(f.w * f.h), l = Math.hypot(f.u / f.w, f.v / f.h) || 1, tail = smooth(0, 1.6, f.day), past = f.past > 0 ? smooth(0.5 * r, 0, f.past) : 1; let up = 0, along = 0;
      // (it stands highest on the back and the flanks; on the inside of a turn there is no room for it)
      if (kind === 'ledges') {
        // (its plates are flat, however the wall under them is bent; and whatever lies near the edge of one is drawn onto it)
        const k = flakes[own], o = flakes[other]; if (!k) return -1; const hh = f.v < 0 ? f.h * T.belly : f.h, N = [0, 1, 2].map((c) => f.e[c] * f.u / f.w + f.n[c] * f.v / hh), m = Math.hypot(...N) || 1; for (let c = 0; c < 3; c++) N[c] /= m; const d = [0, 0, 0]; if (o) { const l = Math.hypot(o.p[0] - k.p[0], o.p[1] - k.p[1], o.p[2] - k.p[2]) || 1, e = ((x - o.p[0]) ** 2 + (y - o.p[1]) ** 2 + (z - o.p[2]) ** 2 - (x - k.p[0]) ** 2 - (y - k.p[1]) ** 2 - (z - k.p[2]) ** 2) / (2 * l), t = (N[0] * (o.p[0] - k.p[0]) + N[1] * (o.p[1] - k.p[1]) + N[2] * (o.p[2] - k.p[2])) / l; for (let c = 0; c < 3; c++) d[c] = ((o.p[c] - k.p[c]) / l - t * N[c]) * e / Math.max(0.3, 1 - t * t); } const by1 = N[0] * k.f[0] + N[1] * k.f[1] + N[2] * k.f[2];
        const high = clamp(((k.q[0] - x - d[0]) * k.f[0] + (k.q[1] - y - d[1]) * k.f[1] + (k.q[2] - z - d[2]) * k.f[2]) / Math.max(0.4, by1), -0.12 * k.long, 0.95 * k.long), all = near * tail * past; for (let c = 0; c < 3; c++) to[c] = (d[c] + N[c] * high) * all; return Math.max(f.day, k.day + 0.6);
      }
      if (kind === 'slit') {
        const d = bowed(f), far = other < 0 ? 0 : (d - bands[Math.max(own, other)]) * pace(f.at), q = other < 0 ? band(d) : own > other ? 0 : 1; up = r * BAND.high * (1 - smooth(0.0, 1.02, q)) * mix(0.35, 1, smooth(-1, -0.2, f.v));
        along = -BAND.over * up * (1 - smooth(0.0, 0.40, q)) - far;
      }
      else if (kind === 'shield') { const c = plate(x, y, z); up = PLATE * (0.72 * smooth(0.02, 0.17, c) + 0.55 * smooth(0.15, 0.75, c)) * mix(0.6, 1, smooth(0.10, 0.35, r)) + 0.10 * PLATE * crest(f.day); }
      else up = r * FLUTE * flute(f) * smooth(0.055, 0.10, r);
      up *= near * tail * past; along *= near * tail * past; for (let c = 0; c < 3; c++) to[c] = (f.e[c] * f.u / f.w + f.n[c] * f.v / f.h) / l * up + f.a[c] * along; return f.day;
    },
  };
}
