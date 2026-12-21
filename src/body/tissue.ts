// The inner body: one soft, continuous skin behind the wall.
//
// It knows the wall it lives behind. Every point of it knows which opening it lies under,
// how far it is from that opening's rim, and which way the rim is. At rest it lies back
// inside. As a chamber fills, the skin there rises to the underside of the wall, is held
// where there are ribs, and comes out through the openings as rounded caps, each pinched
// at its rim and wider above it. The ribs never move.
//
// It has a second state. Left to itself it lies back behind the wall, thick and dark. When it
// blooms, it fills from its first port outward until it stands in every pore of the wall as a
// bead; and where it is stretched so, it is thin enough to see into: its rim stays solid and
// its vessels stay drawn, and between them the deeper body shows, with what is adrift in the
// fluid between the two. Touched, it draws back from the touch, and the drawing back travels
// through it and passes.
//
// Nothing passes over it as one front, filling or letting go. It is several bladders, and each
// takes what fills it in its own time: the one behind the first port first and the far ones
// last, as it reaches them. Letting go they keep no order at all: each holds as long as it
// holds, and sinks at its own rate. And the bead that stands in a pore is one thing. It comes
// out whole, a little too far, and settles. When what filled it falls away its rim grips it a
// moment; it goes slack at the crown; then it slips back in, slowly and then all at once, and
// no two beads go together.
//
// A cell that is closed with a veil (see `Wall.veiled`) is not a pore. The skin under one rises
// as far as the veil, which is set back behind the ribs, and is held there: it has no cap, and
// nothing rooted in it may leave by that cell.
//
// And it has a heart (see pulse.ts). Lying back, each of its bladders swells a little on the beat and sinks again, one
// after another, from the one behind its first port round to the far side: so the body is never still, and never all
// of it moving at once. A cap that stands out through a port throbs with it.

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { former, type Recipe, type Wall } from './shell';
import { noise3, rng } from './rng';
import { lit, patch } from './light';
import { atRest, skinned, type Dress } from './skin';
import { normalsInto } from './normals';
import { lch, toLch } from './colour';
import type { Pulse } from './pulse';

export interface Chamber {
  /** the direction of the port it is anchored to */
  dir: THREE.Vector3;
  /** how full: 0 lying back, 1 fully out; it may pass either a little */
  fill: number;
  vel: number;
  /** how much it takes to fill it, and how quickly it answers */
  size: number;
  pace: number;
}

export interface Tissue {
  mesh: THREE.Mesh;
  chambers: Chamber[];
  /** what the source is giving the whole body, 0 to 1 */
  pressure: number;
  /** load it: the leading chamber takes the pressure first, and the next only what is left.
   *  The lead passes to the next chamber each time, unless one is named. */
  press(amount?: number, at?: number): void;
  /** kept loaded at least this much for as long as it is set: a lobe held out to another body */
  hold: number;
  /** how much of another body's pearl gel it has taken in, 0 to 1; it shows as pale veins */
  pearl: number;
  /** how large it is within its form, 0 to 1: drawn in along the form itself, so that in a wound body it stays in its tube. 1 unless it is growing, or drawing in to push */
  size: number;
  /** how far it is to stand out through every pore of the wall, 0 to 1. It comes to this slowly, bladder by bladder from its first port outward, and goes back more slowly, each bladder and each bead in its own time */
  bloom: number;
  /** it is touched at a point (in the body's own space), as hard as `power` (0..1), on a body `radius` across: it draws in there, and that travels */
  flinch(at: THREE.Vector3, power: number, radius: number): void;
  /** where the top of a chamber's cap is just now, in the body's own space */
  apex(k: number, out: THREE.Vector3): THREE.Vector3;
  /** the skin as it is just now, for smaller things to ride on */
  skin: Skin;
  /** points of the skin that keep away from the ports: in the creases between bladders, or on their crowns. With `open`, only points that lie under an open cell of the wall: where a thing may leave the body */
  spots(where: 'creases' | 'crowns', count: number, seed: number, apart: number, open?: boolean): number[];
  step(dt: number, secs: number): void;
  dispose(): void;
}

/** A moving surface: where each of its points is, and which way each faces. */
export interface Skin { pos: Float32Array; normals(): Float32Array }

const sm = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const DEEP = new THREE.Color(0x5e150f), OUT = new THREE.Color(0xf0875a), PEARL = new THREE.Color(0xc9dbe0);

/** The colours bladders are given when none are asked for: the ones at the ports first, then the ones between. */
const TINTS = [0xc8553a, 0xd9963a, 0x7c3f72, 0xb44a63];

/** a colour's own hue, at a part of its lightness and of its strength */
const ownShade = (c: THREE.Color, light: number, strong: number) => { const [L, C, h] = toLch(c.getHex()); return new THREE.Color(lch(L * light, C * strong, h)); };

