// Sheets made solid, for a print.
//
// A sheet is soft, and it is drawn as a film with no thickness at all (see src/body/membranes.ts). A printer can hold
// neither. So each sheet is laid into the field the skeleton's own skin is drawn over (see `growSolid` in
// src/body/shell.ts): open and at rest, with its pleats, and as thick as that field can hold everywhere without a
// hole. Its ribs are laid in with it, each on to the end of its curl and nowhere finer than the sheet is thick, and the
// larger of its pearls. Its pores are cut through it wherever one is wide enough to stay open and leaves enough
// standing between it and the next: the finer ones, by the ribs and by where it is held, are left closed, and so is one
// that would open on a fold of the sheet lying close behind it, and go nowhere.
//
// A sheet hung from a frame is one piece with it as it stands: its ribs run on from the ends of the frame's rays, so
// one skin closes over frame and sheet.
//
// A sheet that leaves through the wall is held, in the animal, by the soft skin inside, and that is not printed. Laid
// in as it is, it touches bone only where its stalk happens to brush the side of the cell it leaves by. So it is tied.
// From the middle of its stalk, where that crosses the wall, a short bar is run to the nearest bone, and to the nearest
// again in up to two more ways, each well apart from the others: a stalk held from three sides cannot be turned on any
// of them. The bars are parts the animal does not have, and the page says so. Of its neck, which runs on in to the soft
// body and would hang in the print with nothing at its end, only a stub is kept: as long as its first bar, so that it
// reaches the bone that bar reaches. A sheet with no bone near where it leaves is left out, and the page says that.

import { growSolid, type Field, type Recipe } from '../body/shell';
import type { Laid } from '../body/membranes';

/**
 * In steps of the field: half of how thick a sheet is made; the least a thread of it is, as a radius (a curled end is a
 * long thread held at one end only, so it is made as thick as the sheet, where the bone's own fine work may be finer);
 * the least half-width of a pore that is cut; the least left standing between two pores, at the sheet's free edge, and
 * at its sides; how far off a pore's two mouths must be clear for it to be cut; and the least pearl that is made.
 */
const HALF = 1.25, LEAST = 1.25, PORE = 1.3, WEB = 2.2, RIM = 2, SIDE = 1.2, CLEAR = 1.6, BEAD = 1;
/**
 * And for a sheet that leaves through the wall, in the same steps: how thick a bar that ties it to the bone is, as a
 * radius (heavier than the sheet, since the bars carry all of it); how far off the bone it is tied to may be; how long
 * a second or third bar may be whatever the first is, and how many times the first besides (a long bar is not run where
 * a short one holds); the least of its neck that is kept; and, as a cosine, how far apart two bars must point (80
 * degrees).
 */
