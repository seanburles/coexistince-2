// Three more ways one body reaches another. A strand, or an arm of gel, is one tube (see
// arm.ts and strands.ts). These are not:
//
//   vines   a handful of fine filaments, let out one after another. Each finds a rib of the
//           other body, curls round it, and holds. What passes runs down them a bead at a time
//   drop    a drop of the body's own, swollen out through a port and let across on a thread.
//           It closes over part of the other body and holds it inside, and what it takes
//           turns in it until it is drawn home
//   swarm   a cloud of small swimmers, each a scrap of the body it left. They cross, settle
//           on the other, take a grain each, and carry it home; or carry grains out
//
// Each answers to the same few words a strand does (reach, neck, take, give), so a meeting
// need not know which it has.

import * as THREE from 'three';
import { lit, patch } from '../body/light';
import { normalsInto } from '../body/normals';
import { rng } from '../body/rng';
import type { Body } from './stage';
import type { Arm } from './arm';

export type Way = 'strand' | 'vines' | 'drop' | 'swarm';

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

/** the way out of a body's middle to the place it touches others with */
const front = (body: Body) => body.mark.clone().sub(body.centre).normalize();

/** Places on the outside of a body's bone that face a given way, in its own space, kept apart from one another. */
function holds(body: Body, toward: THREE.Vector3, count: number, seed: number, spread: number, apart: number): THREE.Vector3[] {
  const g = body.shell.geometry, pos = g.getAttribute('position').array as Float32Array, nor = g.getAttribute('normal').array as Float32Array;
  const n = pos.length / 3, c = body.centre, pick = rng(seed), got: THREE.Vector3[] = [];
  // (where little of it faces that way, it is looked for further round)
  for (let wide = spread, round = 0; got.length < count && round < 4; round++, wide *= 1.6) {
    const min = Math.cos(Math.min(Math.PI, wide));
    for (let tries = 0; got.length < count && tries < count * 500; tries++) {
      const o = Math.floor(pick() * n) * 3;
      const x = pos[o] - c.x, y = pos[o + 1] - c.y, z = pos[o + 2] - c.z, l = Math.hypot(x, y, z) || 1;
      if (l < body.radius * 0.5 || (x * toward.x + y * toward.y + z * toward.z) / l < min) continue;
      // on the outer face of a rib, where it can be got at from that side
      if ((nor[o] * x + nor[o + 1] * y + nor[o + 2] * z) / l < 0.35 || nor[o] * toward.x + nor[o + 1] * toward.y + nor[o + 2] * toward.z < 0.1) continue;
      if (got.some((p) => (p.x - pos[o]) ** 2 + (p.y - pos[o + 1]) ** 2 + (p.z - pos[o + 2]) ** 2 < apart * apart)) continue;
      got.push(new THREE.Vector3(pos[o], pos[o + 1], pos[o + 2]));
    }
  }
  while (got.length < count) got.push(c.clone().addScaledVector(toward, body.radius * 0.7).add(new THREE.Vector3(pick() - 0.5, pick() - 0.5, pick() - 0.5).multiplyScalar(0.2)));
  return got;
}

/** The rib a point of the bone belongs to: the middle of it thereabouts, the way it runs, and how thick it is. */
function ribAt(body: Body, p: THREE.Vector3) {
  const pos = body.shell.geometry.getAttribute('position').array as Float32Array, near = 0.055 * 0.055;
  let m = 0, sx = 0, sy = 0, sz = 0, xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (let o = 0; o < pos.length; o += 3) {
    const x = pos[o] - p.x, y = pos[o + 1] - p.y, z = pos[o + 2] - p.z;
    if (x * x + y * y + z * z > near) continue;
    m++; sx += x; sy += y; sz += z;
    xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z;
  }
  const mid = p.clone(), axis = new THREE.Vector3(0, 1, 0);
  if (m < 6) return { mid, axis, thick: 0.02 };
  const mx = sx / m, my = sy / m, mz = sz / m;
  xx = xx / m - mx * mx; xy = xy / m - mx * my; xz = xz / m - mx * mz; yy = yy / m - my * my; yz = yz / m - my * mz; zz = zz / m - mz * mz;
  // the way it runs is the way its points are most spread
  axis.set(1, 0.7, 0.4);
  for (let i = 0; i < 12; i++) axis.set(xx * axis.x + xy * axis.y + xz * axis.z, xy * axis.x + yy * axis.y + yz * axis.z, xz * axis.x + yz * axis.y + zz * axis.z).normalize();
  const along = xx * axis.x * axis.x + yy * axis.y * axis.y + zz * axis.z * axis.z + 2 * (xy * axis.x * axis.y + xz * axis.x * axis.z + yz * axis.y * axis.z);
  mid.set(p.x + mx, p.y + my, p.z + mz);
  return { mid, axis, thick: clamp(Math.sqrt(Math.max(0, xx + yy + zz - along)), 0.012, 0.045) };
}