/**
 * `soft`: its colours are found from its own and not from blood. Deep in its creases it is its own colour, deeper;
 * stretched thin it is that colour with light through it. Left out, its creases are dark red and its caps flush coral,
 * as they always did.
 */
export function growTissue(R: Recipe, wall: Wall, tints: number[] = TINTS, dress?: Dress, heart?: Pulse, soft = false): Tissue {
  const base = new THREE.IcosahedronGeometry(1, 56);
  base.deleteAttribute('uv');
  base.deleteAttribute('normal');
  const geo = mergeVertices(base, 1e-5);
  base.dispose();
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const pos = posAttr.array as Float32Array;
  const n = pos.length / 3;
  const dirs = pos.slice();
  const form = former(R.form, R.seed);

  const S = wall.sites.length;
  // (which cell a point lies under is asked on the ball the wall is even on: for most bodies that is the ball it is, for a wound one it is not; see `former`)
  const even = new THREE.Vector3(), evenly = (x: number, y: number, z: number) => (form.round ? form.round(even.set(x, y, z), even) : even.set(x, y, z));
  const site = new Float32Array(S * 3);
  wall.sites.forEach((p, i) => { evenly(p.x, p.y, p.z); site[i * 3] = even.x; site[i * 3 + 1] = even.y; site[i * 3 + 2] = even.z; });

  // the middle of each opening (a port is several cells joined, and has one middle)
  const mid = new Float32Array(S * 3);
  wall.sites.forEach((p, i) => { const g = wall.group[i]; mid[g * 3] += p.x; mid[g * 3 + 1] += p.y; mid[g * 3 + 2] += p.z; });
  for (let g = 0; g < S; g++) {
    const l = Math.hypot(mid[g * 3], mid[g * 3 + 1], mid[g * 3 + 2]) || 1;
    mid[g * 3] /= l; mid[g * 3 + 1] /= l; mid[g * 3 + 2] /= l;
  }

  // what each point lies under: which opening, how far from its rim, and which way is out from its middle
  const under = new Int32Array(n), edge = new Float32Array(n), tan = new Float32Array(n * 3), wallR = new Float32Array(n);
  // (and the point of the skin that lies nearest the middle of each opening: where its bead is read)
  const widest = new Float32Array(S), crest = new Int32Array(S).fill(-1);
  const d = new THREE.Vector3();
  for (let v = 0; v < n; v++) {
    const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
    evenly(x, y, z);
    const ex = even.x, ey = even.y, ez = even.z;
    let best = -2, bi = 0;
    for (let j = 0; j < S; j++) {
      const c = ex * site[j * 3] + ey * site[j * 3 + 1] + ez * site[j * 3 + 2];
      if (c > best) { best = c; bi = j; }
    }
    const g = wall.group[bi];
    let other = -2;
    for (let j = 0; j < S; j++) {
      if (wall.group[j] === g) continue;
      const c = ex * site[j * 3] + ey * site[j * 3 + 1] + ez * site[j * 3 + 2];
      if (c > other) other = c;
    }
    under[v] = g;
    edge[v] = other > -2 ? (Math.acos(Math.min(1, other)) - Math.acos(Math.min(1, best))) / 2 : 1;
    if (edge[v] > widest[g] || crest[g] < 0) { widest[g] = Math.max(widest[g], edge[v]); crest[g] = v; }
    const mx = mid[g * 3], my = mid[g * 3 + 1], mz = mid[g * 3 + 2], md = x * mx + y * my + z * mz;
    let tx = x - mx * md, ty = y - my * md, tz = z - mz * md;
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    tan[v * 3] = tx; tan[v * 3 + 1] = ty; tan[v * 3 + 2] = tz;
    wallR[v] = form.radius(d.set(x, y, z));
  }

  // the chambers: one to a port. A shell with no ports gives up its widest openings.
  const middle = (g: number) => {
    const m = new THREE.Vector3();
    wall.sites.forEach((p, i) => { if (wall.group[i] === g) m.add(p); });
    return m.normalize();
  };
  let ports: number[] = wall.ports.map((c) => wall.group[c]);
  if (ports.length === 0) {
    const byWidth = [...new Set(wall.group)].sort((a, b) => widest[b] - widest[a]);
    const taken: THREE.Vector3[] = [];
    for (const g of byWidth) {
      const m = middle(g);
      if (taken.some((t) => t.angleTo(m) < 1.1)) continue;
      taken.push(m);
      ports.push(g);
      if (taken.length === 3) break;
    }
  }
  ports = [...new Set(ports)];
  const chambers: Chamber[] = ports.map((g, k) => ({ dir: middle(g), fill: 0, vel: 0, size: 0.55, pace: 2.5 + 0.45 * k }));
  const K = chambers.length;

  // Lying back it is not a ball: it is several bladders pressed together round a darker middle,
  // one behind each port and a few more between, with creases where they meet.
  const rand = rng(R.seed + 77);
  const sacs: THREE.Vector3[] = chambers.map((c) => c.dir.clone());
  for (let tries = 0; sacs.length < K + 7 && tries < 400; tries++) {
    const y = rand() * 2 - 1, a = rand() * Math.PI * 2, c = Math.sqrt(1 - y * y);
    const p = new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c);
    if (sacs.every((q) => q.angleTo(p) > 0.75)) sacs.push(p);
  }
  const sac = new Float32Array(n), own = new Int16Array(n);
  // (and how much of each bladder a point is: all of the one it lies in, and across a crease it passes from one to the next
  // with no step, so that two bladders may stand at different heights and the skin between them is still one skin)
  const NS = sacs.length, part = new Float32Array(n * NS), angle = new Float64Array(NS);
  for (let v = 0; v < n; v++) {
    let a1 = 9, a2 = 9;
    sacs.forEach((q, i) => {
      const a = Math.acos(Math.min(1, dirs[v * 3] * q.x + dirs[v * 3 + 1] * q.y + dirs[v * 3 + 2] * q.z));
      angle[i] = a;
      if (a < a1) { a2 = a1; a1 = a; own[v] = i; } else if (a < a2) a2 = a;
    });
    const t = Math.min(1, (a2 - a1) / 2 / 0.3);
    sac[v] = 1 - (1 - t) * (1 - t);
    let sum = 0;
    for (let i = 0; i < NS; i++) { const w = Math.exp(-(angle[i] * angle[i] - a1 * a1) / 0.08); part[v * NS + i] = w; sum += w; }
    for (let i = 0; i < NS; i++) part[v * NS + i] /= sum;
  }

  // how much of each chamber's filling reaches each point, and how far a point can be pushed out
  const share = new Float32Array(n * K), rest = new Float32Array(n), dome = new Float32Array(n), cap = new Float32Array(n), lean = new Float32Array(n);
  // (how near the middle of its opening a point is, 0 at the rim to 1: where a cap goes slack first)
  const crown = new Float32Array(n);
  const lying = R.inner > 0 ? R.inner - 0.12 : 0.66;
  // (a rib is as thick on a narrow body as on a wide one: so it takes up more of a narrow one)
  const margin = (R.rib * Math.sqrt(R.flat) * 1.6 + 0.006) * form.fine;
  const underside = Math.max(0.72, 1 - ((R.rib / Math.sqrt(R.flat)) * 1.5 + 0.012) * form.fine);
  // The cells that are closed with a veil, and how high the skin may rise under each: to the veil's own underside at
  // its middle, where it is set back the furthest (see `Recipe.sag`), less the veil's thickness and a little air; and
  // less again by as much as the whole body may be swollen (see `swell` in stage.ts), so that swollen it is still under.
  const roofOf = new Map<number, number>();
  if (wall.veiled?.length) {
    const p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
    for (const c of wall.veiled) {
      const s = wall.sites[c], lifted = Math.max(0.05, form.place(s, 1, 0.1, p1).distanceTo(form.place(s, 1, 0, p0)) / 0.1);
      roofOf.set(wall.group[c], Math.min(underside, (1 - ((R.sag ?? 0.055) + 0.022) / lifted / form.radius(s)) / 1.075));
    }
  }
  // (how high each point may rise: to the underside of the ribs, or of a veil)
  const roofAt = new Float64Array(n).fill(underside), shut = new Uint8Array(n);
  for (let v = 0; v < n; v++) {
    const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
    let most = 0;
    for (let k = 0; k < K; k++) {
      const c = chambers[k].dir;
      const near = Math.max(0, 1 - Math.acos(Math.min(1, x * c.x + y * c.y + z * c.z)) / 1.05);
      const w = under[v] === ports[k] ? 1 : 0.6 * near * near * (3 - 2 * near);
      share[v * K + k] = w;
      if (w > most) most = w;
    }
    rest[v] = lying * (0.8 + 0.24 * sac[v] + 0.05 * noise3(x * 2.4 + 5, y * 2.4 + 5, z * 2.4 + 5, R.seed + 9)) + 0.05 * most;
    const wide = widest[under[v]];
    const t = wide > margin ? Math.min(1, Math.max(0, (edge[v] - margin) / (wide - margin))) : 0;
    cap[v] = Math.sqrt(1 - (1 - t) * (1 - t));
    crown[v] = t * t;
    dome[v] = Math.min(wide, 0.36) * cap[v] * (ports.includes(under[v]) ? 1.05 : 0.85);
    lean[v] = dome[v] * (1 - t);
    const veil = roofOf.get(under[v]);
    if (veil !== undefined) { shut[v] = 1; roofAt[v] = Math.max(rest[v], veil); cap[v] = dome[v] = lean[v] = crown[v] = 0; }
  }
  // Its heart. The beat starts behind its first port and crosses the body from there. Each bladder takes it whole, as
  // late as its own middle is: its crown rises, and the creases where it meets its neighbours do not, so it is seen
  // to swell. No point rises further than there is room for under the wall it lies behind.
  const lateSac = new Float32Array(sacs.length), swell = new Float32Array(sacs.length), rise = new Float32Array(n), out0 = new THREE.Vector3();
  let lateMid = 0;
  if (heart) {
    const p = new THREE.Vector3(), seats: number[] = [];
    // (where it lies: a scatter of points over it, as it is lying back)
    for (let v = 0; v < n; v += 97) { form.put(p.set(dirs[v * 3], dirs[v * 3 + 1], dirs[v * 3 + 2]), wallR[v] * rest[v], out0); seats.push(out0.x, out0.y, out0.z); }
    heart.seat(seats);
    if (K > 0) { form.put(chambers[0].dir, form.radius(chambers[0].dir), p); heart.aim(p.x, p.y, p.z); }
    sacs.forEach((q, i) => { form.put(q, form.radius(q) * lying, p); lateSac[i] = heart.late(p.x, p.y, p.z); });
    lateMid = heart.spread / 2;
    const roof = (R.inner > 0 ? R.inner : underside) - 0.02;
    for (let v = 0; v < n; v++) rise[v] = Math.max(0, Math.min(0.1 * lying, 0.85 * ((shut[v] ? Math.min(roof, roofAt[v] - 0.02) : roof) - rest[v]))) * sac[v];
  }

  const colour = new Float32Array(n * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  // how thin it is stretched at each point, 0 to 1: lying back it is thick, and nothing is seen through it
  const thin = new Float32Array(n);
  geo.setAttribute('aThin', new THREE.BufferAttribute(thin, 1));
  // The bloom, bladder by bladder: how far each has taken it, how long each has still to wait before it moves, and how
  // quickly it then goes. And how late it comes to each as the body fills: it starts behind the first port and goes round
  // the body from there.
  const sacOpen = new Float32Array(NS), sacWait = new Float32Array(NS), sacPace = new Float32Array(NS).fill(2.6), sacLate = new Float32Array(NS);
  if (K > 0) sacs.forEach((q, i) => { sacLate[i] = q.angleTo(chambers[0].dir) / Math.PI; });
  // The bead in each opening: how far out it stands (as a chamber's filling is counted), how fast that is changing, how
  // long it has held since what filled it fell away and how long it holds, how slack its crown is, and how quickly it
  // answers, filling and letting go. A small bead is quicker than a wide one, and no two are alike.
  const bead = new Float32Array(S), beadVel = new Float32Array(S), beadHeld = new Float32Array(S), beadWait = new Float32Array(S), slack = new Float32Array(S);
  const beadUp = new Float32Array(S), beadDown = new Float32Array(S);
  // (most let go early and a few hold on: no two the same, and not the same twice)
  const holds = () => 0.1 + 2.6 * Math.random() ** 2;
  // (their chances are a run of their own, so that what is adrift in the body lies where it always lay)
  const each = rng(R.seed + 191);
  for (let g = 0; g < S; g++) {
    const small = 1.25 - 0.5 * Math.min(1, widest[g] / 0.36);
    beadUp[g] = (2.6 + 1.6 * each()) * small; beadDown[g] = (1.5 + 1.4 * each()) * small; beadWait[g] = 0.1 + 2.6 * each() ** 2;
  }
  // (which way it faces is worked out each frame from where it is: see normals.ts)
  const normal = new Float32Array(n * 3), faces = geo.getIndex()!.array;
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));

  // each bladder has a colour of its own, deepest in the creases where it meets its neighbours.
  // The ones behind ports take the first colour; the ones between take the others in turn.
  const shades = (tints.length > 0 ? tints : TINTS).map((h) => new THREE.Color(h));
  // (and stretched thin it is that same colour with light through it: paler, and a little toward coral, as blood shows through skin)
  const lain = new Float32Array(n * 3), most = new Float32Array(n), outs = new Float32Array(n * 3);
  const PALE = new THREE.Color(0xfff1e6), WHITE = new THREE.Color(0xffffff), thinned = new THREE.Color();
  // (a soft body's creases are its own colour, deeper and a little stronger: never so deep that it reads as dark)
  const creases = shades.map((c) => (soft ? ownShade(c, 0.78, 1.3) : DEEP));
  for (let v = 0; v < n; v++) {
    const at = own[v] < K ? 0 : 1 + ((own[v] - K) % Math.max(1, shades.length - 1));
    const c = shades[at] ?? shades[0], deep = creases[at] ?? creases[0];
    const w = 0.12 + 0.72 * sac[v];
    lain[v * 3] = deep.r + (c.r - deep.r) * w; lain[v * 3 + 1] = deep.g + (c.g - deep.g) * w; lain[v * 3 + 2] = deep.b + (c.b - deep.b) * w;
    if (soft) thinned.copy(c).lerp(WHITE, 0.42); else thinned.copy(c).lerp(PALE, 0.3).lerp(OUT, 0.34);
    outs[v * 3] = thinned.r; outs[v * 3 + 1] = thinned.g; outs[v * 3 + 2] = thinned.b;
    for (let k = 0; k < K; k++) most[v] = Math.max(most[v], share[v * K + k]);
  }

  // the point of the skin that lies under the middle of each port, and where another's gel would run
  const top = chambers.map((c) => {
    let best = -2, bi = 0;
    for (let v = 0; v < n; v++) {
      const dot = dirs[v * 3] * c.dir.x + dirs[v * 3 + 1] * c.dir.y + dirs[v * 3 + 2] * c.dir.z;
      if (dot > best) { best = dot; bi = v; }
    }
    return bi;
  });
  const vein = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const w = Math.abs(noise3(dirs[v * 3] * 6 + 3, dirs[v * 3 + 1] * 6 + 3, dirs[v * 3 + 2] * 6 + 3, R.seed + 21));
    vein[v] = 1 - sm(0.03, 0.2, w);
  }

  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.34,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
    sheen: 0.6,
    sheenColor: soft ? shades[0].clone().lerp(WHITE, 0.6) : 0xffb08a,
    emissive: soft ? ownShade(shades[0], 0.5, 1).multiplyScalar(0.12) : 0x240604,
    envMapIntensity: 1.1,
    // (it is drawn as a thing that can be seen through, though lying back nothing is: see below)
    transparent: true,
  });
  // light gets into a membrane and comes out at its edges: it glows where it turns away from the eye
  patch(mat, 'tissue', (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aThin;\nvarying float vThin;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvThin = aThin;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vThin;')
      // Stretched thin it can be seen into, where it faces the eye. Where it turns away it is looked through
      // along its length, and is solid; and whatever is marked on its skin is in the skin, and stays.
      .replace('#include <color_fragment>', '#include <color_fragment>\n' +
        '{ float tsFace = abs(dot(normalize(vNormal), normalize(vViewPosition)));\n' +
        '  float tsClear = vThin * 0.74 * smoothstep(0.12, 0.8, tsFace) * (1.0 - 0.85 * clamp(ltMark, 0.0, 1.0));\n' +
        '  diffuseColor.a *= 1.0 - tsClear; }')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n{ float turn = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
          '  totalEmissiveRadiance += diffuseColor.rgb * pow(turn, 2.4) * 0.55; }',
      );
  });
  // (its skin is drawn from the way each point faces out of the body's middle, so it swells with the bladders)
  atRest(geo, dirs);
  if (dress) skinned(mat, dress.skin, dress);
  mat.userData.pearl = mat.iridescence * 0.55;
  lit(mat, 'flesh', dress?.glow);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  // (before anything else that is seen through, so that mist and a clear skeleton are drawn over it and not under)
  mesh.renderOrder = -1;

  // What is inside it. A deeper body, darker, with vessels on it that carry light: it is what is seen
  // through the skin where the skin is stretched thin. And between the two, in the fluid, small clear
  // vesicles adrift, which are carried out into a cap as it fills.
  const deepGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 14); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-5); g.dispose(); return m; })();
  {
    const at = deepGeo.getAttribute('position') as THREE.BufferAttribute, p = new THREE.Vector3(), q = new THREE.Vector3();
    const rests = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i).normalize();
      rests[i * 3] = p.x; rests[i * 3 + 1] = p.y; rests[i * 3 + 2] = p.z;
      let a1 = 9, a2 = 9;
      for (const s of sacs) { const a = p.angleTo(s); if (a < a1) { a2 = a1; a1 = a; } else if (a < a2) a2 = a; }
      const t = Math.min(1, (a2 - a1) / 2 / 0.3), fat = 1 - (1 - t) * (1 - t);
      form.put(p, form.radius(p) * lying * (0.8 + 0.24 * fat) * 0.7, q);
      at.setXYZ(i, q.x, q.y, q.z);
    }
    deepGeo.computeVertexNormals();
    atRest(deepGeo, rests);
  }
  const deepShade = soft ? ownShade(shades[Math.min(1, shades.length - 1)], 0.74, 1.25) : shades[Math.min(1, shades.length - 1)].clone().lerp(DEEP, 0.45);
  const deepMat = new THREE.MeshPhysicalMaterial({ color: deepShade, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3, emissive: deepShade.clone().multiplyScalar(0.5), envMapIntensity: 0.8 });
  skinned(deepMat, 'veined', { second: soft ? ownShade(deepShade, 0.8, 1.1) : DEEP, vein: dress?.pale ?? 0xffd9c2, pale: dress?.pale ?? 0xffd9c2 });
  lit(deepMat, 'flesh', dress?.glow);
  const deep = new THREE.Mesh(deepGeo, deepMat);
  deep.frustumCulled = false;
  mesh.add(deep);

  const DRIFT = 110;
  const driftGeo = new THREE.IcosahedronGeometry(1, 2);
  const driftMat = new THREE.MeshPhysicalMaterial({ color: dress?.pale ?? 0xffe2d0, roughness: 0.15, clearcoat: 1, emissive: new THREE.Color(dress?.pale ?? 0xffe2d0).multiplyScalar(0.35), envMapIntensity: 1.4 });
  lit(driftMat, 'small');
  const drift = new THREE.InstancedMesh(driftGeo, driftMat, DRIFT);
  drift.frustumCulled = false;
  mesh.add(drift);
  // each vesicle: the point of the skin it lies under, where the deeper body is below that, how far between the two it floats, its size, and its own time
  const under0 = new Int32Array(DRIFT), floor = new Float32Array(DRIFT * 3), depth = new Float32Array(DRIFT), big = new Float32Array(DRIFT), own0 = new Float32Array(DRIFT);
  {
    const p = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i < DRIFT; i++) {
      // (half of them gather behind the ports, where they will be seen first)
      let v = Math.floor(rand() * n);
      if (i % 2 === 0 && K > 0) for (let tries = 0; tries < 40 && most[v] < 0.75; tries++) v = Math.floor(rand() * n);
      under0[i] = v;
      p.set(dirs[v * 3], dirs[v * 3 + 1], dirs[v * 3 + 2]);
      form.put(p, wallR[v] * rest[v] * 0.72, q);
      floor[i * 3] = q.x; floor[i * 3 + 1] = q.y; floor[i * 3 + 2] = q.z;
      depth[i] = 0.3 + 0.55 * rand();
      big[i] = 0.011 + 0.02 * rand() * rand();
      own0[i] = rand() * 6.283;
    }
  }
  const one = new THREE.Matrix4();

  let want = 0, held = 0, lead = 0;
  // what the bloom was last set to, and the last touch: where, how long ago (below 0, none), how hard, and on how large a body
  let aimed = 0, stirAge = -1, stirPow = 0, stirRad = 1;
  const stirAt = new THREE.Vector3(), stirWay = new THREE.Vector3();
  let stepDt = 0, blooming = false;
  /** what fills a point of the skin: the chamber it has most of, the pressure of the whole, and as much of the bloom as its bladders have taken */
  const filled = (v: number, base: number) => {
    let f = 0;
    for (let k = 0; k < K; k++) {
      const w = chambers[k].fill * share[v * K + k];
      if (Math.abs(w) > Math.abs(f)) f = w;
    }
    f += base;
    if (!blooming) return f;
    let ob = 0;
    for (let i = 0, o = v * NS; i < NS; i++) ob += part[o + i] * sacOpen[i];
    return ob > 0.002 ? Math.max(f, 0.9 * ob) : f;
  };
  /** how far a touch has drawn a point in just now, 0 to 1: first where it fell, then further off, and each part lets go in its turn */
  const drawnAt = (v: number) => {
    if (stirAge < 0) return 0;
    const o = v * 3, far = Math.hypot(pos[o] - stirAt.x, pos[o + 1] - stirAt.y, pos[o + 2] - stirAt.z) / stirRad, ts = stirAge - far / 0.85;
    return ts > 0 ? stirPow * Math.exp(-0.3 * far) * sm(0, 0.14, ts) * (1 - sm(0.5, 3.4, ts)) : 0;
  };
  /** a bead comes to what it is given as a soft thing does: it goes a little past, once, and settles */
  const sprung = (g: number, to: number, pace: number, damp: number) => {
    for (let s = 0, h = stepDt / 2; s < 2; s++) { beadVel[g] += (pace * pace * (to - bead[g]) - 2 * damp * pace * beadVel[g]) * h; bead[g] += beadVel[g] * h; }
  };
  const out = new THREE.Vector3();

  const tissue: Tissue = {
    mesh, chambers, pressure: 0, hold: 0, pearl: 0, bloom: 0, size: 1,
    flinch(at, power, radius) { stirAt.copy(at); stirAge = 0; stirPow = power; stirRad = radius; },
    press(amount = 1, at) {
      want = Math.min(1.7, want + amount);
      // (the lead passes to the next chamber only once the last has let go: pressure never hops from one to another)
      if (at !== undefined) lead = at; else if (held < 0.08) lead = (lead + 1) % Math.max(1, K);
    },
    apex(k, to) {
      const v = top[k];
      return to.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
    },
    skin: { pos, normals: () => normal },
    spots(where, count, seed, apart, open = false) {
      // taken in a shuffled order, so they fall in loose clumps and not in rows
      const pick = rng(seed), order = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(pick() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const got: number[] = [], near = Math.cos(apart);
      for (const v of order) {
        if (got.length >= count) break;
        if (most[v] > 0.08 || (open && shut[v])) continue;
        if (where === 'creases' ? sac[v] > 0.3 : sac[v] < 0.72) continue;
        const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
        if (noise3(x * 3.2 + 1, y * 3.2 + 1, z * 3.2 + 1, seed) < 0) continue;
        if (got.some((g) => x * dirs[g * 3] + y * dirs[g * 3 + 1] + z * dirs[g * 3 + 2] > near)) continue;
        got.push(v);
      }
      return got;
    },
    step(dt, secs) {
      // what was pressed in is held a while, then let go, quickly at the last
      want *= Math.exp(-dt / (want > 0.3 ? 6 : 1));
      if (want < tissue.hold) want = tissue.hold;
      held += (want - held) * (1 - Math.exp(-dt / (want > held ? 0.8 : 0.7)));
      let left = held;
      for (let i = 0; i < K; i++) {
        const c = chambers[(lead + i) % K];
        const target = Math.min(1.05, left / c.size);
        left = Math.max(0, left - target * c.size);
        for (let s = 0, h = dt / 4; s < 4; s++) {
          // (it comes to what it is given and settles there: it goes a little past, once, and does not shake)
          c.vel += (c.pace * c.pace * (target - c.fill) - 2 * 0.8 * c.pace * c.vel) * h;
          c.fill += c.vel * h;
        }
      }

      // The bloom comes on over some seconds and is let go over more; touched, it is let go at once. Each bladder takes it
      // in its own time (see the head of this file): when it is set, each is given how long it waits and how quickly it
      // then goes. Filling, that is by how far it lies from the first port. Letting go, it is by nothing but chance.
      if (stirAge >= 0 && (stirAge += dt) > 7) stirAge = -1;
      const shut = stirAge >= 0 && stirAge < 3, aim = shut ? 0 : tissue.bloom;
      if (Math.abs(aim - aimed) > 0.2) {
        const up = aim > aimed;
        if (shut) stirWay.copy(stirAt).normalize();
        for (let i = 0; i < NS; i++) {
          sacWait[i] = shut ? 0.5 * (sacs[i].angleTo(stirWay) / Math.PI) : up ? 2.6 * sacLate[i] + 0.4 * Math.random() : 0.2 + 2.8 * Math.random() ** 1.5;
          sacPace[i] = shut ? 0.5 + 0.4 * Math.random() : up ? 1.1 + 0.7 * Math.random() : 2 + 2.2 * Math.random();
        }
      }
      aimed = aim;
      blooming = false;
      for (let i = 0; i < NS; i++) {
        if (sacWait[i] > 0) sacWait[i] -= dt;
        else sacOpen[i] += (aim - sacOpen[i]) * (1 - Math.exp(-dt / sacPace[i]));
        if (sacOpen[i] > 0.002) blooming = true;
      }
      const base = tissue.pressure * 0.3;
      // Its beads. Each is given what fills the skin at its middle, and comes to that in its own way.
      stepDt = dt;
      for (let g = 0; g < S && dt > 0; g++) {
        const v = crest[g];
        if (v < 0) continue;
        const touched = drawnAt(v), to = filled(v, base) * (1 - touched), gap = to - bead[g];
        let sag = 0;
        // (its rim can grip it only while the body under it is still up against the wall, and not when it is touched)
        if (gap < -0.03 && touched < 0.12 && to > 0.3 && (beadHeld[g] += dt) < beadWait[g]) {
          // what filled it has fallen away, and its rim grips it: it gives a very little, goes slack at the crown, and holds
          bead[g] += gap * (1 - Math.exp(-dt / 7)); beadVel[g] = 0;
          sag = 0.24 * Math.min(1, beadHeld[g] / Math.max(0.25, beadWait[g]));
        } else if (gap < -0.03) {
          // then it goes: slowly, and then all at once, a little too far, and settles
          beadHeld[g] = Math.max(beadHeld[g], beadWait[g]);
          sprung(g, to, beadDown[g] * (touched > 0.12 ? 2 : 1), 0.6);
        } else {
          // (once it has settled, how long it holds next time is thrown afresh)
          if (beadHeld[g] > 0 && Math.abs(beadVel[g]) < 0.05) { beadHeld[g] = 0; beadWait[g] = holds(); }
          sprung(g, to, beadUp[g], 0.8);
        }
        const loose = Math.max(sag, Math.min(0.5, 0.42 * Math.max(0, -beadVel[g])));
        slack[g] += (loose - slack[g]) * (1 - Math.exp(-dt / (loose > slack[g] ? 0.12 : 0.6)));
      }
      if (heart) for (let i = 0; i < swell.length; i++) swell[i] = heart.beat(lateSac[i]);
      for (let v = 0; v < n; v++) {
        // touched, it draws in: first where the touch fell, then further off, and each part lets go in its turn
        const drawn = drawnAt(v), f = filled(v, base) * (1 - drawn), g = under[v], fb = bead[g];
        const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
        const breath = 0.012 * Math.sin(secs * 0.9 + x * 3.1 + y * 2.3 + z * 2.7), beat = swell[own[v]], up = rise[v] * beat;
        // The skin rises to the underside of the wall by what fills it there, which changes smoothly from place to
        // place. The cap that stands out of an opening is its bead's: all of it comes out together and all of it lets
        // go together, and letting go it is slack at the crown before it is in.
        const a = f > 0 ? sm(0, 0.5, f) : 0, b = fb > 1 ? 1 + (fb - 1) * 0.8 : sm(0.35, 1, fb);
        let rho = rest[v] * (f < 0 ? 1 + 0.25 * Math.max(-0.4, f) : 1) + (breath + up) * (1 - a) + a * (roofAt[v] - rest[v]) + b * dome[v] * (1 + 0.06 * beat) * (1 - slack[g] * crown[v]);
        rho *= 1 - 0.15 * drawn;
        // above the wall a cap spreads wider than the opening it came through
        const push = 0.9 * b * lean[v];
        d.set(x, y, z);
        if (push > 0) d.set(x + tan[v * 3] * push, y + tan[v * 3 + 1] * push, z + tan[v * 3 + 2] * push).normalize();
        form.put(d, wallR[v] * rho * tissue.size, out);
        pos[v * 3] = out.x; pos[v * 3 + 1] = out.y; pos[v * 3 + 2] = out.z;
        // stretched thin it lets more light through: deep lying back, its own colour paled where it is out
        const q = Math.min(1, 0.16 * a + 0.84 * Math.min(1, b) * cap[v]);
        thin[v] = Math.min(1, b) * cap[v];
        const lr = lain[v * 3], lg = lain[v * 3 + 1], lb = lain[v * 3 + 2];
        let cr = lr + (outs[v * 3] - lr) * q, cg = lg + (outs[v * 3 + 1] - lg) * q, cb = lb + (outs[v * 3 + 2] - lb) * q;
        if (tissue.pearl > 0) {
          const pw = Math.min(1, tissue.pearl * 1.6) * vein[v] * (0.35 + 0.65 * sac[v]);
          cr += (PEARL.r - cr) * pw; cg += (PEARL.g - cg) * pw; cb += (PEARL.b - cb) * pw;
        }
        colour[v * 3] = cr; colour[v * 3 + 1] = cg; colour[v * 3 + 2] = cb;
      }
      posAttr.needsUpdate = true;
      geo.getAttribute('color').needsUpdate = true;
      geo.getAttribute('aThin').needsUpdate = true;
      normalsInto(pos, faces, normal);
      geo.getAttribute('normal').needsUpdate = true;
      // (what is inside it is there once it is its full size, or nearly)
      deep.visible = drift.visible = tissue.size > 0.94;
      // (the deeper body is the heart itself: it beats a moment before the skin over it does)
      if (heart) deep.scale.setScalar(1 + 0.045 * heart.beat(lateMid - 0.12));
      // what is adrift in it keeps between the deeper body and the skin, wherever the skin is just now, and is never quite still
      for (let i = 0; i < DRIFT && drift.visible; i++) {
        const o = under0[i] * 3, g = i * 3, t = depth[i] + 0.08 * Math.sin(secs * 0.31 + own0[i]);
        const bob = 0.012 * Math.sin(secs * 0.47 + own0[i] * 2.1), s = big[i] * (1 + 0.12 * Math.sin(secs * 0.8 + own0[i] * 3.3));
        one.makeScale(s, s, s).setPosition(
          floor[g] + (pos[o] - floor[g]) * t + bob,
          floor[g + 1] + (pos[o + 1] - floor[g + 1]) * t + 0.012 * Math.sin(secs * 0.39 + own0[i]),
          floor[g + 2] + (pos[o + 2] - floor[g + 2]) * t - bob,
        );
        drift.setMatrixAt(i, one);
      }
      drift.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      deepGeo.dispose(); deepMat.dispose();
      driftGeo.dispose(); driftMat.dispose();
    },
  };
  tissue.step(0, 0);
  geo.computeBoundingSphere();
  return tissue;
}
