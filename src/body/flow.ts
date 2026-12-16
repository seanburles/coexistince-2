// What moves inside a body, drawn for the X-ray.
//
// Four things are carried, each in its own colour: moisture, nutrients, charge and spores.
// Inside a body they run in vessels: a few trunks out of the middle, each branching to the
// cells of the wall. How much of each is moving is set from outside (by a reading, or by
// what another body has given). What comes in from another body enters where the two
// touched, is drawn to the middle, and goes out along the vessels like the rest, so it can
// be seen arriving and then being spread through the body that took it.
//
// None of it is measured. It is the work's own picture of what its readings do.

import * as THREE from 'three';
import { LIGHT, watch } from './light';
import { rng } from './rng';

export type Stuff = 'water' | 'food' | 'charge' | 'spores';
export const STUFFS: Stuff[] = ['water', 'food', 'charge', 'spores'];
export const STUFF: Record<Stuff, { name: string; colour: string }> = {
  water: { name: 'Moisture', colour: '#5cc8ff' },
  food: { name: 'Nutrients', colour: '#ffbe55' },
  charge: { name: 'Charge', colour: '#d6b0ff' },
  spores: { name: 'Spores', colour: '#b2f56a' },
};

export interface Flow {
  mesh: THREE.Points;
  /** how much of each is moving in it, 0 to 1 */
  levels: Partial<Record<Stuff, number>>;
  /** something comes in at a point (in the body's own space) and is carried through it; `amount` is 0 to 1 */
  take(stuff: Stuff, amount: number, at: THREE.Vector3): void;
  step(dt: number, secs: number): void;
  dispose(): void;
}

/** each mote is drawn three times over, the later ones a little behind and fainter: a streak, not a dot */
const TAIL = 3;

const VERT = /* glsl */ `
attribute vec3 aColour; attribute float aAlpha; attribute float aSize;
uniform float uTall; varying vec3 vC; varying float vA;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1.0, aSize * uTall / -mv.z);
  vC = aColour; vA = aAlpha;
}`;
const FRAG = /* glsl */ `
varying vec3 vC; varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vC * (0.6 + 1.4 * a * a), a * vA);
}`;