const TIE = 2, REACH = 30, SHORT = 12, LONGER = 2, STUB = 3, APART = 0.17;
const SQ3 = 1.7320508;
const unit = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a: number, b: number, x: number) => { const t = unit((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export interface Solid {
  position: Float32Array;
  index: Uint32Array;
  /**
   * how many sheets are in it; how many of those leave through the wall, and are tied to the bone by bars the animal
   * does not have; how many such bars there are; and how many more the body has that could not be tied, having no bone
   * near where they leave, and are not in it
   */
  sheets: number;
  tied: number;
  bars: number;
  loose: number;
  /** how thick a sheet is in it, and the curled ends of its ribs, in the body's own measure */
  thick: number;
  /**
   * how many of the sheets' pores are cut through, and how wide the narrowest of those is; how many are left closed;
   * and how many of those are wide enough, but would open on what lies close behind them
   */
  pores: number;
  pore: number;
  shut: number;
  blind: number;
}

/** The box that holds these sheets and what stands on them: x0, y0, z0, x1, y1, z1. */
function boxOf(sheets: Laid[]): number[] {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  const take = (x: number, y: number, z: number, r: number) => {
    if (x - r < b[0]) b[0] = x - r; if (y - r < b[1]) b[1] = y - r; if (z - r < b[2]) b[2] = z - r;
    if (x + r > b[3]) b[3] = x + r; if (y + r > b[4]) b[4] = y + r; if (z + r > b[5]) b[5] = z + r;
  };
  for (const s of sheets) {
    for (let i = 0; i < s.at.length; i += 3) take(s.at[i], s.at[i + 1], s.at[i + 2], 0);
    for (const rib of s.ribs) for (let i = 0; i < rib.r.length; i++) take(rib.at[i * 3], rib.at[i * 3 + 1], rib.at[i * 3 + 2], rib.r[i]);
    for (let i = 0; i < s.beads.length; i += 4) take(s.beads[i], s.beads[i + 1], s.beads[i + 2], s.beads[i + 3]);
  }
  return b;
}

/** How a sheet that leaves through the wall is tied: where its stalk crosses the wall, where each bar ends (x, y, z), the row its neck is laid from, and how long a row of its neck is. */
interface Tie { at: number[]; to: number[]; from: number; row: number }

/**
 * Where a sheet that leaves through the wall is tied to the bone. `F` must hold the bone alone. Null where there is no
 * bone within reach of where it leaves.
 */
function tieOf(F: Field, sh: Laid): Tie | null {
  const { data: S, nx, ny, nz, h, ox, oy, oz } = F, sxy = nx * ny, cols = sh.cols;
  // (the middle of its stalk where that crosses the wall, and where its neck starts from)
  const C = [0, 0, 0], C0 = [0, 0, 0];
  for (let j = 0; j < cols; j++) for (let a = 0; a < 3; a++) { C[a] += sh.at[(sh.neck * cols + j) * 3 + a] / cols; C0[a] += sh.at[j * 3 + a] / cols; }
  const cx = Math.round((C[0] - ox) / h), cy = Math.round((C[1] - oy) / h), cz = Math.round((C[2] - oz) / h);
  const x0 = Math.max(0, cx - REACH), x1 = Math.min(nx - 1, cx + REACH), y0 = Math.max(0, cy - REACH), y1 = Math.min(ny - 1, cy + REACH), z0 = Math.max(0, cz - REACH), z1 = Math.min(nz - 1, cz + REACH);
  const to: number[] = [], ways: number[] = [];
  let first = 0;
  for (let n = 0; n < 3; n++) {
    const most = n === 0 ? REACH * h : Math.min(REACH * h, Math.max(SHORT * h, LONGER * first));
    let best = most * most, bx = 0, by = 0, bz = 0, found = false;
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0, k = x0 + y * nx + z * sxy; x <= x1; x++, k++) {
      // (a place a little inside the bone, so that a bar that ends there is well into it)
      if (S[k] > -0.25 * h) continue;
      const dx = ox + x * h - C[0], dy = oy + y * h - C[1], dz = oz + z * h - C[2], d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > best) continue;
      const d = Math.sqrt(d2);
      let apart = true;
      for (let w = 0; w < ways.length; w += 3) if (ways[w] * dx + ways[w + 1] * dy + ways[w + 2] * dz > APART * d) { apart = false; break; }
      if (apart) { best = d2; bx = dx; by = dy; bz = dz; found = true; }
    }
    if (!found) break;
    const d = Math.sqrt(best);
    if (n === 0) first = d;
    to.push(C[0] + bx, C[1] + by, C[2] + bz);
    // (a stalk that stands in the bone already is as near it every way: that bar says nothing of where the next may go)
    if (d > 0.5 * h) ways.push(bx / d, by / d, bz / d);
  }
  if (!to.length) return null;
  const long = Math.hypot(C[0] - C0[0], C[1] - C0[1], C[2] - C0[2]);
  return { at: C, to, from: long > 0 ? sh.neck * Math.max(0, 1 - Math.max(STUB * h, first + h) / long) : 0, row: sh.neck ? long / sh.neck : 0 };
}

/**
 * Lay sheets into a field that already holds the bone. Says how many of their pores were cut through, of how many they
 * are drawn with; how wide the narrowest that was cut is; how many were wide enough, but had no clear way through;
 * and which of the sheets are in the field now (one that leaves through the wall with no bone near it is not), each
 * with how many bars tie it to the bone: none, for one hung from a frame.
 */
export function laySheets(F: Field, sheets: Laid[]): { cut: number; drawn: number; least: number; blind: number; laid: { sheet: Laid; bars: number }[] } {
  const { data: S, nx, ny, nz, h, ox, oy, oz } = F, sxy = nx * ny;
  // (a place is told of a sheet as far from it as `reach`: far enough for the skin to be drawn, and no farther)
  const T = HALF * h, least = LEAST * h, reach = T + 2.5 * h, kk = 0.45 * h;
  let cut = 0, drawn = 0, blind = 0, narrow = Infinity;
  // (each tie is found before any sheet is laid, while the field still holds the bone alone: a sheet is not tied to a sheet)
  const ties = sheets.map((sh) => (sh.hung ? null : tieOf(F, sh))), laid: { sheet: Laid; bars: number }[] = [];
  sheets.forEach((sh, f) => {
    const tie = ties[f];
    if (!sh.hung && !tie) return;
    laid.push({ sheet: sh, bars: tie ? tie.to.length / 3 : 0 });
    const P = sh.at, rows = sh.rows, cols = sh.cols, neck = sh.neck, steps = rows - 1 - neck, spans = (cols - 1) / sh.per, L = sh.lengthwise;
    const beads: number[] = [];
    for (let i = 0; i < sh.beads.length; i += 4) if (sh.beads[i + 3] >= BEAD * h) beads.push(sh.beads[i], sh.beads[i + 1], sh.beads[i + 2], sh.beads[i + 3]);
    // (the row its film is laid from)
    const from = tie ? tie.from : 0;

    // the part of the field it lies in (with the ends of its bars, which lie in the bone beside it)
    const ends: number[] = [];
    if (tie) for (let i = 0; i < tie.to.length; i += 3) ends.push(tie.to[i], tie.to[i + 1], tie.to[i + 2], TIE * h);
    const b = boxOf([{ ...sh, beads: Float32Array.from([...beads, ...ends]) }]);
    const bx0 = Math.max(0, Math.floor((b[0] - reach - ox) / h)), by0 = Math.max(0, Math.floor((b[1] - reach - oy) / h)), bz0 = Math.max(0, Math.floor((b[2] - reach - oz) / h));
    const bx1 = Math.min(nx - 1, Math.ceil((b[3] + reach - ox) / h)), by1 = Math.min(ny - 1, Math.ceil((b[4] + reach - oy) / h)), bz1 = Math.min(nz - 1, Math.ceil((b[5] + reach - oz) / h));
    const wx = bx1 - bx0 + 1, wy = by1 - by0 + 1, wz = bz1 - bz0 + 1;
    if (wx <= 0 || wy <= 0 || wz <= 0) return;
    const size = wx * wy * wz;
    // for each place in it: how far the film is (squared), where on the film that is (its row and its column), and at last what the place is to be
    const D = new Float32Array(size).fill(Infinity), Rw = new Float32Array(size), Cl = new Float32Array(size), V = new Float32Array(size).fill(Infinity);

    // The film. Each place is held against the two triangles of every square of it that is near, and keeps the nearest.
    const tri = (a: number, b: number, c: number) => {
      const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], bx = P[b * 3], by = P[b * 3 + 1], bz = P[b * 3 + 2], cx = P[c * 3], cy = P[c * 3 + 1], cz = P[c * 3 + 2];
      const ra = Math.floor(a / cols), rb = Math.floor(b / cols), rc = Math.floor(c / cols), ca = a % cols, cb = b % cols, cc = c % cols;
      const ex = bx - ax, ey = by - ay, ez = bz - az, fx = cx - ax, fy = cy - ay, fz = cz - az;
      const ix0 = Math.max(bx0, Math.floor((Math.min(ax, bx, cx) - reach - ox) / h)), ix1 = Math.min(bx1, Math.ceil((Math.max(ax, bx, cx) + reach - ox) / h));
      const iy0 = Math.max(by0, Math.floor((Math.min(ay, by, cy) - reach - oy) / h)), iy1 = Math.min(by1, Math.ceil((Math.max(ay, by, cy) + reach - oy) / h));
      const iz0 = Math.max(bz0, Math.floor((Math.min(az, bz, cz) - reach - oz) / h)), iz1 = Math.min(bz1, Math.ceil((Math.max(az, bz, cz) + reach - oz) / h));
      for (let z = iz0; z <= iz1; z++) for (let y = iy0; y <= iy1; y++) {
        let k = ix0 - bx0 + (y - by0) * wx + (z - bz0) * wx * wy;
        for (let x = ix0; x <= ix1; x++, k++) {
          // the nearest place on the triangle, as so much of each of its corners
          const px = ox + x * h - ax, py = oy + y * h - ay, pz = oz + z * h - az;
          const d1 = ex * px + ey * py + ez * pz, d2 = fx * px + fy * py + fz * pz;
          let wb = 0, wc = 0;
          if (!(d1 <= 0 && d2 <= 0)) {
            const qx = px - ex, qy = py - ey, qz = pz - ez, d3 = ex * qx + ey * qy + ez * qz, d4 = fx * qx + fy * qy + fz * qz;
            if (d3 >= 0 && d4 <= d3) wb = 1;
            else {
              const vc = d1 * d4 - d3 * d2;
              if (vc <= 0 && d1 >= 0 && d3 <= 0) wb = d1 / (d1 - d3);
              else {
                const sx = px - fx, sy = py - fy, sz = pz - fz, d5 = ex * sx + ey * sy + ez * sz, d6 = fx * sx + fy * sy + fz * sz;
                if (d6 >= 0 && d5 <= d6) wc = 1;
                else {
                  const vb = d5 * d2 - d1 * d6;
                  if (vb <= 0 && d2 >= 0 && d6 <= 0) wc = d2 / (d2 - d6);
                  else {
                    const va = d3 * d6 - d5 * d4;
                    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { wc = (d4 - d3) / (d4 - d3 + (d5 - d6)); wb = 1 - wc; }
                    else { const den = 1 / (va + vb + vc); wb = vb * den; wc = vc * den; }
                  }
                }
              }
            }
          }
          const gx = px - ex * wb - fx * wc, gy = py - ey * wb - fy * wc, gz = pz - ez * wb - fz * wc, d = gx * gx + gy * gy + gz * gz;
          if (d < D[k]) { D[k] = d; const wa = 1 - wb - wc; Rw[k] = wa * ra + wb * rb + wc * rc; Cl[k] = wa * ca + wb * cb + wc * cc; }
        }
      }
    };
    for (let i = Math.floor(from); i + 1 < rows; i++) for (let j = 0; j + 1 < cols; j++) { const v = i * cols + j; tri(v, v + cols, v + 1); tri(v + 1, v + cols, v + cols + 1); }

    // Its pores (see the film's own shader in membranes.ts: this is that honeycomb, in the sheet's own measure). How
    // large a step of the honeycomb is in the room, along the sheet and across it, at each point of the film:
    const ua = new Float32Array(rows * cols), uc = new Float32Array(rows * cols);
    const apart = (p: number, q: number) => Math.hypot(P[p * 3] - P[q * 3], P[p * 3 + 1] - P[q * 3 + 1], P[p * 3 + 2] - P[q * 3 + 2]);
    for (let i = neck; i < rows; i++) for (let j = 0; j < cols; j++) {
      const i0 = Math.max(neck, i - 1), i1 = Math.min(rows - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(cols - 1, j + 1);
      ua[i * cols + j] = (apart(i1 * cols + j, i0 * cols + j) * steps) / ((i1 - i0) * L);
      uc[i * cols + j] = (apart(i * cols + j1, i * cols + j0) * sh.per) / ((j1 - j0) * 4.33);
    }
    const at = (A: Float32Array, U: number, v: number) => {
      const r = neck + unit(U) * steps, c = Math.min(cols - 1, Math.max(0, v * sh.per)), i = Math.min(rows - 2, Math.floor(r)), j = Math.min(cols - 2, Math.floor(c)), t = r - i, s = c - j, k = i * cols + j;
      return (A[k] * (1 - s) + A[k + 1] * s) * (1 - t) + (A[k + cols] * (1 - s) + A[k + cols + 1] * s) * t;
    };
    // Each pore is decided once, at its own middle: so it is cut whole or not at all. It is as wide as it is drawn,
    // unless that would leave too little standing between it and its neighbours, or at the sheet's edge; and one that
    // would then be too narrow to stay open is not cut. Nor is one whose mouth is not clear: where the sheet is folded
    // close on itself, or lies on the bone or on a sheet laid before it, a pore would open on what is behind it.
    const clear = (U: number, v: number) => {
      const r = neck + U * steps, c = v * sh.per, i = Math.min(rows - 2, Math.floor(r)), j = Math.min(cols - 2, Math.floor(c)), t = r - i, s = c - j, k = (i * cols + j) * 3, w = cols * 3;
      // (its middle in the room, and the two ways the sheet runs there)
      const m = [0, 0, 0], tr = [0, 0, 0], tc = [0, 0, 0];
      for (let a = 0; a < 3; a++) {
        const a0 = P[k + a] * (1 - s) + P[k + 3 + a] * s, a1 = P[k + w + a] * (1 - s) + P[k + w + 3 + a] * s;
        m[a] = a0 * (1 - t) + a1 * t; tr[a] = a1 - a0; tc[a] = (P[k + 3 + a] - P[k + a]) * (1 - t) + (P[k + w + 3 + a] - P[k + w + a]) * t;
      }
      // (the way it faces there; and a place a little off each of its faces, where the pore's mouth would be)
      let fx = tr[1] * tc[2] - tr[2] * tc[1], fy = tr[2] * tc[0] - tr[0] * tc[2], fz = tr[0] * tc[1] - tr[1] * tc[0];
      const fl = Math.hypot(fx, fy, fz);
      if (!(fl > 0)) return false;
      fx /= fl; fy /= fl; fz /= fl;
      for (const side of [1, -1]) {
        const off = side * (T + CLEAR * h), x = Math.round((m[0] + fx * off - ox) / h), y = Math.round((m[1] + fy * off - oy) / h), z = Math.round((m[2] + fz * off - oz) / h);
        if (x < bx0 || x > bx1 || y < by0 || y > by1 || z < bz0 || z > bz1) continue;
        // (bone there, or a sheet laid before this one)
        if (S[x + y * nx + z * sxy] < 0.5 * h) return false;
        // (or this sheet again: the nearest of it to that place is not where the pore is, but somewhere else along it)
        const q = x - bx0 + (y - by0) * wx + (z - bz0) * wx * wy;
        if (D[q] < Infinity && Math.hypot(((Rw[q] - neck) / steps - U) * L, (Cl[q] / sh.per - v) * 4.33) > 1.5) return false;
      }
      return true;
    };
    const cells = new Map<number, number>(), wide: number[] = [], step: number[] = [];
    const cell = (cx: number, cy: number, key: number) => {
      let id = cells.get(key);
      if (id !== undefined) return id;
      // (where its middle lies on the sheet: back through the wobble the honeycomb is laid with)
      let U = cx / L, v = (cy - 0.433) / 4.33;
      for (let it = 0; it < 5; it++) { const Uc = unit(U); v = (cy - 0.433 - 0.16 * Math.sin(7 * Uc + v)) / 4.33; U = (cx - 0.45 * Math.sin(v * 1.3 + 2 * Uc)) / L; }
      let R = 0, um = 1;
      if (sh.pores > 0.01 && U > 0 && U < 1 && v > 0 && v < spans) {
        const a = at(ua, U, v), c = at(uc, U, v);
        um = Math.min(a, c);
        R = sh.pores * (0.25 + 0.15 * Math.sin(Math.PI * Math.pow(U, 0.73)) - 0.1 * Math.pow(Math.abs(Math.cos(Math.PI * v)), 16)) * smooth(0, 0.1, U);
        if (R > 0.05) drawn++;
        R = Math.min(R, 0.5 - (WEB * h) / (2 * um), (1 - U) * L - (RIM * h) / a, Math.min(v, spans - v) * 4.33 - (SIDE * h) / c);
        if (R * um < PORE * h) R = 0;
        else if (!clear(U, v)) { blind++; R = 0; }
        else { cut++; if (2 * R * um < narrow) narrow = 2 * R * um; }
      }
      id = wide.length; wide.push(R); step.push(um); cells.set(key, id);
      return id;
    };
    for (let k = 0; k < size; k++) {
      if (!(D[k] < reach * reach)) continue;
      const d = Math.sqrt(D[k]) - T, Ur = (Rw[k] - neck) / steps;
      let hole = -1e9;
      if (Ur > 0) {
        const U = Ur > 1 ? 1 : Ur, v = Cl[k] / sh.per;
        const px = U * L + 0.45 * Math.sin(v * 1.3 + 2 * U), py = v * 4.33 + 0.433 + 0.16 * Math.sin(7 * U + v);
        const i1 = Math.floor(px), j1 = Math.floor(py / SQ3), ax = px - i1 - 0.5, ay = py - (j1 + 0.5) * SQ3, i2 = Math.floor(px + 0.5), j2 = Math.floor(py / SQ3 + 0.5), bx = px - i2, by = py - j2 * SQ3;
        const da = ax * ax + ay * ay, db = bx * bx + by * by, first = da <= db;
        const id = first ? cell(i1 + 0.5, (j1 + 0.5) * SQ3, ((i1 + 1024) * 4096 + j1 + 1024) * 2) : cell(i2, j2 * SQ3, ((i2 + 1024) * 4096 + j2 + 1024) * 2 + 1);
        if (wide[id] > 0) hole = (wide[id] - Math.sqrt(first ? da : db)) * step[id];
      }
      // (inside a pore there is no sheet)
      let v = d > hole ? d : hole;
      // (and of the neck of one that leaves through the wall only a stub is laid: it ends square, where the stub does)
      if (tie) { const cap = (from - Rw[k]) * tie.row; if (cap > v) v = cap; }
      V[k] = v;
    }

    // Its ribs and their curled ends, and its pearls: each joined to the film by the least of the two distances.
    const rod = (ax: number, ay: number, az: number, ra: number, bx: number, by: number, bz: number, rb: number) => {
      const ex = bx - ax, ey = by - ay, ez = bz - az, e2 = ex * ex + ey * ey + ez * ez || 1e-12, out = Math.max(ra, rb) + 2.5 * h;
      const ix0 = Math.max(bx0, Math.floor((Math.min(ax, bx) - out - ox) / h)), ix1 = Math.min(bx1, Math.ceil((Math.max(ax, bx) + out - ox) / h));
      const iy0 = Math.max(by0, Math.floor((Math.min(ay, by) - out - oy) / h)), iy1 = Math.min(by1, Math.ceil((Math.max(ay, by) + out - oy) / h));
      const iz0 = Math.max(bz0, Math.floor((Math.min(az, bz) - out - oz) / h)), iz1 = Math.min(bz1, Math.ceil((Math.max(az, bz) + out - oz) / h));
      for (let z = iz0; z <= iz1; z++) for (let y = iy0; y <= iy1; y++) {
        let k = ix0 - bx0 + (y - by0) * wx + (z - bz0) * wx * wy;
        for (let x = ix0; x <= ix1; x++, k++) {
          const px = ox + x * h - ax, py = oy + y * h - ay, pz = oz + z * h - az, t = unit((px * ex + py * ey + pz * ez) / e2);
          const d = Math.hypot(px - ex * t, py - ey * t, pz - ez * t) - (ra + (rb - ra) * t);
          if (d < V[k]) V[k] = d;
        }
      }
    };
    for (const rib of sh.ribs) for (let i = 0; i + 1 < rib.r.length; i++) rod(rib.at[i * 3], rib.at[i * 3 + 1], rib.at[i * 3 + 2], Math.max(least, rib.r[i]), rib.at[i * 3 + 3], rib.at[i * 3 + 4], rib.at[i * 3 + 5], Math.max(least, rib.r[i + 1]));
    for (let i = 0; i < beads.length; i += 4) rod(beads[i], beads[i + 1], beads[i + 2], beads[i + 3], beads[i], beads[i + 1], beads[i + 2], beads[i + 3]);
    // And its bars, where it leaves through the wall: from the middle of its stalk into the bone beside it.
    if (tie) for (let i = 0; i < tie.to.length; i += 3) rod(tie.at[0], tie.at[1], tie.at[2], TIE * h, tie.to[i], tie.to[i + 1], tie.to[i + 2], TIE * h);

    // And into the field with it: joined to the bone as the bone's own fine work is, rounded a little where the two meet.
    for (let z = 0, k = 0; z < wz; z++) for (let y = 0; y < wy; y++) {
      let g = bx0 + (y + by0) * nx + (z + bz0) * sxy;
      for (let x = 0; x < wx; x++, k++, g++) {
        const d = V[k];
        if (!(d < 2.5 * h)) continue;
        const was = S[g], low = d < was ? d : was, gap = Math.abs(d - was);
        S[g] = gap > 6 * kk ? low : low - kk * Math.log(1 + Math.exp(-gap / kk));
      }
    }
  });
  return { cut, drawn, least: cut ? narrow : 0, blind, laid };
}

/**
 * A body's skeleton with its sheets, as one skin: what a printer is given where the sheets are wanted too. Null where
 * it has no sheet that can be made one piece with its bone.
 */
export function solidOf(R: Recipe, laid: Laid[]): Solid | null {
  if (!laid.length) return null;
  let got: ReturnType<typeof laySheets> = { cut: 0, drawn: 0, least: 0, blind: 0, laid: [] };
  const skin = growSolid(R, boxOf(laid), (F) => { got = laySheets(F, laid); });
  // Is each of them in it? A piece of the skin that is joined to nothing is dropped as a crumb (see `whole` in
  // shell.ts), so a sheet is counted only where the skin has a point by the middle of its free edge.
  const P = skin.position, near2 = ((HALF + 1.5) * skin.h) ** 2;
  let sheets = 0, tied = 0, bars = 0;
  for (const { sheet: s, bars: n } of got.laid) {
    const e = ((s.rows - 1) * s.cols + Math.floor(s.cols / 2)) * 3, x = s.at[e], y = s.at[e + 1], z = s.at[e + 2];
    let there = false;
    for (let i = 0; i < P.length && !there; i += 3) there = (P[i] - x) ** 2 + (P[i + 1] - y) ** 2 + (P[i + 2] - z) ** 2 < near2;
    if (!there) continue;
    sheets++;
    if (n > 0) { tied++; bars += n; }
  }
  if (!sheets) return null;
  return { position: skin.position, index: skin.index, sheets, tied, bars, loose: laid.length - sheets, thick: 2 * HALF * skin.h, pores: got.cut, pore: got.least, shut: got.drawn - got.cut, blind: got.blind };
}