function gel(vertexColors = true) {
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.7, sheenColor: 0xffffff, iridescence: 0.5, iridescenceIOR: 1.33, envMapIntensity: 1.4 });
  // gel lets light through: it brightens where it turns away from the eye
  patch(mat, 'arm', (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n{ float turn = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        '  totalEmissiveRadiance += diffuseColor.rgb * (0.2 + pow(turn, 2.0) * 0.6); }',
    );
  });
  return lit(mat, 'flesh');
}

interface Bead { s: number; dir: number; vol: number; other: boolean; arrived?: () => void }

/** Filaments: `count` of them, from the reaching body's bone to ribs of the other, round which they curl. */
export function growTendrils(body: Body, other: Body, colour: string, tip: string, guest: string, count = 9): Arm {
  const N = count, MAIN = 22, WRAP = 12, RINGS = MAIN + WRAP, SIDES = 6, per = RINGS * SIDES;
  const pos = new Float32Array(N * per * 3), nor = new Float32Array(N * per * 3), col = new Float32Array(N * per * 3), index: number[] = [];
  for (let f = 0; f < N; f++) for (let r = 0; r < RINGS - 1; r++) for (let k = 0; k < SIDES; k++) {
    const a = f * per + r * SIDES + k, b = f * per + r * SIDES + ((k + 1) % SIDES);
    index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index);
  const mat = gel();
  mat.emissive.set(colour).multiplyScalar(0.3);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.visible = false;
  body.group.add(mesh);

  const seed = body.recipe.seed * 17 + other.recipe.seed, rand = rng(seed + 3);
  const roots = holds(body, front(body), N, seed, 0.62, 0.07), outs = roots.map((p) => p.clone().sub(body.centre).normalize().lerp(front(body), 0.45).normalize());
  let ends = holds(other, front(other), N, seed + 1, 0.5, 0.08).map((p) => ribAt(other, p));
  const order = roots.map((_, i) => i).sort(() => rand() - 0.5);
  const lines = roots.map((_, i) => ({ delay: (order[i] / N) * 0.42, ph: rand() * TAU, hand: rand() < 0.5 ? 1 : -1, far: 0, grip: 0, beads: [] as Bead[] }));
  const own = new THREE.Color(colour), end = new THREE.Color(tip), strange = new THREE.Color(guest), c = new THREE.Color();
  const M = new THREE.Matrix4(), C = new THREE.Vector3(), AX = new THREE.Vector3(), R = new THREE.Vector3(), W = new THREE.Vector3(), T = new THREE.Vector3(), E = new THREE.Vector3();
  const c1 = new THREE.Vector3(), c2 = new THREE.Vector3(), P = new THREE.Vector3(), D = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), home = new THREE.Vector3();
  for (const p of roots) home.addScaledVector(p, 1 / N);
  let shown = 0, turn = 0;
  const ring = (f: number, r: number, rad: number, shade: number, foreign: number) => {
    c.copy(own).lerp(end, shade).lerp(strange, foreign);
    for (let k = 0; k < SIDES; k++) {
      const a = (k / SIDES) * TAU, ca = Math.cos(a), sa = Math.sin(a), o = (f * per + r * SIDES + k) * 3;
      const nx = U.x * ca + V.x * sa, ny = U.y * ca + V.y * sa, nz = U.z * ca + V.z * sa;
      pos[o] = P.x + nx * rad; pos[o + 1] = P.y + ny * rad; pos[o + 2] = P.z + nz * rad;
      nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
      col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
    }
  };
  const pickLine = () => {
    for (let i = 0; i < N; i++) { const l = lines[(turn + i) % N]; if (l.grip > 0.5) { turn = (turn + i + 1) % N; return l; } }
    return lines[turn++ % N];
  };

  const self: Arm = {
    mesh, reach: 0, toward: body.mark.clone(), neck: 0, taken: 0, lead: 0,
    tip(_k, to) { return to.copy(home).lerp(self.toward, Math.min(1, self.reach)); },
    take(amount) { pickLine().beads.push({ s: 1, dir: -1, vol: amount * 6, other: true }); self.taken = Math.min(1, self.taken + amount); },
    give(amount, arrived) { pickLine().beads.push({ s: 0.02, dir: 1, vol: amount, other: false, arrived }); },
    aim(dir) { ends = holds(other, dir, N, seed + 1, 0.5, 0.08).map((p) => ribAt(other, p)); },
    step(dt, secs) {
      shown += (self.reach - shown) * (1 - Math.exp(-dt / 0.12));
      let out = shown > 0.01;
      for (const l of lines) if (l.far > 0.01) out = true;
      mesh.visible = out;
      if (!out) { for (const l of lines) l.far = l.grip = 0; return; }
      M.copy(body.group.matrixWorld).invert().multiply(other.group.matrixWorld);
      for (let f = 0; f < N; f++) {
        const l = lines[f], root = roots[f], h = ends[f];
        l.far += (clamp(shown * 1.42 - l.delay) - l.far) * (1 - Math.exp(-dt / 0.22));
        const holding = l.far > 0.97 && self.neck < 0.35;
        l.grip += ((holding ? 1 : 0) - l.grip) * (1 - Math.exp(-dt / (holding ? 0.8 : 0.3)));
        for (let i = l.beads.length - 1; i >= 0; i--) {
          const b = l.beads[i];
          b.s += b.dir * dt * 0.36;
          if (b.s > 1) { b.arrived?.(); l.beads.splice(i, 1); } else if (b.s < 0) l.beads.splice(i, 1);
        }
        // the rib it is making for, as it stands just now, and the side of it that faces this way
        C.copy(h.mid).applyMatrix4(M);
        AX.copy(h.axis).transformDirection(M);
        R.copy(root).sub(C);
        R.addScaledVector(AX, -R.dot(AX)).normalize();
        W.crossVectors(AX, R);
        const round = h.thick + 0.011;
        T.copy(C).addScaledVector(R, round);
        E.copy(root).lerp(T, ease(l.far));
        const len = E.distanceTo(root), loose = 1 - 0.8 * l.grip;
        c1.copy(root).addScaledVector(outs[f], len * 0.42);
        c2.copy(E).addScaledVector(D.copy(T).sub(root).normalize(), -len * 0.28);
        // it feels about as it goes, and is still once it holds
        c2.x += 0.06 * loose * Math.sin(secs * 1.1 + l.ph); c2.y += 0.06 * loose * Math.sin(secs * 0.83 + l.ph * 2); c2.z += 0.05 * loose * Math.cos(secs * 0.97 + l.ph);
        for (let r = 0; r < MAIN; r++) {
          const t = r / (MAIN - 1), m = 1 - t;
          P.set(0, 0, 0).addScaledVector(root, m * m * m).addScaledVector(c1, 3 * m * m * t).addScaledVector(c2, 3 * m * t * t).addScaledVector(E, t * t * t);
          D.set(0, 0, 0).addScaledVector(root, -3 * m * m).addScaledVector(c1, 3 * m * m - 6 * m * t).addScaledVector(c2, 6 * m * t - 3 * t * t).addScaledVector(E, 3 * t * t).normalize();
          U.crossVectors(D, Math.abs(D.y) < 0.9 ? V.set(0, 1, 0) : V.set(1, 0, 0)).normalize();
          V.crossVectors(D, U);
          let rad = (0.017 * (1 - 0.5 * t) + 0.003) * Math.min(1, l.far * 6);
          rad *= 1 - self.neck * 0.8 * Math.exp(-(((t - 0.8) / 0.08) ** 2));
          let swell = 0, foreign = 0;
          for (const b of l.beads) { const w = Math.exp(-(((t - b.s) / 0.06) ** 2)); swell += w * Math.min(1, b.vol); if (b.other) foreign = Math.max(foreign, w); }
          ring(f, r, rad * (1 + 1.5 * swell), 0.75 * t, Math.max(foreign, self.taken * 0.4 * (1 - t)));
        }
        // the end of it goes round the rib, once and a little more, as far as it has taken hold
        for (let r = 0; r < WRAP; r++) {
          const k = (r + 1) / WRAP, a = l.hand * l.grip * 1.3 * TAU * k, ca = Math.cos(a), sa = Math.sin(a);
          U.copy(R).multiplyScalar(ca).addScaledVector(W, sa);
          P.copy(E).addScaledVector(U, round).addScaledVector(R, -round).addScaledVector(AX, 0.02 * l.grip * k);
          V.copy(AX);
          ring(f, MAIN + r, 0.0085 * (1 - 0.5 * k) * (r === WRAP - 1 ? 0.3 : 1) * Math.min(1, l.far * 6), 0.75 + 0.25 * k, 0);
        }
      }
      for (const name of ['position', 'normal', 'color']) geo.getAttribute(name).needsUpdate = true;
    },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
  return self;
}