/** The material every flow is drawn with: points of light, added to whatever is behind them. */
export function flowMaterial() {
  return new THREE.ShaderMaterial({ uniforms: { uTall: { value: 900 } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
}

type Place = (d: THREE.Vector3, s: number, lift: number, out: THREE.Vector3) => THREE.Vector3;

/**
 * The flow inside one body. `place` is the body's own form, `sites` the cells of its wall,
 * `centre` its middle. It is shown only under the X-ray, and costs nothing until then.
 */
export function growFlow(place: Place, sites: THREE.Vector3[], centre: THREE.Vector3, seed: number, count = 520): Flow {
  const rand = rng(seed * 13 + 7);
  // vessels: a few trunks out of the middle, and each cell of the wall reached from the trunk nearest it
  const TRUNKS = 7, trunks: THREE.Vector3[] = [];
  for (let k = 0; k < TRUNKS; k++) {
    const y = 1 - (2 * (k + 0.5)) / TRUNKS, c = Math.sqrt(1 - y * y), a = k * 2.399963 + rand() * 0.6;
    trunks.push(new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c));
  }
  const use = sites.length > 0 ? sites : trunks;
  const mids = trunks.map((t) => place(t, 0.5, 0, new THREE.Vector3()));
  const ends = use.map((s) => place(s, 0.9, 0, new THREE.Vector3()));
  const outs = use.map((s) => place(s, 1.35, 0, new THREE.Vector3()));
  const trunkOf = use.map((s) => { let best = 0, far = -2; trunks.forEach((t, k) => { const d = t.dot(s); if (d > far) { far = d; best = k; } }); return best; });

  const n = count, total = n * TAIL;
  const pos = new Float32Array(total * 3), col = new Float32Array(total * 3), alpha = new Float32Array(total), size = new Float32Array(total);
  // each mote: which vessel it is in, how far along (0 the middle, 1 the wall, past 1 out of the body), how fast, and what it is
  const path = new Int32Array(n), t = new Float32Array(n), pace = new Float32Array(n), kind = new Int8Array(n).fill(-1), wob = new Float32Array(n);
  // what has come in from outside: where it came in, and how far it has got toward the middle (0 to 1; after that it is like the rest)
  const guest = new Float32Array(n).fill(-1), gx = new Float32Array(n), gy = new Float32Array(n), gz = new Float32Array(n);
  const tints = STUFFS.map((s) => new THREE.Color(STUFF[s].colour));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColour', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = flowMaterial();
  const mesh = new THREE.Points(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  mesh.visible = LIGHT.mode === 'xray';
  const stop = watch((mode) => { mesh.visible = mode === 'xray'; });

  const P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  /** where a mote is, `back` a little behind itself */
  const at = (i: number, tt: number, out: THREE.Vector3) => {
    const k = path[i], m = mids[trunkOf[k]], e = ends[k];
    if (tt <= 1) {
      // out of the middle along its trunk, then away to its own cell
      const u = Math.max(0, tt), w = 1 - u;
      out.set(0, 0, 0).addScaledVector(centre, w * w).addScaledVector(m, 2 * w * u).addScaledVector(e, u * u);
    } else out.copy(e).lerp(outs[k], Math.min(1, tt - 1));
    return out;
  };
  const fresh = (i: number, s: number) => {
    kind[i] = s;
    path[i] = Math.floor(rand() * use.length);
    // (charge is quick; spores idle)
    pace[i] = (s === 2 ? 0.9 : s === 3 ? 0.16 : 0.3) * (0.6 + 0.8 * rand());
    t[i] = 0;
    wob[i] = rand() * 6.28;
    guest[i] = -1;
  };

  let pending: { stuff: number; left: number; at: THREE.Vector3 }[] = [];
  const self: Flow = {
    mesh, levels: {},
    take(stuff, amount, where) { /* (what comes in while nobody is looking is not kept waiting to be shown) */ if (!mesh.visible) return; pending.push({ stuff: STUFFS.indexOf(stuff), left: Math.max(1, Math.round(amount * 160)), at: where.clone() }); },
    step(dt, secs) {
      if (!mesh.visible) return;
      mat.uniforms.uTall.value = (typeof window !== 'undefined' ? window.innerHeight : 800) * 1.2;
      // how many of each there should be just now
      const want = STUFFS.map((s) => Math.round(Math.max(0, Math.min(1, self.levels[s] ?? 0)) * n * 0.22));
      const have = [0, 0, 0, 0];
      for (let i = 0; i < n; i++) if (kind[i] >= 0 && guest[i] < 0) have[kind[i]]++;
      for (let i = 0; i < n; i++) {
        if (kind[i] < 0) {
          // a place is free: a guest takes it first, and then whatever the body is short of
          const g = pending[0];
          if (g) {
            fresh(i, g.stuff);
            guest[i] = 0; gx[i] = g.at.x + (rand() - 0.5) * 0.08; gy[i] = g.at.y + (rand() - 0.5) * 0.08; gz[i] = g.at.z + (rand() - 0.5) * 0.08;
            if (--g.left <= 0) pending.shift();
          } else {
            const s = have.findIndex((h, k) => h < want[k]);
            if (s >= 0 && rand() < 0.2) { fresh(i, s); t[i] = rand() * 0.2; have[s]++; }
          }
        }
        const s = kind[i];
        let bright = 0, big = 0.026;
        if (s >= 0) {
          if (guest[i] >= 0 && guest[i] < 1) {
            // a guest is drawn in from where it entered to the middle
            guest[i] += dt * 0.42;
            const u = Math.min(1, guest[i]), e = u * u * (3 - 2 * u);
            P.set(gx[i], gy[i], gz[i]).lerp(centre, e);
            bright = 1; big = 0.044;
            if (guest[i] >= 1) t[i] = 0;
          } else {
            t[i] += dt * pace[i];
            const end = s === 3 ? 2 : 1;
            at(i, t[i], P);
            // it comes up as it sets out and goes down as it arrives; a guest stays brighter all its way
            bright = Math.min(1, t[i] * 6) * Math.min(1, (end - t[i]) * 4) * (guest[i] >= 1 ? 1 : 0.8);
            big = guest[i] >= 1 ? 0.038 : s === 2 ? 0.02 : 0.026;
            if (s === 2) bright *= 0.55 + 0.45 * Math.sin(secs * 23 + wob[i]);
            if (t[i] >= end) { kind[i] = -1; bright = 0; }
          }
          // nothing runs dead straight
          P.x += 0.012 * Math.sin(secs * 1.7 + wob[i]); P.y += 0.012 * Math.sin(secs * 1.3 + wob[i] * 2); P.z += 0.012 * Math.cos(secs * 1.5 + wob[i]);
        }
        const c = tints[Math.max(0, s)];
        for (let k = 0; k < TAIL; k++) {
          const o = (i * TAIL + k) * 3;
          if (k === 0 || s < 0 || (guest[i] >= 0 && guest[i] < 1)) { A.copy(P); }
          else { at(i, t[i] - k * 0.035 * (s === 2 ? 2.4 : 1), A); at(i, t[i], C); A.add(B.copy(P).sub(C)); }
          pos[o] = A.x; pos[o + 1] = A.y; pos[o + 2] = A.z;
          col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
          alpha[i * TAIL + k] = bright * (1 - k / TAIL);
          size[i * TAIL + k] = big * (1 - 0.25 * k);
        }
      }
      for (const name of ['position', 'aColour', 'aAlpha', 'aSize']) geo.getAttribute(name).needsUpdate = true;
    },
    dispose() { stop(); geo.dispose(); mat.dispose(); },
  };
  return self;
}

export interface Stream {
  mesh: THREE.Points;
  /** send some of one thing along a way through the room. `way` is asked each frame, so the way may move; `arrived` is told as each part gets there */
  send(stuff: Stuff, amount: number, way: () => THREE.Vector3[], arrived?: (part: number) => void): void;
  step(dt: number, secs: number): void;
  dispose(): void;
}

/** What passes between bodies, across the room. Like a flow, it is shown only under the X-ray; what it carries arrives all the same. */
export function growStream(count = 260): Stream {
  const total = count * TAIL;
  const pos = new Float32Array(total * 3), col = new Float32Array(total * 3), alpha = new Float32Array(total), size = new Float32Array(total);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColour', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = flowMaterial();
  const mesh = new THREE.Points(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  mesh.visible = LIGHT.mode === 'xray';
  const stop = watch((mode) => { mesh.visible = mode === 'xray'; });

  interface Mote { t: number; pace: number; wob: number; job: Job }
  interface Job { colour: THREE.Color; way: () => THREE.Vector3[]; pts: THREE.Vector3[]; left: number; wait: number; part: number; arrived?: (part: number) => void }
  const motes: Mote[] = [], jobs: Job[] = [];
  const P = new THREE.Vector3();
  /** a point a part of the way along a line through several points, rounded at each */
  const along = (pts: THREE.Vector3[], t: number, out: THREE.Vector3) => {
    const last = pts.length - 1, f = Math.min(0.9999, Math.max(0, t)) * last, i = Math.floor(f), u = f - i;
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(last, i + 2)];
    const u2 = u * u, u3 = u2 * u;
    return out.set(
      0.5 * (2 * b.x + (c.x - a.x) * u + (2 * a.x - 5 * b.x + 4 * c.x - d.x) * u2 + (3 * b.x - a.x - 3 * c.x + d.x) * u3),
      0.5 * (2 * b.y + (c.y - a.y) * u + (2 * a.y - 5 * b.y + 4 * c.y - d.y) * u2 + (3 * b.y - a.y - 3 * c.y + d.y) * u3),
      0.5 * (2 * b.z + (c.z - a.z) * u + (2 * a.z - 5 * b.z + 4 * c.z - d.z) * u2 + (3 * b.z - a.z - 3 * c.z + d.z) * u3),
    );
  };
  return {
    mesh,
    send(stuff, amount, way, arrived) {
      const many = Math.max(3, Math.round(amount * 90));
      jobs.push({ colour: new THREE.Color(STUFF[stuff].colour), way, pts: way(), left: many, wait: 0, part: 1 / many, arrived });
    },
    step(dt, secs) {
      // (what was sent arrives whether or not anyone is looking)
      for (let j = jobs.length - 1; j >= 0; j--) {
        const job = jobs[j];
        job.pts = job.way();
        if (job.left > 0 && (job.wait -= dt) < 0 && motes.length < count) {
          job.wait = 0.035;
          job.left--;
          motes.push({ t: 0, pace: 0.3 + 0.16 * Math.random(), wob: Math.random() * 6.28, job });
        }
        if (job.left <= 0 && !motes.some((m) => m.job === job)) jobs.splice(j, 1);
      }
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i];
        m.t += dt * m.pace;
        if (m.t >= 1) { m.job.arrived?.(m.job.part); motes.splice(i, 1); }
      }
      if (!mesh.visible) return;
      mat.uniforms.uTall.value = (typeof window !== 'undefined' ? window.innerHeight : 800) * 1.2;
      for (let i = 0; i < count; i++) {
        const m = motes[i];
        for (let k = 0; k < TAIL; k++) {
          const o = (i * TAIL + k) * 3, q = i * TAIL + k;
          if (!m) { alpha[q] = 0; continue; }
          along(m.job.pts, m.t - k * 0.022, P);
          const r = 0.03 * Math.sin(Math.PI * m.t);
          pos[o] = P.x + r * Math.sin(secs * 2.1 + m.wob); pos[o + 1] = P.y + r * Math.sin(secs * 1.7 + m.wob * 2); pos[o + 2] = P.z + r * Math.cos(secs * 1.9 + m.wob);
          col[o] = m.job.colour.r; col[o + 1] = m.job.colour.g; col[o + 2] = m.job.colour.b;
          alpha[q] = Math.min(1, m.t * 8) * (1 - k / TAIL);
          size[q] = 0.05 * (1 - 0.25 * k);
        }
      }
      for (const name of ['position', 'aColour', 'aAlpha', 'aSize']) geo.getAttribute(name).needsUpdate = true;
    },
    dispose() { stop(); geo.dispose(); mat.dispose(); },
  };
}
