// Arms: what a soft body reaches out with, through its skeleton. There are three kinds, and each is drawn as itself.
//
//   tendril   long and fine, with knots along it, as a jelly's are. It gives light of its own: the knots are lit,
//             and a brighter beat travels down it from root to tip. Of everything on a body it trails most in the water
//   tentacle  muscle: thick where it leaves the body and drawn to a point, the point curled in on itself. Two rows
//             of cups stand along the inside of the curl, large near the root and small toward the end
//   club      a finger that keeps its width and ends in a knob
//
// All three are rooted in the skin of the inner body and ride it, as its hairs do. They feel the water going past
// them as its hairs do (see `growCilia`). And they are out as far as they are grown: drawn in, an arm is short
// and a little fatter, since what is in it has nowhere else to go.
//
// They keep the body's time (see pulse.ts). The arms of one body work one after another, each behind its neighbour, so
// a wave goes round them; and the beat itself goes down each arm from its root as a thickening that travels to the tip,
// a tentacle's cups opening as it passes them and a tendril's light going with it.
//
// And they are in the swell of the sea the body is from (`sway`, 0 to 1: four metres of sea is all of it). The water
// under a swell goes to and fro and a little up and down, a slow round every several seconds, slower the higher the sea
// runs; an arm is carried by it more toward its end, each ring a little behind the one before, so that the swing runs
// out along it. A tendril gives to it most. In a flat calm none of that is in them, and they are as they were.

import * as THREE from 'three';
import type { Skin } from './tissue';
import { cup, lateAt, toward, urged, type Extra, type Urge } from './elements';
import { rng } from './rng';
import { LIGHT, lit, patch, TOUCH } from './light';
import type { Pulse } from './pulse';

export type ArmKind = 'tendril' | 'tentacle' | 'club';

export interface Arms {
  kind: ArmKind;
  /** its colour where it leaves the body, and toward its end */
  colour: number;
  tip: number;
  /** how long it is, and how thick where it leaves the body: each as a part of the body's size */
  length: number;
  thick: number;
  /** each arm's place in a wave that passes along the body, so they follow one another */
  wave?: number[];
  /**
   * For arms rooted deep in a body: how far each has to go, straight out from its root, before it is past the first
   * bone on its way. That much of it is a plain stalk and is always there; its length is counted from the end of it.
   */
  past?: number[];
  /** the most cups one tentacle may carry */
  cups?: number;
  /** the heart of the body they are on */
  heart?: Pulse;
  /** what the body is making them do just now: reach, point, wave */
  urge?: Urge;
}

// how each kind is built: rings along it and sides round it; how far it gives to the water going past; how much light it gives
const MADE: Record<ArmKind, { rings: number; sides: number; gives: number; light: number }> = {
  tendril: { rings: 57, sides: 6, gives: 5, light: 1 },
  tentacle: { rings: 34, sides: 10, gives: 1.6, light: 0 },
  club: { rings: 18, sides: 9, gives: 1.3, light: 0.32 },
};

/** How wide it is at ring `i`, as a part of its width at the root, and how much light it gives there. */
function wide(kind: ArmKind, i: number, rings: number): [number, number] {
  const t = i / (rings - 1), last = i === rings - 1;
  if (kind === 'tendril') {
    // a knot at every eighth ring, the last of them just short of its end: each a soft swelling, not a bead on a string
    const from = Math.abs(((i + 7) % 8) - 4), knot = i >= 10 ? Math.exp(-((from / 1.25) ** 2)) : 0;
    return [(1 - 0.5 * t) * (1 + 1.25 * knot) * (last ? 0.3 : 1), 0.1 + 0.3 * t + knot];
  }
  if (kind === 'tentacle') return [(0.04 + 0.96 * Math.pow(1 - t, 0.85)) * (last ? 0.3 : 1), 0];
  // a club keeps its width, swells just short of its end, and closes
  const knob = Math.exp(-(((t - 0.86) / 0.085) ** 2));
  return [(0.5 + 0.5 * (1 - t) + 0.85 * knob) * (last ? 0.12 : 1), knob];
}

