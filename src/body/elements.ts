// Smaller things that live on an inner body and are carried by it: clusters of nuclei, like
// roe, and tufts of cilia that sway. Each has a colour of its own, so a body is never one
// colour all through. They ride the skin they are rooted in: where it goes, they go.
//
// And they keep the body's time (see pulse.ts). Each knows how late the beat is where it is rooted. A bead swells as the
// beat passes under it, a cup opens, and hairs lean one after another in a wave that crosses the body, as the cilia of
// a comb jelly do: none of them moves in a time of its own.

import * as THREE from 'three';
import type { Skin } from './tissue';
import { rng } from './rng';
import { lit, patch, TOUCH } from './light';
import type { Pulse } from './pulse';

export interface Extra {
  mesh: THREE.Object3D;
  /** how far grown it is to be, 0 to 1. It comes to this slowly: nothing grows in a moment. */
  grow: number;
  /** say how far grown it is at this moment (a thing just planted is at nothing), from which it grows on */
  from(now: number): void;
  step(dt: number, secs: number): void;
  dispose(): void;
}

/**
 * What a body's hairs and arms are being made to do just now, over and above how they sway of themselves. They are
 * muscle: this is taken up in under a second, where growing takes many. The body sets it; each hair and arm comes to it.
 */
export interface Urge {
  /** how hard they reach: 1 as long and as straight as they go, -1 drawn in short and tight, 0 as they are at rest */
  out: number;
  /** how far they are pointed at `to`, 0 to 1. Those on the far side of the body from it can only lean */
  aim: number;
  /** the place in the room they are pointed at */
  to: THREE.Vector3;
  /** how far they are waved from side to side, 0 to 1 */
  wave: number;
}
export const atRest = (): Urge => ({ out: 0, aim: 0, to: new THREE.Vector3(), wave: 0 });

/** what an urge has come to in one set of hairs or arms: it is quicker to draw in than to reach */
export function urged(urge: Urge | undefined) {
  const now = { out: 0, aim: 0, wave: 0, step(dt: number) {
    if (!urge) return;
    const k = (secs: number) => (dt > 0 ? 1 - Math.exp(-dt / secs) : 0);
    now.out += (Math.min(1, Math.max(-1, urge.out)) - now.out) * k(urge.out < now.out ? 0.22 : 0.5);
    now.aim += (Math.min(1, Math.max(0, urge.aim)) - now.aim) * k(0.5);
    now.wave += (Math.min(1, Math.max(0, urge.wave)) - now.wave) * k(0.4);
  } };
  return now;
}

/** grown toward what is wanted, over some seconds */
export const toward = (now: number, want: number, dt: number) => now + (Math.max(0.05, Math.min(1, want)) - now) * (1 - Math.exp(-dt / 2.5));

/** how late the body's beat is at each of a set of points of a skin, as the skin lies when this is asked */
export const lateAt = (heart: Pulse | undefined, skin: Skin, spots: number[]) => spots.map((v) => (heart ? heart.late(skin.pos[v * 3], skin.pos[v * 3 + 1], skin.pos[v * 3 + 2]) : 0));

/**
 * Blisters: what stands up on a body where something it took in is harming it. Each is a low dome of clear serum, seated in
 * the surface, no two one size; they come up a few at a time, the first of them largest, throb, and go down again as the
 * harm wears off. At nothing, none is there at all. `tint` gives them something of the colour of what raised them.
 */