/** A drop: let across on a thread from the reaching body's port, to close over part of the other. */
export function growDrop(body: Body, _other: Body, colour: string, guest: string): Arm {
  const THREAD = 16, HEAD = 26, RINGS = THREAD + HEAD, SIDES = 20, n = RINGS * SIDES;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), index = new Uint16Array((RINGS - 1) * SIDES * 6);
  for (let r = 0, i = 0; r < RINGS - 1; r++) for (let k = 0; k < SIDES; k++) {
    const a = r * SIDES + k, b = r * SIDES + ((k + 1) % SIDES);
    index[i++] = a; index[i++] = b; index[i++] = a + SIDES; index[i++] = b; index[i++] = b + SIDES; index[i++] = a + SIDES;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  // a film of the body's own fluid: clear where it is looked straight through, and bright at its edge
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, side: THREE.DoubleSide, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04,
    iridescence: 0.9, iridescenceIOR: 1.33, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 520, envMapIntensity: 1.9,
  });
  patch(mat, 'drop', (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n{ float dpT = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.a *= 0.3 + 0.7 * pow(dpT, 1.5); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float dpE = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n  totalEmissiveRadiance += diffuseColor.rgb * (0.1 + 0.55 * pow(dpE, 2.2)); }');
  });
  lit(mat, 'flesh');
  const film = new THREE.Mesh(geo, mat);
  film.frustumCulled = false;
  film.renderOrder = 14;
  // what it has taken turns inside it
  const MAX = 12, pearlGeo = new THREE.IcosahedronGeometry(1, 2);
  const pearlMat = lit(new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: 0.35 }), 'small');
  const pearls = new THREE.InstancedMesh(pearlGeo, pearlMat, MAX);
  pearls.frustumCulled = false;
  pearls.count = 0;
  const group = new THREE.Group();
  group.add(film, pearls);
  group.visible = false;
  body.group.add(group);

  const own = new THREE.Color(colour), pale = own.clone().lerp(new THREE.Color(0xfff6ea), 0.5), strange = new THREE.Color(guest), c = new THREE.Color();
  const fixed = body.mark.clone().sub(body.centre).multiplyScalar(0.92).add(body.centre);
  const root = new THREE.Vector3(), H = new THREE.Vector3(), B = new THREE.Vector3(), axis = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), P = new THREE.Vector3(), m = new THREE.Matrix4();
  const inside: { out: boolean; t: number; ph: number; arrived?: () => void }[] = [];
  let shown = 0;

  const self: Arm = {
    mesh: group, reach: 0, toward: body.mark.clone(), neck: 0, taken: 0, lead: 0,
    tip(_k, to) { return to.copy(H); },
    take(amount) { if (inside.length < MAX) inside.push({ out: false, t: 0, ph: Math.random() * TAU }); self.taken = Math.min(1, self.taken + amount); },
    give(_amount, arrived) { if (inside.length < MAX) inside.push({ out: true, t: 0, ph: Math.random() * TAU, arrived }); else arrived(); },
    step(dt, secs) {
      shown += (self.reach - shown) * (1 - Math.exp(-dt / 0.16));
      // a body of chambers lets it out of the lobe it holds through its broadest port
      if (body.tissue) { body.tissue.hold = 0.95 * ease(shown / 0.2); body.tissue.apex(0, root); } else root.copy(fixed);
      group.visible = shown > 0.012;
      if (!group.visible) { H.copy(root); inside.length = 0; pearls.count = 0; return; }
      const swell = ease(shown / 0.22), travel = ease((shown - 0.16) / 0.62), wrap = ease((shown - 0.8) / 0.2);
      const held = inside.filter((p) => !p.out).length;
      const Rh = swell * (0.07 + 0.008 * held) + wrap * 0.19;
      axis.copy(self.toward).sub(root);
      const gap = axis.length() || 1;
      axis.divideScalar(gap);
      // it buds on the port, goes across, and at the last sinks a little way into what it closes over
      H.copy(root).addScaledVector(axis, Math.min(gap, Rh * 0.7) + travel * Math.max(0, gap - Rh * 0.7) + wrap * 0.07);
      B.copy(H).addScaledVector(axis, -Rh * (1 - 0.22 * wrap));
      U.crossVectors(axis, Math.abs(axis.y) < 0.9 ? V.set(0, 1, 0) : V.set(1, 0, 0)).normalize();
      V.crossVectors(axis, U);
      const len = B.distanceTo(root), sag = 0.07 * Math.sin(Math.PI * travel) * len;
      const thin = (t: number) => (0.018 * (1 - 0.3 * t) + 0.004) * (1 - 0.82 * self.neck * Math.exp(-(((t - 0.55) / 0.2) ** 2))) * Math.min(1, swell * 3);
      for (let r = 0; r < RINGS; r++) {
        let rad: number, shade: number;
        if (r < THREAD) {
          const t = r / (THREAD - 1);
          // the thread hangs a little, and sways
          P.copy(root).lerp(B, t).addScaledVector(V, -sag * Math.sin(Math.PI * t)).addScaledVector(U, 0.012 * Math.sin(secs * 1.3 + t * 5) * Math.sin(Math.PI * t));
          rad = thin(t);
          shade = 0.25 + 0.3 * t;
        } else {
          const j = (r - THREAD) / (HEAD - 1), phi = Math.PI * (1 - j);
          P.copy(H).addScaledVector(axis, Rh * Math.cos(phi) * (1 - 0.22 * wrap));
          rad = Math.max(j < 0.5 ? thin(1) * (1 - j * 2) : 0, Rh * Math.sin(phi) * (1 + 0.12 * wrap));
          if (r === RINGS - 1) rad = 0.0005;
          shade = 0.55 + 0.25 * Math.sin(phi);
        }
        c.copy(own).lerp(pale, shade).lerp(strange, r < THREAD ? 0 : Math.min(0.55, held * 0.1));
        const wob = r < THREAD ? 0 : Math.min(1, Rh / 0.09);
        for (let k = 0; k < SIDES; k++) {
          const a = (k / SIDES) * TAU, ca = Math.cos(a), sa = Math.sin(a), o = (r * SIDES + k) * 3;
          // it is never quite round: it trembles as anything does that is held by its own skin
          const w = rad * (1 + wob * (0.07 * Math.sin(2 * a + secs * 1.4 + r * 0.4) + 0.05 * Math.sin(3 * a - secs * 1.1 + 1)));
          pos[o] = P.x + (U.x * ca + V.x * sa) * w; pos[o + 1] = P.y + (U.y * ca + V.y * sa) * w; pos[o + 2] = P.z + (U.z * ca + V.z * sa) * w;
          col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
        }
      }
      normalsInto(pos, index, nor);
      for (const name of ['position', 'normal', 'color']) geo.getAttribute(name).needsUpdate = true;

      let shownPearls = 0;
      for (let i = inside.length - 1; i >= 0; i--) {
        const p = inside[i];
        p.t += dt;
        let size = 0.014;
        if (p.out) {
          // one of its own: down the thread, through the drop, and out at the far side
          const t = p.t / 2.4;
          if (t >= 1) { p.arrived?.(); inside.splice(i, 1); continue; }
          if (t < 0.6) P.copy(root).lerp(H, t / 0.6); else P.copy(H).addScaledVector(axis, Rh * 0.9 * ((t - 0.6) / 0.4));
          size *= Math.min(1, (1 - t) * 4);
          c.copy(pale);
        } else {
          // one of the other's: in at the far side, and then round and round
          const a = p.ph + secs * 1.3, orbit = Rh * 0.5 * Math.min(1, p.t / 1.2);
          P.copy(H).addScaledVector(axis, Rh * 0.8 * Math.max(0, 1 - p.t / 1.2)).addScaledVector(U, orbit * Math.cos(a)).addScaledVector(V, orbit * Math.sin(a) * 0.8).addScaledVector(axis, orbit * 0.5 * Math.sin(a * 0.7 + p.ph));
          size *= Math.min(1, p.t * 3) * Math.min(1, shown * 5);
          c.copy(strange);
        }
        pearls.setMatrixAt(shownPearls, m.makeScale(size, size, size).setPosition(P));
        pearls.setColorAt(shownPearls++, c);
      }
      pearls.count = shownPearls;
      pearls.instanceMatrix.needsUpdate = true;
      if (pearls.instanceColor) pearls.instanceColor.needsUpdate = true;
    },
    dispose() { if (body.tissue) body.tissue.hold = 0; group.removeFromParent(); geo.dispose(); mat.dispose(); pearlGeo.dispose(); pearlMat.dispose(); },
  };
  return self;
}