export function growArms(skin: Skin, spots: number[], seed: number, o: Arms): Extra & { sway: number; far(from: THREE.Vector3): number } {
  const rand = rng(seed), n = spots.length, kind = o.kind, { rings, sides, gives, light } = MADE[kind];
  const count = n * rings * sides;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), arm = new Float32Array(count * 3);
  const index: number[] = [];
  const base = new THREE.Color(o.colour), end = new THREE.Color(o.tip), pale = base.clone().lerp(new THREE.Color(0xfff1e6), 0.74), c = new THREE.Color();
  const width = new Float32Array(rings), shine = new Float32Array(rings);
  for (let i = 0; i < rings; i++) [width[i], shine[i]] = wide(kind, i, rings);
  const phase = spots.map((_, f) => (o.wave ? -o.wave[f] + rand() * 0.5 : rand() * 6.28));
  // (how late the body's beat is at each arm's root; and how far each arm is out of its place in the wave that goes round them)
  const heart = o.heart, late = lateAt(heart, skin, spots), own = spots.map(() => (rand() - 0.5) * 0.6);
  for (let f = 0; f < n; f++) for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1);
    for (let j = 0; j < sides; j++) {
      const v = (f * rings + i) * sides + j, a = (j / sides) * Math.PI * 2;
      if (kind === 'tendril') c.copy(base).lerp(end, Math.min(1, 0.12 + 0.88 * Math.min(1, shine[i])));
      // (a tentacle is its own colour along its back, and pale down the side its cups stand on)
      else if (kind === 'tentacle') c.copy(base).lerp(end, 0.5 * Math.min(1, Math.max(0, (t - 0.55) / 0.4))).lerp(pale, 0.8 * Math.pow(Math.max(0, -Math.sin(a)), 0.7)).multiplyScalar(0.86 + 0.2 * t);
      else c.copy(base).lerp(end, Math.min(1, Math.max(0, (t - 0.55) / 0.35))).multiplyScalar(0.8 + 0.3 * t);
      col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b;
      arm[v * 3] = t; arm[v * 3 + 1] = shine[i] * light; arm[v * 3 + 2] = heart ? late[f] : phase[f];
      if (i + 1 < rings) {
        const p = (f * rings + i) * sides + j, q = (f * rings + i) * sides + ((j + 1) % sides);
        index.push(p, q, p + sides, q, q + sides, p + sides);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aArm', new THREE.BufferAttribute(arm, 3));
  geo.setIndex(index);
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: kind === 'tentacle' ? 0.26 : 0.3, clearcoat: kind === 'tentacle' ? 0.9 : 0.6, clearcoatRoughness: 0.12,
    emissive: base.clone().multiplyScalar(0.06), side: THREE.DoubleSide,
  });
  // Its own light: the colour of its end with the grey taken out of it, brightest at its knots, with a beat that travels
  // outward along it. The less it is out, the dimmer. (It is added before the lights have their say, so that a dead
  // body's arms go dark with the rest of it.)
  const glow = end.clone();
  { const low = Math.min(glow.r, glow.g, glow.b); glow.setRGB(glow.r - low * 0.6, glow.g - low * 0.6, glow.b - low * 0.6); glow.multiplyScalar(1.9 / Math.max(0.2, glow.r, glow.g, glow.b)); }
  const u = { uArmGlow: { value: glow }, uArmOut: { value: 1 }, uArmTime: LIGHT.uTime };
  if (light > 0) patch(mat, heart ? 'arm beat' : 'arm', (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aArm;\nvarying vec3 vArm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvArm = aArm;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vArm;\nuniform vec3 uArmGlow;\nuniform float uArmOut;\nuniform float uArmTime;')
      // (with a heart, the light that travels down it is the beat itself, as late as its root is and later toward its end)
      .replace('#include <emissivemap_fragment>', (heart ? '{ float arBeat = plBeat(uPulseC.x - vArm.z - 0.7 * vArm.x) * uPulseC.y;\n' : '{ float arBeat = pow(0.5 + 0.5 * sin(vArm.x * 7.0 - uArmTime * 1.5 + vArm.z), 6.0);\n') +
        // (under black light it already answers in its own colour, as every small thing does: its own light is turned well down, or it would drown the room)
        '  totalEmissiveRadiance += uArmGlow * vArm.y * uArmOut * (0.42 + 1.15 * arBeat) * (1.0 - 0.88 * uBlack); }\n#include <emissivemap_fragment>');
  });
  mat.userData.thin = kind === 'tendril' ? 0.9 : 0.5;
  lit(mat, 'small');
  const tubes = new THREE.Mesh(geo, mat);
  tubes.castShadow = true;
  tubes.frustumCulled = false;

  // each arm's own length and width, how it curls and at what pace, and the way it leans
  const long = spots.map(() => o.length * (0.7 + 0.5 * rand())), fat = spots.map(() => o.thick * (0.85 + 0.3 * rand()));
  const curl = spots.map(() => 0.5 + 0.9 * rand()), coil = spots.map(() => 2.2 + 1.8 * rand());
  const pace = spots.map(() => (o.wave ? 0.9 : 0.7 + 0.8 * rand()));
  const lean = spots.map(() => new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5));

  // A tentacle's cups: two rows down the inside of its curl, one cup set between two of the other row, each as wide as
  // the arm has room for where it stands. So they are large and far apart near the root, and small and close toward the end.
  const cups: { f: number; at: number; side: number; phase: number }[] = [];
  if (kind === 'tentacle') {
    const most = o.cups ?? 44;
    for (let f = 0; f < n; f++) {
      const q = fat[f] / long[f];
      let t = 0.07;
      for (let k = 0; k < most && t < 0.93; k++) {
        const w = 0.04 + 0.96 * Math.pow(1 - t, 0.85), big = 0.5 * w;
        if (big * fat[f] < 0.0035) break;
        cups.push({ f, at: t, side: k % 2 ? 1 : -1, phase: rand() * 6.28 });
        t += 1.12 * big * q;
      }
    }
  }
  const group = new THREE.Group();
  group.add(tubes);
  let cupGeo: THREE.BufferGeometry | null = null, cupMat: THREE.Material | null = null, cupMesh: THREE.InstancedMesh | null = null;
  if (cups.length > 0) {
    cupGeo = cup(pale.clone().lerp(base, 0.35).getHex(), 0xfff4ea, 10);
    cupMat = lit(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.12, side: THREE.DoubleSide, emissive: pale.clone().multiplyScalar(0.05) }), 'small');
    cupMesh = new THREE.InstancedMesh(cupGeo, cupMat, cups.length);
    cupMesh.castShadow = true;
    cupMesh.frustumCulled = false;
    group.add(cupMesh);
  }

  const N = new THREE.Vector3(), S = new THREE.Vector3(), W = new THREE.Vector3(), D = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), P = new THREE.Vector3();
  const inv = new THREE.Matrix4(), touch = new THREE.Vector3(), away = new THREE.Vector3();
  // where each root was in the room a frame ago, and the water going past it, as it has come to feel it
  const was = new Float32Array(n * 3), flow = new Float32Array(n * 3), R = new THREE.Vector3(), F = new THREE.Vector3(), G = new THREE.Vector3();
  // one arm, ring by ring, as it stands this frame: where its middle is, the two ways across it, and how wide it is. Its cups are set by these
  const mid = new Float32Array(rings * 3), across = new Float32Array(rings * 3), under = new Float32Array(rings * 3), girth = new Float32Array(rings);
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), sc = new THREE.Vector3(), m = new THREE.Matrix4();
  // what the body is making them do, as they have come to it
  const urge = o.urge, will = urged(urge), T = new THREE.Vector3(), X = new THREE.Vector3(), Aim = new THREE.Vector3();
  let g = 1, known = false, next = 0;
  // the swell, as they have come to feel it; where it is in its round; and the two ways it carries them, in their own space
  let surge = 0, round = rand() * 6.28;
  const Sx = new THREE.Vector3(), Sy = new THREE.Vector3();
  const self: Extra & { sway: number; far(from: THREE.Vector3): number } = {
    mesh: group, grow: 1, sway: 0,
    /** how far the farthest of them reaches from a point of the body, as they stand (so a body may be framed with them) */
    far(from) {
      let most = 0;
      for (let i = 0; i < pos.length; i += 3) { const x = pos[i] - from.x, y = pos[i + 1] - from.y, z = pos[i + 2] - from.z; most = Math.max(most, x * x + y * y + z * z); }
      return Math.sqrt(most);
    },
    from(now) { g = now; },
    step(dt, secs) {
      g = toward(g, self.grow, dt);
      u.uArmOut.value = 0.25 + 0.75 * g;
      const sp = skin.pos, sn = skin.normals();
      const felt = TOUCH.power > 0.01;
      inv.copy(tubes.matrixWorld).invert();
      if (felt) touch.copy(TOUCH.at).applyMatrix4(inv);
      // the floor of the room, as this body has it just now: a tendril sinks toward it a little along its length
      G.set(0, -1, 0).transformDirection(inv);
      const take = dt > 0 ? 1 - Math.exp(-dt / 0.5) : 0;
      will.step(dt);
      // the swell: it rises and dies away over seconds; a higher sea goes round more slowly
      surge += (Math.min(1, Math.max(0, self.sway)) - surge) * (dt > 0 ? 1 - Math.exp(-dt / 3) : 1);
      if (surge < 0.002) surge = 0;
      round += (dt * 6.2832) / (5 + 5 * surge);
      const carried = surge * 0.11 * gives;
      if (carried > 0) { Sx.set(1, 0, 0.25).normalize().transformDirection(inv); Sy.set(0, 1, 0).transformDirection(inv); }
      // Reaching, an arm is longer, thinner and uncurled; drawn in, short, fat and coiled up tight
      const out = will.out, unbent = out > 0 ? 1 - 0.8 * out : 1 - 0.7 * out;
      const aimed = will.aim > 0.01 && !!urge, waved = will.wave;
      if (urge && (aimed || waved > 0.01)) {
        T.copy(urge.to).applyMatrix4(inv);
        X.set(0, 1, 0).transformDirection(inv).cross(Aim.copy(T).normalize());
        if (X.lengthSq() < 1e-6) X.set(1, 0, 0); else X.normalize();
      }
      next = 0;
      for (let f = 0; f < n; f++) {
        const v = spots[f] * 3;
        N.set(sn[v], sn[v + 1], sn[v + 2]).normalize();
        // (how far this one stands toward the place they are pointed at, 0 with the body between them to 1; and so how
        // far it can be pointed, and how far it reaches: it is the side of the body toward the place that reaches for it)
        const faces = aimed ? Math.min(1, Math.max(0, 0.5 + 0.7 * Aim.set(T.x - sp[v], T.y - sp[v + 1], T.z - sp[v + 2]).normalize().dot(N))) : 1;
        const can = aimed ? will.aim * (0.3 + 0.7 * faces) : 0;
        const stretch = out > 0 ? 1 + 0.6 * out * (1 - 0.8 * will.aim * (1 - faces)) : 1 + 0.55 * out;
        // (drawn in it is short, and fatter for it; and it comes out of nothing, never all at once)
        const len = long[f] * (0.1 + 0.9 * g) * stretch, root = (fat[f] * (1.3 - 0.3 * g) * Math.min(1, g * 20)) / Math.sqrt(stretch);
        // (rooted deep in the body, it has a stalk to the wall first, which grows with it out of nothing and then stays)
        const stalk = o.past ? o.past[f] * Math.min(1, g * 3) : 0;
        // it bends in one plane first: from straight out toward the side it leans to
        S.copy(lean[f]).addScaledVector(N, -lean[f].dot(N)).normalize();
        let swept = 0;
        if (felt) {
          away.set(sp[v] - touch.x, sp[v + 1] - touch.y, sp[v + 2] - touch.z);
          swept = TOUCH.power * Math.exp(-away.lengthSq() / 0.1);
          if (swept > 0.01) S.lerp(away.addScaledVector(N, -away.dot(N)).normalize(), Math.min(1, swept * 1.4)).normalize();
        }
        W.crossVectors(N, S);
        if (W.lengthSq() < 1e-6) W.set(1, 0, 0);
        // (it is seated in the skin, deep enough that its first ring is never seen)
        P.set(sp[v], sp[v + 1], sp[v + 2]).addScaledVector(N, -Math.max(len * 0.03, root * 0.6));
        // how its root is going through the room, and so how the water goes past it
        {
          const k = f * 3;
          R.set(sp[v], sp[v + 1], sp[v + 2]).applyMatrix4(tubes.matrixWorld);
          if (known && dt > 0) {
            let vx = (was[k] - R.x) / dt, vy = (was[k + 1] - R.y) / dt, vz = (was[k + 2] - R.z) / dt;
            const sp2 = vx * vx + vy * vy + vz * vz;
            // (a body that is set down somewhere else has not swum there: nothing is felt of that)
            if (sp2 > 64) vx = vy = vz = 0;
            else if (sp2 > 0.36) { const s = 0.6 / Math.sqrt(sp2); vx *= s; vy *= s; vz *= s; }
            flow[k] += (vx - flow[k]) * take; flow[k + 1] += (vy - flow[k + 1]) * take; flow[k + 2] += (vz - flow[k + 2]) * take;
          }
          was[k] = R.x; was[k + 1] = R.y; was[k + 2] = R.z;
          const l = Math.hypot(flow[k], flow[k + 1], flow[k + 2]);
          if (l > 1e-5) F.set(flow[k], flow[k + 1], flow[k + 2]).transformDirection(inv).multiplyScalar(Math.min(1.5, l * gives)); else F.set(0, 0, 0);
        }
        // where it is in its working: by the body's heart, as late as it is rooted; or, with none, in a time of its own
        const step = len / (rings - 1), beat = heart ? (o.wave ? heart.turn(0, 0.42) - o.wave[f] : heart.turn(late[f], 0.42, 1.3)) + own[f] : secs * pace[f] + phase[f];
        U.copy(W);
        for (let i = 0; i < rings; i++) {
          const t = i / (rings - 1);
          let bend: number, side = 0;
          if (kind === 'club') bend = ((curl[f] + 0.55 * Math.sin(beat - t * 2.4)) * unbent + 1.3 * swept) * t;
          else if (kind === 'tentacle') {
            // It leaves the body nearly straight, and its end is curled in on itself: tighter drawn in, looser reaching
            // out. It works slowly, and a wave passes down it
            bend = (curl[f] * 0.5 * t + coil[f] * (1.25 - 0.4 * g + 0.2 * Math.sin(beat * 0.4)) * Math.pow(t, 2.3)) * unbent + 0.26 * Math.sin(beat * 0.7 - t * 3.2) * t + 1.1 * swept * t;
            side = 0.2 * Math.sin(beat * 0.33 + phase[f] - t * 2.1) * t;
          } else {
            // a tendril has no stiffness to speak of: slow waves pass down it, two ways at once
            bend = (curl[f] * 0.45 * t + 0.6 * Math.sin(beat * 0.5 - t * 5.5) * (0.2 + 0.8 * t)) * (0.35 + 0.65 * unbent) + 1.3 * swept * t;
            side = 0.5 * Math.sin(beat * 0.37 + phase[f] * 1.3 - t * 4.3) * t;
          }
          D.copy(N).multiplyScalar(Math.cos(bend)).addScaledVector(S, Math.sin(bend)).addScaledVector(W, side);
          if (kind === 'tendril') { const h = 0.3 * Math.min(1, t * 1.5) * (1 - 0.8 * can); D.multiplyScalar(1 - h).addScaledVector(G, h); }
          // pointed: it leaves as it is rooted and is turned to the place along its length; and waved, across the way to it
          if (can > 0) D.lerp(Aim.set(T.x - P.x, T.y - P.y, T.z - P.z).normalize(), can * Math.min(1, t * 1.5) * 0.9);
          if (waved > 0.01) D.addScaledVector(X, waved * 0.75 * t * Math.sin(secs * 5.6 + phase[f] * 0.2 - t * 2.2));
          // and it trails in the water going past it, more toward its end
          D.addScaledVector(F, Math.min(1, t * 1.6));
          // (and in the swell: to and fro, and a little up and down, each ring behind the one before)
          if (carried > 0) { const a = round - 2.4 * t - own[f], k = carried * Math.min(1, t * 1.6); D.addScaledVector(Sx, k * Math.sin(a)).addScaledVector(Sy, 0.35 * k * Math.cos(a)); }
          if (D.lengthSq() < 1e-6) D.copy(N);
          D.normalize();
          if (i > 0) P.addScaledVector(D, step);
          if (i === 1 && stalk > 0) P.addScaledVector(N, stalk);
          // (the two ways across it are carried along it without turning about its length, so it is round all the way)
          U.addScaledVector(D, -U.dot(D));
          if (U.lengthSq() < 1e-8) U.set(D.y, -D.x, 0);
          if (U.lengthSq() < 1e-8) U.set(1, 0, 0);
          U.normalize();
          V.crossVectors(D, U);
          // (the beat goes down it as a thickening)
          const r = root * width[i] * (heart ? 1 + 0.2 * heart.beat(late[f] + 0.7 * t) : 1) + len * 0.002;
          mid[i * 3] = P.x; mid[i * 3 + 1] = P.y; mid[i * 3 + 2] = P.z;
          across[i * 3] = U.x; across[i * 3 + 1] = U.y; across[i * 3 + 2] = U.z;
          under[i * 3] = -V.x; under[i * 3 + 1] = -V.y; under[i * 3 + 2] = -V.z;
          girth[i] = r;
          for (let j = 0; j < sides; j++) {
            const a = (j / sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = ((f * rings + i) * sides + j) * 3;
            const nx = U.x * ca + V.x * sa, ny = U.y * ca + V.y * sa, nz = U.z * ca + V.z * sa;
            pos[k] = P.x + nx * r; pos[k + 1] = P.y + ny * r; pos[k + 2] = P.z + nz * r;
            nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
          }
        }
        // its cups, each seated in the pale side of the arm and facing out of it, opening and drawing in a little in its own time
        while (cupMesh && next < cups.length && cups[next].f === f) {
          const cu = cups[next], x = Math.min(rings - 1.001, cu.at * (rings - 1)), i = Math.floor(x), w = x - i, a = i * 3, b = a + 3;
          const r = girth[i] + (girth[i + 1] - girth[i]) * w;
          A.set(mid[a] + (mid[b] - mid[a]) * w, mid[a + 1] + (mid[b + 1] - mid[a + 1]) * w, mid[a + 2] + (mid[b + 2] - mid[a + 2]) * w);
          B.set(across[a] + (across[b] - across[a]) * w, across[a + 1] + (across[b + 1] - across[a + 1]) * w, across[a + 2] + (across[b + 2] - across[a + 2]) * w);
          C.set(under[a] + (under[b] - under[a]) * w, under[a + 1] + (under[b + 1] - under[a + 1]) * w, under[a + 2] + (under[b + 2] - under[a + 2]) * w);
          // (which way it faces: out of the underside, and a little to its own side of it)
          D.copy(C).multiplyScalar(0.88).addScaledVector(B, 0.48 * cu.side).normalize();
          // (with a heart, each cup opens as the beat passes it on its way down the arm)
          const open = heart ? 1.5 * heart.beat(late[f] + 0.7 * cu.at) - 0.4 + 0.1 * Math.sin(secs * 0.6 + cu.phase) : Math.sin(secs * 0.9 + cu.phase), big = 0.47 * r + 1e-5;
          A.addScaledVector(D, r * 0.86);
          cupMesh.setMatrixAt(next, m.compose(A, q.setFromUnitVectors(up, D), sc.set(big * (1 + 0.1 * open), big * (1 - 0.2 * open), big * (1 + 0.1 * open))));
          next++;
        }
      }
      known = true;
      if (cupMesh) cupMesh.instanceMatrix.needsUpdate = true;
      geo.getAttribute('position').needsUpdate = true;
      geo.getAttribute('normal').needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); cupGeo?.dispose(); cupMat?.dispose(); },
  };
  return self;
}
