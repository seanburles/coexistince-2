// Smaller things that live on an inner body and are carried by it: clusters of nuclei, like
// roe, and tufts of cilia that sway. Each has a colour of its own, so a body is never one
// colour all through. They ride the skin they are rooted in: where it goes, they go.

import * as THREE from 'three';
import type { Skin } from './tissue';
import { rng } from './rng';

export interface Extra {
  mesh: THREE.Object3D;
  /** how far grown it is to be, 0 to 1. It comes to this slowly: nothing grows in a moment. */
  grow: number;
  step(dt: number, secs: number): void;
  dispose(): void;
}

/** grown toward what is wanted, over some seconds */
const toward = (now: number, want: number, dt: number) => now + (Math.max(0.05, Math.min(1, want)) - now) * (1 - Math.exp(-dt / 2.5));

/** Small glossy beads seated in the skin, each swelling a little in its own time. */
export function growNuclei(skin: Skin, spots: number[], colour: number, size: number, seed: number): Extra {
  const rand = rng(seed);
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const mat = new THREE.MeshPhysicalMaterial({
    color: colour, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1,
    emissive: new THREE.Color(colour).multiplyScalar(0.22), envMapIntensity: 1.3,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const big = spots.map(() => size * (0.55 + 0.9 * rand() * rand())), phase = spots.map(() => rand() * 6.28);
  const m = new THREE.Matrix4();
  let g = 1;
  const self: Extra = {
    mesh, grow: 1,
    step(dt, secs) {
      g = toward(g, self.grow, dt);
      const pos = skin.pos, nor = skin.normals();
      spots.forEach((v, i) => {
        // (the less grown, the fewer are out: each has its own turn to appear)
        const out = Math.min(1, Math.max(0, (g - (i / spots.length) * 0.75) * 4));
        const r = big[i] * out * (1 + 0.1 * Math.sin(secs * 1.6 + phase[i])) + 1e-5, o = v * 3;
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
  /** the colour at the tip, where it differs from the root */
  tip?: number;
  /** how thick, as a part of the length: fine for cilia, fat for the fingers of a mantle */
  thick?: number;
  /** each hair's place in a wave that passes along the body, so they follow one another */
  wave?: number[];
  /** 0 to 1: how far it hangs under its own weight, as moss and wet threads do, and does not stand */
  hang?: number;
}

/** Fine tapering hairs rooted in the skin, each curling its own way and swaying from root to tip. */
export function growCilia(skin: Skin, spots: number[], colour: number, length: number, seed: number, o: Hairs = {}): Extra {
  const rand = rng(seed), n = spots.length;
  const pos = new Float32Array(n * RINGS * SIDES * 3), nor = new Float32Array(n * RINGS * SIDES * 3), col = new Float32Array(n * RINGS * SIDES * 3);
  const index: number[] = [];
  const base = new THREE.Color(colour), end = new THREE.Color(o.tip ?? colour), mix = new THREE.Color();
  const fat = o.thick ?? 0.055, hang = o.hang ?? 0;
  for (let f = 0; f < n; f++) {
    for (let i = 0; i < RINGS; i++) {
      const t = i / (RINGS - 1), lit = o.tip === undefined ? 0.5 + 0.75 * t : 0.8 + 0.3 * t;
      // (the tip colour comes in over the last third, as on a sea slug's fingers)
      mix.copy(base).lerp(end, Math.min(1, Math.max(0, (t - 0.55) / 0.35)));
      for (let j = 0; j < SIDES; j++) {
        const o = ((f * RINGS + i) * SIDES + j) * 3;
        col[o] = mix.r * lit; col[o + 1] = mix.g * lit; col[o + 2] = mix.b * lit;
        if (i + 1 < RINGS) {
          const a = (f * RINGS + i) * SIDES + j, b = (f * RINGS + i) * SIDES + ((j + 1) % SIDES);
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
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.6, emissive: base.clone().multiplyScalar(0.18), side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;

  // each hair's own length, curl, pace, and the way it leans
  const long = spots.map(() => length * (0.55 + 0.6 * rand())), curl = spots.map(() => 0.5 + 0.9 * rand());
  const pace = spots.map(() => (o.wave ? 0.9 : 0.7 + 0.8 * rand())), phase = spots.map((_, i) => (o.wave ? -o.wave[i] + rand() * 0.5 : rand() * 6.28));
  const lean = spots.map(() => new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5));
  const N = new THREE.Vector3(), S = new THREE.Vector3(), W = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), P = new THREE.Vector3();

  let g = 1;
  const self: Extra = {
    mesh, grow: 1,
    step(dt, secs) {
      g = toward(g, self.grow, dt);
      const sp = skin.pos, sn = skin.normals();
      for (let f = 0; f < n; f++) {
        const v = spots[f] * 3, len = long[f] * (0.25 + 0.75 * g);
        N.set(sn[v], sn[v + 1], sn[v + 2]).normalize();
        // it bends in one plane: from straight out toward the side it leans to
        S.copy(lean[f]).addScaledVector(N, -lean[f].dot(N)).normalize();
        W.crossVectors(N, S);
        if (hang > 0 && W.lengthSq() < 1e-6) W.set(1, 0, 0);
        P.set(sp[v], sp[v + 1], sp[v + 2]).addScaledVector(N, -len * 0.06);
        const step = len / (RINGS - 1);
        for (let i = 0; i < RINGS; i++) {
          const t = i / (RINGS - 1);
          const bend = (curl[f] + 0.55 * Math.sin(secs * pace[f] + phase[f] - t * 2.4)) * t;
          D.copy(N).multiplyScalar(Math.cos(bend)).addScaledVector(S, Math.sin(bend));
          // a hanging thread leaves as it is rooted and is straight down by its end, swinging a little
          if (hang > 0) { D.multiplyScalar(1 - hang * Math.min(1, t * 2.2)); D.y -= hang * Math.min(1, t * 2.2); D.x += 0.1 * hang * t * Math.sin(secs * 0.7 + phase[f]); D.normalize(); }
          if (i > 0) P.addScaledVector(D, step);
          E.crossVectors(D, W);
          const r = len * fat * Math.pow(1 - t, o.tip === undefined ? 0.7 : 0.45) + len * 0.005;
          for (let j = 0; j < SIDES; j++) {
            const a = (j / SIDES) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), o = ((f * RINGS + i) * SIDES + j) * 3;
            const nx = W.x * ca + E.x * sa, ny = W.y * ca + E.y * sa, nz = W.z * ca + E.z * sa;
            pos[o] = P.x + nx * r; pos[o + 1] = P.y + ny * r; pos[o + 2] = P.z + nz * r;
            nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
          }
        }
      }
      geo.getAttribute('position').needsUpdate = true;
      geo.getAttribute('normal').needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
  return self;
}

/**
 * Fungus: small caps on stalks, standing out from whatever they are rooted in, in clumps.
 * They fruit as far as they are grown: after a wet week they are out, in a dry one they are pins.
 */
export function growFungus(skin: Skin, spots: number[], colour: number, size: number, seed: number): Extra {
  const rand = rng(seed);
  // one cap, turned from a profile: a stalk, a skirt under the cap, and a dome over it
  const profile: [number, number, number][] = [
    [0.1, 0, 0.5], [0.075, 0.55, 0.62], [0.09, 0.7, 0.7], [0.5, 0.66, 0.32], [0.56, 0.74, 0.8], [0.46, 0.9, 0.95], [0.26, 1.02, 1.05], [0, 1.07, 1.1],
  ];
  const T = 10, pos: number[] = [], col: number[] = [], index: number[] = [];
  const cap = new THREE.Color(colour), pale = new THREE.Color(0xf3ead8);
  profile.forEach(([r, y, k], i) => {
    for (let j = 0; j < T; j++) {
      const a = (j / T) * Math.PI * 2;
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      // pale stalk, dark gills under the cap, the cap's own colour above
      const c = i < 3 ? pale.clone().multiplyScalar(k) : cap.clone().multiplyScalar(k);
      col.push(c.r, c.g, c.b);
      if (i + 1 < profile.length) {
        const p = i * T + j, q = i * T + ((j + 1) % T);
        index.push(p, p + T, q, q, p + T, q + T);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, sheen: 0.8, sheenColor: cap, emissive: cap.clone().multiplyScalar(0.16) });
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const big = spots.map(() => size * (0.45 + 0.75 * rand())), tilt = spots.map(() => new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.5));
  const up = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), m = new THREE.Matrix4();
  let g = 1;
  const self: Extra = {
    mesh, grow: 1,
    step(dt, secs) {
      g = toward(g, self.grow, dt);
      const sp = skin.pos, sn = skin.normals();
      spots.forEach((v, i) => {
        const o = v * 3;
        N.set(sn[o], sn[o + 1], sn[o + 2]).add(tilt[i]).normalize();
        q.setFromUnitVectors(up, N);
        // a pin first, then the stalk lengthens and the cap opens
        const out = Math.min(1, Math.max(0.12, (g - (i / spots.length) * 0.5) * 2.2));
        const h = big[i] * out, w = big[i] * (0.35 + 0.65 * out * out) * (1 + 0.03 * Math.sin(secs * 0.8 + i));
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
export function growVines(routes: THREE.Vector3[][], colour: number, tip: number, thick: number, seed: number): Extra {
  const rand = rng(seed), n = routes.length;
  const curves = routes.map((r) => new THREE.CatmullRomCurve3(r, false, 'centripetal'));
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
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.7, sheen: 0.5, sheenColor: end, emissive: base.clone().multiplyScalar(0.12) });
  const stems = new THREE.Mesh(geo, mat);
  stems.castShadow = stems.receiveShadow = true;
  stems.frustumCulled = false;

  // buds: one every so often along each vine, on alternate sides
  const buds: { f: number; at: number; side: number; big: number }[] = [];
  lines.forEach((l, f) => {
    for (let d = 0.16 + rand() * 0.1; d < l.length - 0.05; d += 0.2 + rand() * 0.18) buds.push({ f, at: d / l.length, side: buds.length % 2 ? 1 : -1, big: thick * (0.8 + rand() * 0.6) });
  });
  const budGeo = new THREE.IcosahedronGeometry(1, 2);
  const budMat = new THREE.MeshPhysicalMaterial({ color: tip, roughness: 0.2, clearcoat: 1, emissive: end.clone().multiplyScalar(0.3) });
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
  const self: Extra = {
    mesh: group, grow: 1,
    step(dt, secs) {
      g = toward(g, self.grow, dt);
      for (let f = 0; f < n; f++) {
        for (let i = 0; i < VRINGS; i++) {
          const t = i / (VRINGS - 1);
          at(f, t * g);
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
        const out = Math.min(1, Math.max(0, (g - b.at - 0.03) * 9));
        at(b.f, b.at);
        const r = b.big * out * (1 + 0.08 * Math.sin(secs * 1.4 + i)) + 1e-5;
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