export function growBoils(skin: Skin, spots: number[], size: number, seed: number): Extra & { tint(colour: THREE.Color): void } {
  const rand = rng(seed);
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const SERUM = new THREE.Color(0xffe2cf);
  const mat = new THREE.MeshPhysicalMaterial({
    color: SERUM.clone(), roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.86,
    emissive: new THREE.Color(0xffb49a).multiplyScalar(0.2), envMapIntensity: 1.5,
  });
  lit(mat, 'small');
  // (a blister is itself what was done to the body: it is not stained or sickened in its turn, and under black light it
  // glows as serum does, not as a bead)
  mat.userData.plain = true;
  mat.userData.light.uAilK.value = 0;
  mat.userData.light.uPulseK.value = 0;
  mat.userData.light.uFl.value.set(1, 0.2, 0.3, 0);
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  mesh.frustumCulled = false;
  mesh.renderOrder = 13;
  // (a few are large, most are small; and each is a little wider than it is high, lying on the surface it rose from)
  const big = spots.map(() => size * (0.3 + 1.9 * Math.pow(rand(), 2.6))), flat = spots.map(() => 0.42 + 0.3 * rand()), phase = spots.map(() => rand() * 6.28);
  const turn = spots.map(() => rand());
  const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), q = new THREE.Quaternion(), at = new THREE.Vector3(), sc = new THREE.Vector3(), m = new THREE.Matrix4();
  let g = 0, idle = false;
  const self = {
    mesh, grow: 0,
    from(now: number) { g = now; },
    step(dt: number, secs: number) {
      g += (Math.min(1, Math.max(0, self.grow)) - g) * (1 - Math.exp(-dt / 2.2));
      // (at nothing it is still drawn, each at no size: so that the first of them to rise makes nothing new)
      if (g < 0.002 && self.grow <= 0 && idle) return;
      idle = g < 0.002;
      const pos = skin.pos, nor = skin.normals();
      spots.forEach((v, i) => {
        const out = Math.min(1, Math.max(0, (g - turn[i] * 0.7) * 3.4));
        const r = big[i] * out * (1 + 0.07 * Math.sin(secs * 2.3 + phase[i])) + 1e-5, o = v * 3;
        n.set(nor[o], nor[o + 1], nor[o + 2]);
        q.setFromUnitVectors(up, n);
        m.compose(at.set(pos[o], pos[o + 1], pos[o + 2]).addScaledVector(n, r * 0.04), q, sc.set(r, r * flat[i], r));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    tint(colour: THREE.Color) { mat.color.copy(SERUM).lerp(colour, 0.22); mat.emissive.copy(SERUM).lerp(colour, 0.5).multiplyScalar(0.22); },
    dispose() { geo.dispose(); mat.dispose(); },
  };
  self.step(0, 0);
  return self;
}

/**
 * A bead is a drop with something in it, not a ball of paint: its colour is deepest at its middle, where it is looked
 * through at its thickest, and pale and clear toward its rim. (It gives no light of its own, or next to none: what lights
 * it is the room, and the lamps behind it coming through.)
 */
function drop(mat: THREE.Material) {
  patch(mat, 'drop', (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' +
      '{ float dpF = abs(dot(normalize(vNormal), normalize(vViewPosition)));\n' +
      // (what is in it is seen wherever the eye looks through its middle: a round dark heart in a pale jelly, as in spawn)
      '  float dpIn = smoothstep(0.78, 0.87, dpF);\n' +
      '  vec3 dpGel = mix(diffuseColor.rgb, vec3(1.0), 0.5) * (0.7 + 0.45 * (1.0 - dpF));\n' +
      '  diffuseColor.rgb = mix(dpGel, pow(diffuseColor.rgb, vec3(1.5)) * 0.8, 0.92 * dpIn); }');
  });
}

/** Small glossy beads seated in the skin, each swelling a little in its own time. */
export function growNuclei(skin: Skin, spots: number[], colour: number, size: number, seed: number, heart?: Pulse): Extra {
  const rand = rng(seed);
  const geo = new THREE.IcosahedronGeometry(1, 6);
  const mat = new THREE.MeshPhysicalMaterial({
    color: colour, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04,
    emissive: new THREE.Color(colour).multiplyScalar(0.05), envMapIntensity: 1.3,
  });
  drop(mat);
  mat.userData.thin = 0.85;
  lit(mat, 'small');
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const big = spots.map(() => size * (0.55 + 0.9 * rand() * rand())), phase = spots.map(() => rand() * 6.28), late = lateAt(heart, skin, spots);
  const m = new THREE.Matrix4();
  let g = 1;
  const self: Extra = {
    mesh, grow: 1,
    from(now) { g = now; },
    step(dt, secs) {
      g = toward(g, self.grow, dt);
      const pos = skin.pos, nor = skin.normals();
      spots.forEach((v, i) => {
        // (the less grown, the fewer are out: each has its own turn to appear)
        const out = Math.min(1, Math.max(0, (g - (i / spots.length) * 0.75) * 4));
        // (it swells as the beat passes under it; and a very little in a time of its own, so that no two are quite alike)
        const r = big[i] * out * (heart ? 1 + 0.17 * heart.beat(late[i]) + 0.025 * Math.sin(secs * 0.9 + phase[i]) : 1 + 0.1 * Math.sin(secs * 1.6 + phase[i])) + 1e-5, o = v * 3;
        // seated a third of the way into the skin
        m.makeScale(r, r, r).setPosition(pos[o] + nor[o] * r * 0.35, pos[o + 1] + nor[o + 1] * r * 0.35, pos[o + 2] + nor[o + 2] * r * 0.35);
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
  return self;
}

const RINGS = 8, SIDES = 5;

export interface Hairs {
  /** what the body is making them do just now */
  urge?: Urge;
  /** the colour at the tip, where it differs from the root */
  tip?: number;
  /** how thick, as a part of the length: fine for cilia, fat for the fingers of a mantle */
  thick?: number;
  /** each hair's place in a wave that passes along the body, so they follow one another */
  wave?: number[];
  /** 0 to 1: how far it hangs under its own weight, as moss and wet threads do, and does not stand */
  hang?: number;
  /** a band of another colour below the tip; a bead at the tip; rings along it, as on a sea slug's horns */
  band?: number;
  bead?: boolean;
  ringed?: boolean;
  /** the heart of the body they are on: they lean one after another, as the beat goes */
  heart?: Pulse;
}

/**
 * Fine tapering hairs rooted in the skin, each curling its own way and swaying from root to tip.
 *
 * They are in water, and feel it. Each hair knows how fast its own root is going through the
 * room, whether the body is travelling or only turning, and trails behind that: it takes the
 * lean up over half a second and gives it back as slowly, so a body that turns draws its
 * hairs round after it, and one that stops lets them swing on and settle. A thread that hangs
 * hangs toward the floor of the room and not toward the foot of its body, so as the body
 * turns over, its threads float out from it and fall back.
 */
export function growCilia(skin: Skin, spots: number[], colour: number, length: number, seed: number, o: Hairs = {}): Extra {
  const rand = rng(seed), n = spots.length;
  // (a finger with a band, a bead or rings on it needs more of itself to draw them in)
  const bead = !!o.bead, ringed = !!o.ringed, rings = bead || ringed || o.band !== undefined ? 14 : RINGS;
  const belt = o.band !== undefined ? new THREE.Color(o.band) : null;
  const pos = new Float32Array(n * rings * SIDES * 3), nor = new Float32Array(n * rings * SIDES * 3), col = new Float32Array(n * rings * SIDES * 3);
  const index: number[] = [];
  const base = new THREE.Color(colour), end = new THREE.Color(o.tip ?? colour), mix = new THREE.Color();
  const fat = o.thick ?? 0.055, hang = o.hang ?? 0;
  for (let f = 0; f < n; f++) {
    for (let i = 0; i < rings; i++) {
      const t = i / (rings - 1), lit = o.tip === undefined ? 0.5 + 0.75 * t : 0.8 + 0.3 * t;
      // (the tip colour comes in over the last third, as on a sea slug's fingers)
      mix.copy(base);
      // (a band sits below the tip, and then the tip colour is only the tip)
      if (belt) mix.lerp(belt, Math.min(1, Math.max(0, (t - 0.4) / 0.12))).lerp(end, Math.min(1, Math.max(0, (t - 0.76) / 0.08)));
      else mix.lerp(end, Math.min(1, Math.max(0, (t - 0.55) / 0.35)));
      for (let j = 0; j < SIDES; j++) {
        const o = ((f * rings + i) * SIDES + j) * 3;
        col[o] = mix.r * lit; col[o + 1] = mix.g * lit; col[o + 2] = mix.b * lit;
        if (i + 1 < rings) {
          const a = (f * rings + i) * SIDES + j, b = (f * rings + i) * SIDES + ((j + 1) % SIDES);
          index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index);
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.6, emissive: base.clone().multiplyScalar(0.06), side: THREE.DoubleSide });
  lit(mat, 'small');
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;

  // each hair's own length, curl, pace, and the way it leans
  const long = spots.map(() => length * (0.55 + 0.6 * rand())), curl = spots.map(() => 0.5 + 0.9 * rand());
  const pace = spots.map(() => (o.wave ? 0.9 : 0.7 + 0.8 * rand())), phase = spots.map((_, i) => (o.wave ? -o.wave[i] + rand() * 0.5 : rand() * 6.28));
  const lean = spots.map(() => new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5));
  // With a heart, every hair sways at the one pace, and each is behind its neighbour by how far apart they are rooted:
  // so a wave is seen to cross them. (Each is a very little out of its place in it, or they would look combed.)
  const heart = o.heart, late = lateAt(heart, skin, spots), own = spots.map(() => (rand() - 0.5) * 0.7);
  const N = new THREE.Vector3(), S = new THREE.Vector3(), W = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), P = new THREE.Vector3();

  const taper = o.tip === undefined ? 0.7 : 0.45;
  const inv = new THREE.Matrix4(), touch = new THREE.Vector3(), away = new THREE.Vector3();
  // where each root was in the room a frame ago, and the water going past it, as it has come to feel it
  const was = new Float32Array(n * 3), flow = new Float32Array(n * 3), R = new THREE.Vector3(), F = new THREE.Vector3(), G = new THREE.Vector3();
  // (a thread gives to the water far more than a hair that stands, and a fat finger hardly at all)
  const gives = hang > 0 ? 6.5 : fat >= 0.09 ? 1.3 : 2.6;
  // what the body is making them do: reach, point, wave (a thread that hangs is too slack to do much of any)
  const urge = o.urge, will = urged(urge), T = new THREE.Vector3(), X = new THREE.Vector3(), A = new THREE.Vector3(), slack = hang > 0 ? 0.3 : 1;
  let g = 1, known = false;
  const self: Extra = {
    mesh, grow: 1,
    from(now) { g = now; },
    step(dt, secs) {
      g = toward(g, self.grow, dt);
      const sp = skin.pos, sn = skin.normals();
      // where the visitor's pointer is, in this body's own space: hairs near it are swept from it
      const felt = TOUCH.power > 0.01;
      inv.copy(mesh.matrixWorld).invert();
      if (felt) touch.copy(TOUCH.at).applyMatrix4(inv);
      // the floor of the room, as this body has it just now; a thread hangs partly to that and partly to its body's own foot
      G.set(0, -1, 0).transformDirection(inv).multiplyScalar(0.55);
      G.y -= 0.45;
      const take = dt > 0 ? 1 - Math.exp(-dt / 0.5) : 0;
      will.step(dt);
      // Reaching, a hair is longer and thinner and nearly straight; drawn in, short, fat and curled over. What is in it has nowhere else to go.
      const out = will.out * slack, unbent = out > 0 ? 1 - 0.75 * out : 1 - 0.9 * out;
      const aimed = will.aim * slack > 0.01 && !!urge, waved = will.wave * slack;
      if (urge && (aimed || waved > 0.01)) {
        T.copy(urge.to).applyMatrix4(inv);
        // (they are waved across the way to it, and level with the room's floor)
        X.set(0, 1, 0).transformDirection(inv).cross(A.copy(T).normalize());
        if (X.lengthSq() < 1e-6) X.set(1, 0, 0); else X.normalize();
      }
      for (let f = 0; f < n; f++) {
        const v = spots[f] * 3;
        N.set(sn[v], sn[v + 1], sn[v + 2]).normalize();
        // (how far this one stands toward the place they are pointed at, 0 with the body between them to 1; and so how
        // far it can be pointed, and how far it reaches: it is the side of the body toward the place that reaches for it)
        const faces = aimed ? Math.min(1, Math.max(0, 0.5 + 0.7 * A.set(T.x - sp[v], T.y - sp[v + 1], T.z - sp[v + 2]).normalize().dot(N))) : 1;
        const can = aimed ? will.aim * slack * (0.15 + 0.85 * faces) : 0;
        const stretch = out > 0 ? 1 + 1.1 * out * (1 - will.aim * slack * (1 - faces)) : 1 + 0.5 * out, thin = 1 / Math.sqrt(stretch);
        const len = long[f] * (0.25 + 0.75 * g) * stretch;
        // it bends in one plane: from straight out toward the side it leans to
        S.copy(lean[f]).addScaledVector(N, -lean[f].dot(N)).normalize();
        let swept = 0;
        if (felt) {
          away.set(sp[v] - touch.x, sp[v + 1] - touch.y, sp[v + 2] - touch.z);
          swept = TOUCH.power * Math.exp(-away.lengthSq() / 0.1);
          if (swept > 0.01) S.lerp(away.addScaledVector(N, -away.dot(N)).normalize(), Math.min(1, swept * 1.4)).normalize();
        }
        W.crossVectors(N, S);
        if (hang > 0 && W.lengthSq() < 1e-6) W.set(1, 0, 0);
        P.set(sp[v], sp[v + 1], sp[v + 2]).addScaledVector(N, -len * 0.06);
        // how its root is going through the room, and so how the water goes past it
        {
          const o = f * 3;
          R.set(sp[v], sp[v + 1], sp[v + 2]).applyMatrix4(mesh.matrixWorld);
          if (known && dt > 0) {
            let vx = (was[o] - R.x) / dt, vy = (was[o + 1] - R.y) / dt, vz = (was[o + 2] - R.z) / dt;
            const sp2 = vx * vx + vy * vy + vz * vz;
            // (a body that is set down somewhere else has not swum there: nothing is felt of that)
            if (sp2 > 64) vx = vy = vz = 0;
            else if (sp2 > 0.36) { const k = 0.6 / Math.sqrt(sp2); vx *= k; vy *= k; vz *= k; }
            flow[o] += (vx - flow[o]) * take; flow[o + 1] += (vy - flow[o + 1]) * take; flow[o + 2] += (vz - flow[o + 2]) * take;
          }
          was[o] = R.x; was[o + 1] = R.y; was[o + 2] = R.z;
          const l = Math.hypot(flow[o], flow[o + 1], flow[o + 2]);
          if (l > 1e-5) F.set(flow[o], flow[o + 1], flow[o + 2]).transformDirection(inv).multiplyScalar(Math.min(1.5, l * gives)); else F.set(0, 0, 0);
        }
        const step = len / (rings - 1);
        // where it is in its sway: by the body's heart, as late as it is rooted; or, with none, in a time of its own
        const sway = heart ? (o.wave ? heart.turn(0, 0.45) - o.wave[f] : heart.turn(late[f], 0.45, 1.7)) + own[f] : secs * pace[f] + phase[f];
        for (let i = 0; i < rings; i++) {
          const t = i / (rings - 1), at = sway - t * 2.4;
          // (it goes over quicker than it comes back, as a cilium does: a stroke, and a slower recovery)
          const bend = ((curl[f] + 0.55 * (Math.sin(at) + (heart ? 0.2 * Math.sin(2 * at + 0.9) : 0))) * unbent + 1.3 * swept) * t;
          D.copy(N).multiplyScalar(Math.cos(bend)).addScaledVector(S, Math.sin(bend));
          // pointed: it leaves as it is rooted and is turned to the place along its length; and waved, across the way to it
          if (can > 0) D.lerp(A.set(T.x - P.x, T.y - P.y, T.z - P.z).normalize(), can * Math.min(1, t * 1.6) * 0.85);
          if (waved > 0.01) D.addScaledVector(X, waved * 0.7 * t * Math.sin(secs * 6.2 + phase[f] * 0.25 - t * 1.8));
          // a hanging thread leaves as it is rooted and is straight down by its end, swinging a little
          if (hang > 0) { D.multiplyScalar(1 - hang * Math.min(1, t * 2.2)).addScaledVector(G, hang * Math.min(1, t * 2.2)); D.x += 0.1 * hang * t * Math.sin(heart ? sway * 0.64 : secs * 0.7 + phase[f]); }
          // and it trails in the water going past it, more toward its end
          D.addScaledVector(F, Math.min(1, t * 1.6));
          if (D.lengthSq() < 1e-6) D.copy(N);
          D.normalize();
          if (i > 0) P.addScaledVector(D, step);
          E.crossVectors(D, W);
          let r = (len * fat * Math.pow(1 - t, taper) + len * 0.005) * thin / stretch;
          // a bead: the finger keeps its width, swells just short of its end, and closes
          if (bead) r = (len / stretch) * fat * thin * ((0.5 + 0.5 * (1 - t)) + 0.85 * Math.exp(-(((t - 0.88) / 0.075) ** 2))) * (i === rings - 1 ? 0.2 : 1);
          if (ringed && i > 0 && i < rings - 2) r *= i % 2 ? 1.2 : 0.86;
          for (let j = 0; j < SIDES; j++) {
            const a = (j / SIDES) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), o = ((f * rings + i) * SIDES + j) * 3;
            const nx = W.x * ca + E.x * sa, ny = W.y * ca + E.y * sa, nz = W.z * ca + E.z * sa;
            pos[o] = P.x + nx * r; pos[o + 1] = P.y + ny * r; pos[o + 2] = P.z + nz * r;
            nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
          }
        }
      }
      known = true;
      geo.getAttribute('position').needsUpdate = true;
      geo.getAttribute('normal').needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
  return self;
}

/** A cup turned from its profile: a raised lip round a hollow, deep in colour at its middle and the colour of its rim at its lip. One across, standing up along y. */
export function cup(colour: number, rim: number = colour, round = 14): THREE.BufferGeometry {
  const geo = new THREE.LatheGeometry([[0.001, 0.03], [0.3, 0.05], [0.5, 0.17], [0.68, 0.36], [0.85, 0.43], [1, 0.31], [1.06, 0.1], [1, 0]].map(([x, y]) => new THREE.Vector2(x, y)), round);
  const at = geo.getAttribute('position'), col = new Float32Array(at.count * 3);
  const deep = new THREE.Color(colour).multiplyScalar(0.35), lip = new THREE.Color(rim), c = new THREE.Color();
  for (let i = 0; i < at.count; i++) {
    const r = Math.hypot(at.getX(i), at.getZ(i));
    c.copy(deep).lerp(lip, Math.min(1, Math.max(0, (r - 0.35) / 0.45)));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** Suckers: small cups seated in the skin, rim outward, each opening and closing a little in its own time. */
export function growSuckers(skin: Skin, spots: number[], colour: number, size: number, seed: number, rim?: number, heart?: Pulse): Extra {
  const rand = rng(seed);
  const geo = cup(colour, rim), lip = new THREE.Color(rim ?? colour);
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.24, clearcoat: 0.9, clearcoatRoughness: 0.15, side: THREE.DoubleSide, emissive: lip.clone().multiplyScalar(0.05) });
  lit(mat, 'small');
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const big = spots.map(() => size * (0.5 + 0.7 * rand())), phase = spots.map(() => rand() * 6.28), late = lateAt(heart, skin, spots);
  const up = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), m = new THREE.Matrix4();
  let g = 1;
  const self: Extra = {
    mesh, grow: 1,
    from(now) { g = now; },
    step(dt, secs) {
      g = toward(g, self.grow, dt);
      const pos = skin.pos, nor = skin.normals();
      spots.forEach((v, i) => {
        const out = Math.min(1, Math.max(0, (g - (i / spots.length) * 0.7) * 4));
        // it opens wide and flat, then draws in and stands up
        // (with a heart, it opens as the beat passes under it and draws in between)
        const open = heart ? 1.5 * heart.beat(late[i]) - 0.4 + 0.12 * Math.sin(secs * 0.6 + phase[i]) : Math.sin(secs * 0.9 + phase[i]), r = big[i] * out + 1e-5, o = v * 3;
        N.set(nor[o], nor[o + 1], nor[o + 2]).normalize();
        q.setFromUnitVectors(up, N);
        m.compose(P.set(pos[o], pos[o + 1], pos[o + 2]).addScaledVector(N, -r * 0.04), q, S.set(r * (1 + 0.12 * open), r * (1 - 0.22 * open), r * (1 + 0.12 * open)));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
  return self;
}

export type FungusForm = 'cap' | 'parasol' | 'bell' | 'funnel' | 'shelf' | 'coral';

// Each fruiting body that is turned from a profile: rings of [how wide, how high, how light], from the foot up.
// The first `stalk` rings are stalk (pale); the rest take the cap's colour. `ruffle` waves the rim.
const TURNED: Record<Exclude<FungusForm, 'shelf' | 'coral'>, { rings: [number, number, number][]; stalk: number; ruffle?: number }> = {
  // a stalk, a skirt under the cap, and a dome over it
  cap: { stalk: 3, rings: [[0.1, 0, 0.5], [0.075, 0.55, 0.62], [0.09, 0.7, 0.7], [0.5, 0.66, 0.32], [0.56, 0.74, 0.8], [0.46, 0.9, 0.95], [0.26, 1.02, 1.05], [0, 1.07, 1.1]] },
  // tall and thin, with a ring on the stalk and a wide flat cap with a dark boss
  parasol: { stalk: 5, rings: [[0.07, 0, 0.5], [0.045, 0.42, 0.62], [0.085, 0.47, 0.8], [0.045, 0.52, 0.64], [0.05, 0.76, 0.7], [0.6, 0.71, 0.3], [0.66, 0.76, 0.85], [0.5, 0.85, 1], [0.2, 0.92, 1.05], [0.08, 0.99, 0.62], [0, 1, 0.55]] },
  // a narrow bonnet on a hair of a stalk
  bell: { stalk: 3, rings: [[0.035, 0, 0.5], [0.028, 0.5, 0.62], [0.034, 0.56, 0.66], [0.25, 0.4, 0.3], [0.27, 0.48, 0.74], [0.22, 0.72, 0.92], [0.13, 0.93, 1.02], [0.05, 1.03, 1.08], [0, 1.05, 1.08]] },
  // a trumpet: its gills run down its outside, and its rim is waved
  funnel: { stalk: 2, ruffle: 0.13, rings: [[0.07, 0, 0.62], [0.06, 0.3, 0.72], [0.11, 0.5, 0.5], [0.32, 0.76, 0.42], [0.52, 0.95, 0.85], [0.58, 1, 1.05], [0.42, 0.93, 0.9], [0.15, 0.8, 0.55], [0, 0.76, 0.4]] },
};

function turned(form: keyof typeof TURNED, cap: THREE.Color) {
  const { rings, stalk, ruffle = 0 } = TURNED[form], T = 22, pos: number[] = [], col: number[] = [], index: number[] = [];
  const pale = new THREE.Color(0xf3ead8);
  rings.forEach(([r, y, k], i) => {
    for (let j = 0; j < T; j++) {
      const a = (j / T) * Math.PI * 2, wave = i >= stalk ? 1 + ruffle * Math.sin(a * 5 + 1) * (r > 0.3 ? 1 : 0.3) : 1;
      pos.push(Math.cos(a) * r * wave, y + (i >= stalk ? ruffle * 0.3 * r * Math.sin(a * 5 + 1) : 0), Math.sin(a) * r * wave);
      const c = (i < stalk ? pale : cap).clone().multiplyScalar(k);
      col.push(c.r, c.g, c.b);
      if (i + 1 < rings.length) { const p = i * T + j, q = i * T + ((j + 1) % T); index.push(p, p + T, q, q, p + T, q + T); }
    }
  });
  return { pos, col, index };
}

/** A bracket: a fan standing straight out of what it grows on, thick at its root and thin at its lobed rim, with rings on top and gills beneath. */
function shelf(cap: THREE.Color) {
  const A = 22, R = 7, spread = 1.45, pos: number[] = [], col: number[] = [], index: number[] = [];
  const rim = cap.clone().lerp(new THREE.Color(0xfff1c8), 0.55), gill = cap.clone().lerp(new THREE.Color(0xf6ecd8), 0.75);
  for (let i = 0; i <= A; i++) {
    const th = (i / A - 0.5) * 2 * spread, edge = 1 + 0.1 * Math.cos(th * 5.4) + 0.03 * Math.sin(th * 11 + 1);
    // (top from the root out to the rim, then back underneath)
    for (let k = 0; k < 2 * (R + 1); k++) {
      const under = k > R, rho = (under ? 2 * R + 1 - k : k) / R, r = 0.04 + 0.62 * rho * edge;
      const top = 0.15 * (1 - rho * rho) - 0.06 * rho * rho * rho + rho * rho * (0.06 * Math.sin(th * 7.3) + 0.035 * Math.sin(th * 13.1 + 2));
      const z = under ? top - 0.17 * (1 - 0.86 * rho) - (i % 2 ? 0.02 : 0) * Math.sin(Math.PI * Math.min(1, rho)) : top;
      pos.push(Math.sin(th) * r, Math.cos(th) * r - 0.04, z);
      const c = under ? gill.clone().multiplyScalar(i % 2 ? 0.62 : 0.95) : cap.clone().lerp(rim, Math.pow(rho, 2.2)).multiplyScalar(0.8 + 0.2 * Math.sin(rho * 21 + Math.sin(th * 3) * 1.5));
      col.push(c.r, c.g, c.b);
      if (i < A && k + 1 < 2 * (R + 1)) { const p = i * 2 * (R + 1) + k, q = p + 2 * (R + 1); index.push(p, q, p + 1, p + 1, q, q + 1); }
    }
  }
  return { pos, col, index };
}

/** Coral fungus: three trunks that fork, and fork again at their tips. */
function coral(cap: THREE.Color) {
  const pos: number[] = [], col: number[] = [], index: number[] = [], S = 5;
  let seed = 7;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const foot = cap.clone().multiplyScalar(0.7), tip = cap.clone().lerp(new THREE.Color(0xfff3dc), 0.6);
  const U = new THREE.Vector3(), W = new THREE.Vector3(), c = new THREE.Color();
  const seg = (a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number) => {
    const d = b.clone().sub(a).normalize(), at = pos.length / 3;
    U.crossVectors(d, Math.abs(d.y) < 0.9 ? W.set(0, 1, 0) : W.set(1, 0, 0)).normalize();
    W.crossVectors(d, U);
    for (const [p, r] of [[a, ra], [b, rb]] as [THREE.Vector3, number][]) for (let k = 0; k < S; k++) {
      const an = (k / S) * Math.PI * 2;
      pos.push(p.x + (U.x * Math.cos(an) + W.x * Math.sin(an)) * r, p.y + (U.y * Math.cos(an) + W.y * Math.sin(an)) * r, p.z + (U.z * Math.cos(an) + W.z * Math.sin(an)) * r);
      c.copy(foot).lerp(tip, Math.min(1, p.y * p.y));
      col.push(c.r, c.g, c.b);
    }
    for (let k = 0; k < S; k++) { const p = at + k, q = at + ((k + 1) % S); index.push(p, p + S, q, q, p + S, q + S); }
  };
  const grow = (p: THREE.Vector3, d: THREE.Vector3, len: number, r: number, depth: number) => {
    let cur = p;
    for (let k = 0; k < 2; k++) {
      d = d.clone().add(new THREE.Vector3((rnd() - 0.5) * 0.3, 0.22, (rnd() - 0.5) * 0.3)).normalize();
      const next = cur.clone().addScaledVector(d, len / 2);
      seg(cur, next, r * (1 - 0.12 * k), r * (0.88 - 0.12 * k));
      cur = next;
    }
    const kids = 2 + (rnd() < 0.3 ? 1 : 0), turn = rnd() * 6.283, u = new THREE.Vector3(-d.y, d.x, 0.001).normalize(), w = new THREE.Vector3().crossVectors(d, u);
    for (let k = 0; k < kids; k++) {
      const a = turn + (k / kids) * 6.283, nd = d.clone().addScaledVector(u, Math.cos(a) * 0.5).addScaledVector(w, Math.sin(a) * 0.5).normalize();
      if (depth === 0) seg(cur, cur.clone().addScaledVector(nd, len * 0.42), r * 0.62, r * 0.12); else grow(cur, nd, len * 0.74, r * 0.7, depth - 1);
    }
  };
  for (let t = 0; t < 3; t++) { const a = (t / 3) * 6.283 + 0.4; grow(new THREE.Vector3(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03), new THREE.Vector3(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3).normalize(), 0.42, 0.06, 1); }
  return { pos, col, index };
}

/**
 * Fungus: fruiting bodies standing out from whatever they are rooted in, in clumps. They
 * fruit as far as they are grown: after a wet week they are out, in a dry one they are pins.
 * `form` is the kind: caps on stalks, parasols, bonnets, trumpets, brackets, or coral.
 */
export function growFungus(skin: Skin, spots: number[], colour: number, size: number, seed: number, form: FungusForm = 'cap', heart?: Pulse): Extra {
  const rand = rng(seed);
  const cap = new THREE.Color(colour);
  const { pos, col, index } = form === 'shelf' ? shelf(cap) : form === 'coral' ? coral(cap) : turned(form, cap);
  // (a bracket is wider than a cap is, and coral taller)
  const large = form === 'shelf' ? 1.35 : form === 'coral' ? 1.5 : form === 'bell' ? 0.85 : 1;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, sheen: 0.8, sheenColor: cap, emissive: cap.clone().multiplyScalar(0.06), side: form === 'shelf' || form === 'funnel' ? THREE.DoubleSide : THREE.FrontSide });
  // A cap is not one even colour, as a painted one is. Fine streaks run from its middle out to its rim, it is flecked, and
  // it is paler at the rim where it is thinnest.
  patch(mat, 'fungus', (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFgP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFgP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFgP;\nfloat fgH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n' +
        'float fgN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);\n' +
        '  return mix(mix(mix(fgH(i), fgH(i + vec3(1,0,0)), f.x), mix(fgH(i + vec3(0,1,0)), fgH(i + vec3(1,1,0)), f.x), f.y), mix(mix(fgH(i + vec3(0,0,1)), fgH(i + vec3(1,0,1)), f.x), mix(fgH(i + vec3(0,1,1)), fgH(i + vec3(1,1,1)), f.x), f.y), f.z); }')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' +
        '{ float fgR = length(vFgP.xz), fgA = atan(vFgP.z, vFgP.x), fgOut = smoothstep(0.12, 0.45, fgR);\n' +
        '  float fgS = 0.5 + 0.5 * sin(fgA * 31.0 + 2.5 * fgN(vFgP * 5.0));\n' +
        '  diffuseColor.rgb *= mix(1.0, mix(0.8, 1.08, fgS), fgOut) * mix(0.84, 1.1, fgN(vFgP * 26.0));\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15))) * 0.6 + 0.4, 0.3 * smoothstep(0.38, 0.62, fgR)); }');
  });
  lit(mat, 'small');
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const big = spots.map(() => size * large * (0.45 + 0.75 * rand())), tilt = spots.map(() => new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(form === 'shelf' ? 0.25 : 0.5)), roll = spots.map(() => rand() * Math.PI * 2);
  const up = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), m = new THREE.Matrix4();
  const late = lateAt(heart, skin, spots);
  let g = 1;
  const self: Extra = {
    mesh, grow: 1,
    from(now) { g = now; },
    step(dt, secs) {
      g = toward(g, self.grow, dt);
      const sp = skin.pos, sn = skin.normals();
      spots.forEach((v, i) => {
        const o = v * 3;
        N.set(sn[o], sn[o + 1], sn[o + 2]).add(tilt[i]).normalize();
        q.setFromUnitVectors(up, N).multiply(r.setFromAxisAngle(up, roll[i]));
        // a pin first, then the stalk lengthens and the cap opens
        const out = Math.min(1, Math.max(0.12, (g - (i / spots.length) * 0.5) * 2.2));
        const h = big[i] * out, w = big[i] * (0.35 + 0.65 * out * out) * (1 + 0.03 * (heart ? heart.swing(late[i], 0.35) : Math.sin(secs * 0.8 + i)));
        P.set(sp[o], sp[o + 1], sp[o + 2]).addScaledVector(N, -h * 0.05);
        mesh.setMatrixAt(i, m.compose(P, q, S.set(w, h, w)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
  return self;
}

const VRINGS = 70, VSIDES = 6;

/**
 * Vines: long tapering stems that follow routes laid out for them, in and out through the
 * pores of the wall, with small buds along them. A vine is drawn only as far as it is grown,
 * and its tip is always fine and always searching a little from side to side.
 */
export function growVines(routes: THREE.Vector3[][], colour: number, tip: number, thick: number, seed: number, out?: number[], heart?: Pulse): Extra {
  const rand = rng(seed), n = routes.length;
  const curves = routes.map((r) => new THREE.CatmullRomCurve3(r, false, 'centripetal'));
  // How far along its route each vine is at the least: `out` is which of its points that is (the first one over a rib,
  // from `weave`). Drawn back as far as it goes, a vine is still out of its pore and lying on the first rib: a stub
  // that can be seen, as a hair drawn back is still a short hair. Left out, it may be drawn back to its root.
  const stub = routes.map((r, f) => {
    const k = Math.min(out?.[f] ?? 0, r.length - 1);
    if (k <= 0) return 0;
    let to = 0, all = 0;
    for (let i = 1; i < r.length; i++) { const d = r[i].distanceTo(r[i - 1]); all += d; if (i <= k) to += d; }
    return all > 0 ? Math.min(0.6, to / all) : 0;
  });
  // each route, walked once at even steps, with a frame at every step
  const M = 160;
  const lines = curves.map((c) => {
    const pts = c.getSpacedPoints(M), frames = c.computeFrenetFrames(M, false);
    return { pts, nor: frames.normals, bin: frames.binormals, length: c.getLength() };
  });
  const pos = new Float32Array(n * VRINGS * VSIDES * 3), nor = new Float32Array(n * VRINGS * VSIDES * 3), col = new Float32Array(n * VRINGS * VSIDES * 3);
  const index: number[] = [];
  const base = new THREE.Color(colour), end = new THREE.Color(tip), mix = new THREE.Color();
  for (let f = 0; f < n; f++) for (let i = 0; i + 1 < VRINGS; i++) for (let j = 0; j < VSIDES; j++) {
    const a = (f * VRINGS + i) * VSIDES + j, b = (f * VRINGS + i) * VSIDES + ((j + 1) % VSIDES);
    index.push(a, b, a + VSIDES, b, b + VSIDES, a + VSIDES);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index);
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.7, sheen: 0.5, sheenColor: end, emissive: base.clone().multiplyScalar(0.05) });
  lit(mat, 'small');
  const stems = new THREE.Mesh(geo, mat);
  stems.castShadow = stems.receiveShadow = true;
  stems.frustumCulled = false;

  // buds: one every so often along each vine, on alternate sides
  const buds: { f: number; at: number; side: number; big: number }[] = [];
  lines.forEach((l, f) => {
    for (let d = 0.16 + rand() * 0.1; d < l.length - 0.05; d += 0.2 + rand() * 0.18) buds.push({ f, at: d / l.length, side: buds.length % 2 ? 1 : -1, big: thick * (0.8 + rand() * 0.6) });
  });
  const budGeo = new THREE.IcosahedronGeometry(1, 5);
  const budMat = new THREE.MeshPhysicalMaterial({ color: tip, roughness: 0.2, clearcoat: 1, emissive: end.clone().multiplyScalar(0.08) });
  drop(budMat);
  budMat.userData.thin = 0.85;
  lit(budMat, 'small');
  const beads = new THREE.InstancedMesh(budGeo, budMat, Math.max(1, buds.length));
  beads.castShadow = true;
  beads.frustumCulled = false;
  const group = new THREE.Group();
  group.add(stems, beads);

  const phase = routes.map(() => rand() * 6.28), m = new THREE.Matrix4();
  const P = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
  let g = 1;
  /** the middle of vine f, a part `u` of the way along its whole route, with its frame */
  const at = (f: number, u: number) => {
    const l = lines[f], x = Math.min(M - 1e-4, Math.max(0, u * M)), i = Math.floor(x), t = x - i;
    P.lerpVectors(l.pts[i], l.pts[i + 1], t);
    N.copy(l.nor[i]).lerp(l.nor[i + 1], t).normalize();
    B.copy(l.bin[i]).lerp(l.bin[i + 1], t).normalize();
  };
  // (how late the beat is at each bud: it passes along a vine, bud after bud)
  const lateBud = buds.map((b) => { at(b.f, b.at); return heart ? heart.late(P.x, P.y, P.z) : 0; });
  const self: Extra = {
    mesh: group, grow: 1,
    from(now) { g = now; },
    step(dt, secs) {
      g = toward(g, self.grow, dt);
      for (let f = 0; f < n; f++) {
        for (let i = 0; i < VRINGS; i++) {
          const t = i / (VRINGS - 1);
          at(f, t * (stub[f] + (1 - stub[f]) * g));
          // the last quarter of what has grown searches from side to side
          const loose = Math.max(0, (t - 0.72) / 0.28), sway = loose * loose * 0.07 * Math.sin(secs * 0.9 + phase[f] + t * 3);
          P.addScaledVector(B, sway).addScaledVector(N, sway * 0.6 * Math.cos(secs * 0.7 + phase[f]));
          const r = thick * (1 - 0.82 * Math.pow(t, 1.4)) * (i === VRINGS - 1 ? 0.2 : 1);
          mix.copy(base).lerp(end, Math.pow(t, 1.6));
          for (let j = 0; j < VSIDES; j++) {
            const a = (j / VSIDES) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), o = ((f * VRINGS + i) * VSIDES + j) * 3;
            const nx = N.x * ca + B.x * sa, ny = N.y * ca + B.y * sa, nz = N.z * ca + B.z * sa;
            pos[o] = P.x + nx * r; pos[o + 1] = P.y + ny * r; pos[o + 2] = P.z + nz * r;
            nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
            col[o] = mix.r; col[o + 1] = mix.g; col[o + 2] = mix.b;
          }
        }
      }
      buds.forEach((b, i) => {
        // a bud opens once the vine has grown a little way past it
        const out = Math.min(1, Math.max(0, (stub[b.f] + (1 - stub[b.f]) * g - b.at - 0.03) * 9));
        at(b.f, b.at);
        const r = b.big * out * (1 + (heart ? 0.16 * heart.beat(lateBud[i]) : 0.08 * Math.sin(secs * 1.4 + i))) + 1e-5;
        P.addScaledVector(B, b.side * (thick * 0.8 + r * 0.6));
        beads.setMatrixAt(i, m.makeScale(r, r, r).setPosition(P));
      });
      beads.instanceMatrix.needsUpdate = true;
      geo.getAttribute('position').needsUpdate = true;
      geo.getAttribute('normal').needsUpdate = true;
      geo.getAttribute('color').needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); budGeo.dispose(); budMat.dispose(); },
  };
  return self;
}

interface Former { place(d: THREE.Vector3, s: number, lift: number, out: THREE.Vector3): THREE.Vector3 }

/**
 * A route for a vine through a wall of cells: from a root inside, out through the middle of
 * the nearest cell, over the rib to the next cell, in through that one, under the next rib,
 * and so on. It goes through pores and over or under ribs, and never through one.
 * `cells` are the middles of the cells, as directions; `barred` are cells it must keep out of.
 */
export function weave(form: Former, cells: THREE.Vector3[], barred: (i: number) => boolean, from: THREE.Vector3, depth: number, hops: number, seed: number, second: { cells: THREE.Vector3[]; depth: number } | null = null): THREE.Vector3[] {
  const rand = rng(seed), seen = new Set<number>(), route: THREE.Vector3[] = [];
  const nearest = (d: THREE.Vector3) => {
    let best = -1, ba = 9;
    cells.forEach((p, i) => {
      if (seen.has(i) || barred(i)) return;
      const a = p.angleTo(d) * (0.85 + 0.3 * rand());
      if (a < ba) { ba = a; best = i; }
    });
    return best;
  };
  const start = from.clone().normalize(), mid = new THREE.Vector3();
  route.push(form.place(start, depth, 0, new THREE.Vector3()));
  // where there is a second wall inside, it is passed first, through the middle of its nearest cell
  let aim = start;
  if (second && second.cells.length > 0) {
    aim = second.cells.reduce((a, b) => (b.angleTo(start) < a.angleTo(start) ? b : a));
    route.push(form.place(aim, second.depth, 0, new THREE.Vector3()));
  }
  let here = nearest(aim);
  if (here < 0) return [];
  seen.add(here);
  if (!second) route.push(form.place(mid.copy(start).lerp(cells[here], 0.6).normalize(), (depth + 1) / 2, 0, new THREE.Vector3()));
  route.push(form.place(cells[here], 1, 0, new THREE.Vector3()));
  const under = second ? Math.min(0.9, Math.max(0.86, second.depth + 0.07)) : 0.86;
  let outside = true;
  for (let h = 0; h < hops; h++) {
    const next = nearest(cells[here]);
    if (next < 0 || cells[next].angleTo(cells[here]) > 0.9) break;
    seen.add(next);
    mid.copy(cells[here]).add(cells[next]).normalize();
    // over the rib when it has come out, under it when it has gone in
    route.push(outside ? form.place(mid, 1, 0.085, new THREE.Vector3()) : form.place(mid, under, 0, new THREE.Vector3()));
    route.push(form.place(cells[next], 1, 0, new THREE.Vector3()));
    outside = !outside;
    here = next;
  }
  // it ends a little way on, out in the open if it came out last
  const on = cells[here].clone().add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.3)).normalize();
  route.push(outside ? form.place(on, 1, 0.16, new THREE.Vector3()) : form.place(on, under - 0.04, 0, new THREE.Vector3()));
  return route;
}


/**
 * Mist: fine drops held in and about the body, drifting, as fog hangs in a wood. How much of
 * it there is, is how far it is grown; in clear air there is none.
 * `at` gives a place for a drop: a direction out of the middle and how far out, 1 being the wall.
 */
export function growMist(at: (d: THREE.Vector3, s: number, out: THREE.Vector3) => THREE.Vector3, size: number, colour: number, count: number, seed: number): Extra {
  const rand = rng(seed);
  const pos = new Float32Array(count * 3), aSeed = new Float32Array(count);
  const d = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const y = rand() * 2 - 1, a = rand() * Math.PI * 2, c = Math.sqrt(1 - y * y);
    // most of it lies low and close to the wall, inside and out
    at(d.set(Math.cos(a) * c, y * (0.5 + 0.5 * rand()) - 0.15, Math.sin(a) * c).normalize(), 0.55 + 0.8 * Math.pow(rand(), 0.8), p);
    pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
    aSeed[i] = rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uAmount: { value: 0 }, uSize: { value: size }, uColour: { value: new THREE.Color(colour) }, uTall: { value: 800 } },
    vertexShader: `
      attribute float aSeed; uniform float uTime, uSize, uAmount, uTall; varying float vA;
      void main() {
        vec3 p = position;
        float t = uTime * (0.05 + 0.06 * aSeed) + aSeed * 40.0;
        // it drifts in slow loops and sinks a little, and comes round again
        p += uSize * 1.6 * vec3(sin(t * 1.3 + aSeed * 9.0), 0.6 * sin(t * 0.9 + aSeed * 5.0), cos(t * 1.1 + aSeed * 7.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        // the less mist, the fewer drops are out
        vA = smoothstep(aSeed * 0.9, aSeed * 0.9 + 0.12, uAmount) * (0.5 + 0.5 * sin(t * 2.0 + aSeed * 20.0) * 0.5 + 0.25);
        gl_PointSize = uSize * (0.6 + 1.4 * fract(aSeed * 13.7)) * uTall / max(0.1, -mv.z);
      }`,
    fragmentShader: `
      uniform vec3 uColour; varying float vA;
      void main() {
        float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
        gl_FragColor = vec4(uColour, a * a * vA * 0.11);
      }`,
  });
  const mesh = new THREE.Points(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  let g = 0;
  const self: Extra = {
    mesh, grow: 0,
    from(now) { g = now; },
    step(dt, secs) {
      // (unlike the rest, mist may be wholly gone)
      g += (Math.min(1, Math.max(0, self.grow)) - g) * (1 - Math.exp(-dt / 4));
      mat.uniforms.uTime.value = secs;
      mat.uniforms.uAmount.value = g;
      mat.uniforms.uTall.value = (typeof window !== 'undefined' ? window.innerHeight : 800) * 1.2;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
  return self;
}