/** A cloud of small swimmers that go between the two, a grain to each. */
export function growSwarm(body: Body, other: Body, colour: string, second: string, guest: string, count = 64): Arm {
  const N = count;
  // one swimmer: a small bell, open behind, that pulses as it goes
  const bell = new THREE.LatheGeometry([[0.001, 0.52], [0.24, 0.46], [0.43, 0.28], [0.5, 0.02], [0.45, -0.2], [0.36, -0.3], [0.3, -0.16], [0.22, 0.04], [0.001, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 9);
  const mat = lit(new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.8, side: THREE.DoubleSide, emissive: new THREE.Color(colour).lerp(new THREE.Color(second), 0.4).multiplyScalar(0.55), sheen: 0.6, sheenColor: new THREE.Color(second) }), 'small');
  const swimmers = new THREE.InstancedMesh(bell, mat, N);
  const grainGeo = new THREE.IcosahedronGeometry(1, 1);
  const grainMat = lit(new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: 0.9 }), 'small');
  const grains = new THREE.InstancedMesh(grainGeo, grainMat, N);
  for (const im of [swimmers, grains]) { im.frustumCulled = false; im.castShadow = im === swimmers; }
  const group = new THREE.Group();
  group.add(swimmers, grains);
  group.visible = false;
  body.group.add(group);

  const seed = body.recipe.seed * 23 + other.recipe.seed, rand = rng(seed + 5);
  const homes = holds(body, front(body), 10, seed, 0.6, 0.06);
  let lands = holds(other, front(other), 14, seed + 1, 0.6, 0.06);
  const a = new THREE.Color(colour), b = new THREE.Color(second), strange = new THREE.Color(guest), pale = a.clone().lerp(new THREE.Color(0xfff6ea), 0.6), c = new THREE.Color();
  const each = Array.from({ length: N }, (_, i) => {
    swimmers.setColorAt(i, c.copy(a).lerp(b, rand() * rand()).offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.12));
    return {
      s: 0, dir: 0, wait: rand() * 1.5, load: 0, arrived: undefined as (() => void) | undefined,
      home: Math.floor(rand() * homes.length), land: Math.floor(rand() * lands.length), delay: (i / N) * 0.5,
      lane: new THREE.Vector2(rand() * 2 - 1, rand() * 2 - 1), ph: rand() * TAU, pace: 0.3 + 0.2 * rand(), size: 0.034 + 0.03 * rand() * rand(),
      at: new THREE.Vector3(), was: new THREE.Vector3(), q: new THREE.Quaternion(),
    };
  });
  const middle = new THREE.Vector3();
  for (const p of homes) middle.addScaledVector(p, 1 / homes.length);
  const M = new THREE.Matrix4(), Z = new THREE.Vector3(), D = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), P = new THREE.Vector3(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion();
  // grains waiting to be picked up: at the other body, and at home
  let toFetch = 0, shown = 0;
  const toSend: { n: number; arrived: () => void }[] = [];

  const self: Arm = {
    mesh: group, reach: 0, toward: body.mark.clone(), neck: 0, taken: 0, lead: 0,
    tip(_k, to) { return to.copy(middle).lerp(self.toward, Math.min(1, self.reach)); },
    take(amount) { toFetch += 3; self.taken = Math.min(1, self.taken + amount); },
    give(_amount, arrived) { toSend.push({ n: 3, arrived }); },
    aim(dir) { lands = holds(other, dir, 14, seed + 1, 0.6, 0.06); },
    step(dt, secs) {
      shown += (self.reach - shown) * (1 - Math.exp(-dt / 0.2));
      const far = Math.min(1, shown * 1.04), going = shown > 0.02 && self.neck < 0.5;
      let out = going;
      M.copy(body.group.matrixWorld).invert().multiply(other.group.matrixWorld);
      for (let i = 0; i < N; i++) {
        const w = each[i];
        if (w.wait > 0) w.wait -= dt;
        else if (w.dir === 0) {
          if (w.s <= 0) {
            // at home: it goes out when it is its turn, with a grain if one is waiting to go
            if (going && shown > w.delay) {
              w.dir = 1;
              const job = toSend[0];
              if (job && far >= 1) { w.load = 2; if (job.n === 3) { w.arrived = job.arrived; } if (--job.n <= 0) toSend.shift(); }
            }
          } else {
            // at the other body: it turns for home, with a grain if there is one to take
            w.dir = -1;
            if (toFetch > 0 && w.s >= 0.99) { toFetch--; w.load = 1; }
          }
        }
        if (w.dir !== 0) {
          w.s += w.dir * w.pace * dt;
          if (w.dir > 0 && w.s >= far) {
            w.s = far; w.dir = 0;
            // (short of the other body there is nothing to settle on: it mills about and turns back)
            w.wait = far >= 1 ? 0.7 + 1.8 * Math.random() : 0.4 + 0.8 * Math.random();
            if (far >= 1 && w.load === 2) { w.load = 0; w.arrived?.(); w.arrived = undefined; }
          } else if (w.dir < 0 && w.s <= 0) {
            w.s = 0; w.dir = 0; w.wait = 0.3 + 1.2 * Math.random();
            if (w.load === 2 && w.arrived) { w.arrived(); w.arrived = undefined; }
            w.load = 0;
          }
        }
        if (w.s > 0.004) out = true;
        // where it is: on its own lane between its place at home and its place on the other
        const from = homes[w.home], t = ease(w.s);
        Z.copy(lands[w.land]).applyMatrix4(M);
        D.copy(Z).sub(from);
        const span = D.length() || 1;
        D.divideScalar(span);
        U.crossVectors(D, Math.abs(D.y) < 0.9 ? V.set(0, 1, 0) : V.set(1, 0, 0)).normalize();
        V.crossVectors(D, U);
        const bow = Math.sin(Math.PI * t) * span;
        P.copy(from).lerp(Z, t).addScaledVector(U, w.lane.x * 0.2 * bow).addScaledVector(V, w.lane.y * 0.16 * bow);
        const stir = 0.022 + 0.03 * Math.sin(Math.PI * t);
        P.x += stir * Math.sin(secs * 1.9 * w.pace * 3 + w.ph); P.y += stir * Math.sin(secs * 1.6 * w.pace * 3 + w.ph * 2.1); P.z += stir * Math.cos(secs * 1.4 * w.pace * 3 + w.ph * 1.7);
        w.was.copy(w.at);
        w.at.copy(P);
        // it faces the way it is going, and pulses: long and narrow as it thrusts, short and wide after
        D.copy(w.at).sub(w.was);
        if (D.lengthSq() > 1e-9) w.q.slerp(q.setFromUnitVectors(up, D.normalize()), 1 - Math.exp(-dt / 0.12));
        const beat = Math.sin(secs * (7 + 9 * w.pace) + w.ph), big = w.size * Math.min(1, w.s / 0.05);
        swimmers.setMatrixAt(i, m.compose(P, w.q, S.set(big * (1 - 0.16 * beat), big * (1 + 0.3 * beat), big * (1 - 0.16 * beat))));
        const g = w.load ? big * 0.5 : 0;
        P.addScaledVector(D.set(0, 1, 0).applyQuaternion(w.q), -w.size * 0.55);
        grains.setMatrixAt(i, m.makeScale(g, g, g).setPosition(P));
        if (w.load) grains.setColorAt(i, w.load === 1 ? strange : pale);
      }
      group.visible = out;
      if (!out) { toFetch = 0; return; }
      swimmers.instanceMatrix.needsUpdate = grains.instanceMatrix.needsUpdate = true;
      if (grains.instanceColor) grains.instanceColor.needsUpdate = true;
    },
    dispose() { group.removeFromParent(); bell.dispose(); mat.dispose(); grainGeo.dispose(); grainMat.dispose(); },
  };
  return self;
}
