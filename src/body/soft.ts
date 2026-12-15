// Two more kinds of inner body.
//
// A mantle: one thin sheet, wrapped round inside the wall and left open along a seam, with a
// lip that flares out of the shell's open end. It is thin enough to see through. Its edges
// are thrown into folds, and a wave travels along them from one end to the other.
//
// A core: a soft knot held in the middle of a double wall, which draws itself in and lets
// go, over and over. It is what vines are rooted in.

import * as THREE from 'three';
import { former, type Recipe, type Wall } from './shell';
import type { Skin } from './tissue';
import { noise3, rng } from './rng';

export interface Soft {
  kind: 'mantle' | 'core';
  mesh: THREE.Mesh;
  /** how long folds are held, 0 to 1: damp air holds them, dry air lets them go */
  hold: number;
  /** how fast a wave travels along the seam, or how often the core draws in; 1 is unhurried */
  pace: number;
  /** the body as it is just now, and the way things rooted in it should stand */
  skin: Skin;
  /** points to root things at: along the open edges, over the sheet, or over the core */
  spots(where: 'edge' | 'sheet' | 'core', count: number, seed: number): number[];
  /** where a point is in the travelling wave, so hairs rooted there can follow it */
  phase(v: number): number;
  /** a direction out of the middle that roots may be set at (the core only) */
  step(dt: number, secs: number): void;
  dispose(): void;
}

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** the look of thin wet tissue: it lets some light through, and glows where it turns from the eye */
function membrane(o: THREE.MeshPhysicalMaterialParameters, glow: number, flecks = false) {
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.7, envMapIntensity: 1.2, ...o });
  mat.onBeforeCompile = (sh) => {
    if (flecks) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aSheet;\nvarying vec2 vSheet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSheet = aSheet;');
      // pale flecks, scattered: one to a square of an uneven grid, and not in every square
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vSheet;').replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n{ vec2 g = vSheet * vec2(64.0, 40.0); vec2 c = floor(g); vec2 f = fract(g) - 0.5;\n' +
          '  float h = fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453);\n' +
          '  vec2 off = vec2(fract(h * 7.3), fract(h * 13.7)) - 0.5;\n' +
          '  float fleck = smoothstep(0.1 + 0.2 * fract(h * 3.1), 0.03, length(f - off * 0.55)) * step(0.5, h);\n' +
          '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.92, 1.0), fleck * 0.8); }',
      );
    }
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n{ float turn = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        `  totalEmissiveRadiance += diffuseColor.rgb * pow(turn, 2.0) * ${glow.toFixed(2)}; }`,
    );
  };
  return mat;
}

const U = 190, V = 92;

/**
 * A mantle. `tints` are its colours from the middle of the sheet out to its rim: the body,
 * a second body colour, the band near the edge, and the rim itself.
 * `seam` is the direction the open seam faces.
 */
export function growMantle(R: Recipe, wall: Wall, tints: number[], seam: THREE.Vector3): Soft {
  const form = former(R.form, R.seed);
  const n = U * V;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), out = new Float32Array(n * 3), col = new Float32Array(n * 3), sheet = new Float32Array(n * 2);
  // it lies inside the second wall where there is one, and well inside the only wall where not
  const base = (wall.depth > 0 ? wall.depth : 1) * 0.84;
  // the shell's open end, if it has one: the lip comes out through it
  const rim = R.form.open > 0 ? 1 - R.form.open * 1.6 : 0.86;
  const top = Math.min(0.985, rim + 0.2), bottom = -0.93;
  const around = Math.PI * 0.78, back = Math.atan2(seam.z, seam.x) + Math.PI;
  const [body, body2, band, edge] = tints.map((t) => new THREE.Color(t));
  const c = new THREE.Color();
  const dirs = new Float32Array(n * 3), near = new Float32Array(n), lip = new Float32Array(n), along = new Float32Array(n);
  for (let i = 0; i < U; i++) {
    for (let j = 0; j < V; j++) {
      const v = i * V + j, u = i / (U - 1), w = (j / (V - 1)) * 2 - 1;
      const y = bottom + u * (top - bottom), r = Math.sqrt(1 - y * y), az = back + w * around;
      dirs[v * 3] = Math.cos(az) * r; dirs[v * 3 + 1] = y; dirs[v * 3 + 2] = Math.sin(az) * r;
      near[v] = sm(0.5, 1, Math.abs(w));
      lip[v] = sm(rim - 0.04, top, y);
      along[v] = u;
      sheet[v * 2] = u; sheet[v * 2 + 1] = j / (V - 1);
      // its colour: two body colours in slow patches, a band toward every open edge, and a rim
      const e = Math.max(sm(0.72, 1, Math.abs(w)), sm(0.5, 1, lip[v]), sm(0.06, 0, u) * 0.6);
      const patch = 0.5 + 0.5 * noise3(dirs[v * 3] * 2.2 + 3, y * 2.2 + 3, dirs[v * 3 + 2] * 2.2 + 3, R.seed + 31);
      c.copy(body).lerp(body2, patch * 0.7).lerp(band, sm(0.15, 0.8, e)).lerp(edge, sm(0.86, 1, e));
      col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b;
    }
  }
  const index: number[] = [];
  for (let i = 0; i + 1 < U; i++) for (let j = 0; j + 1 < V; j++) {
    const a = i * V + j, b = a + 1, d = a + V, e = d + 1;
    index.push(a, d, b, b, d, e);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSheet', new THREE.BufferAttribute(sheet, 2));
  geo.setIndex(index);
  const mat = membrane({ side: THREE.DoubleSide, transparent: true, opacity: 0.74, depthWrite: false, sheenColor: band, emissive: body.clone().multiplyScalar(0.2), iridescence: 0.5, iridescenceIOR: 1.3 }, 0.7, true);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;

  const FOLDS = 15, d = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
  let run = 0, held = 0.5;
  const self: Soft = {
    kind: 'mantle', mesh, hold: 0.5, pace: 1,
    skin: { pos, normals: () => out },
    spots(where, count, seed) {
      const pick = rng(seed), got: number[] = [];
      if (where === 'edge') {
        // along both sides of the seam and round the lip, evenly, each a little off its place
        const line: number[] = [];
        for (let i = 4; i < U - 2; i++) line.push(i * V, i * V + V - 1);
        for (let j = 1; j < V - 1; j++) line.push((U - 1) * V + j);
        const stride = line.length / Math.max(1, count);
        for (let k = 0; k < count; k++) got.push(line[Math.min(line.length - 1, Math.floor((k + pick() * 0.8) * stride))]);
        return [...new Set(got)];
      }
      for (let tries = 0; got.length < count && tries < count * 30; tries++) {
        const v = Math.floor(pick() * n);
        if (near[v] < 0.5 && lip[v] < 0.3) got.push(v);
      }
      return got;
    },
    phase: (v) => along[v] * FOLDS * 0.9,
    step(dt, secs) {
      held += (self.hold - held) * (1 - Math.exp(-dt / 3));
      run += dt * self.pace;
      // held folds stand deep and still; let go, they are shallow and keep slipping
      const deep = 0.035 + 0.085 * held, slip = run * (0.5 + 1.1 * (1 - held));
      // one wave, travelling the length of the seam and starting again
      const crest = (run * 0.13) % 1.3 - 0.15;
      for (let v = 0; v < n; v++) {
        const u = along[v], e = near[v], l = lip[v];
        d.set(dirs[v * 3], dirs[v * 3 + 1], dirs[v * 3 + 2]);
        const fold = Math.sin(u * FOLDS * Math.PI * 2 * 0.45 - slip + e * 2.2);
        const wave = Math.exp(-Math.pow((u - crest) / 0.07, 2));
        const frill = Math.sin(Math.atan2(d.z, d.x) * 11 + run * 0.8 + u * 9);
        let s = base * (1 - 0.13 * e) + e * deep * fold * (1 - l) + e * 0.07 * wave * (1 - l)
          + l * (0.2 + 0.07 * frill + 0.04 * wave)
          + 0.012 * Math.sin(secs * 0.6 + u * 5);
        // nowhere is it let out as far as the wall, but at the lip, which stands out of the open end
        s = Math.min(s, base + 0.05 + l * 0.6);
        form.place(d, s, 0, p);
        pos[v * 3] = p.x; pos[v * 3 + 1] = p.y; pos[v * 3 + 2] = p.z;
      }
      geo.computeVertexNormals();
      // the way things rooted here stand: out from the sheet, and at an edge, on along the sheet and out
      for (let v = 0; v < n; v++) {
        const i = Math.floor(v / V), j = v % V, o = v * 3;
        p.set(pos[o], pos[o + 1], pos[o + 2]);
        d.set(nor[o], nor[o + 1], nor[o + 2]);
        if (d.dot(p) < 0) d.negate();
        if (j === 0 || j === V - 1 || i === U - 1) {
          const inward = i === U - 1 && j !== 0 && j !== V - 1 ? v - 3 * V : j === 0 ? v + 3 : v - 3;
          q.set(pos[inward * 3], pos[inward * 3 + 1], pos[inward * 3 + 2]).sub(p).negate().normalize();
          d.multiplyScalar(0.55).add(q).normalize();
        }
        out[o] = d.x; out[o + 1] = d.y; out[o + 2] = d.z;
      }
      geo.getAttribute('position').needsUpdate = true;
      geo.getAttribute('normal').needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
  self.step(0, 0);
  return self;
}

/**
 * A core: `tints` are its deep colour and the pale colour of the veins that show when it
 * is drawn tight.
 */
export function growCore(R: Recipe, wall: Wall, tints: number[]): Soft {
  const form = former(R.form, R.seed);
  const ball = new THREE.IcosahedronGeometry(1, 5);
  // (an icosphere comes with its points apart at every face; they are joined so it can be shaded smooth)
  const flat = ball.getAttribute('position').array as Float32Array;
  const seen = new Map<string, number>(), dirs: number[] = [], index: number[] = [];
  for (let i = 0; i < flat.length; i += 3) {
    const key = `${flat[i].toFixed(4)},${flat[i + 1].toFixed(4)},${flat[i + 2].toFixed(4)}`;
    let at = seen.get(key);
    if (at === undefined) { at = dirs.length / 3; seen.set(key, at); dirs.push(flat[i], flat[i + 1], flat[i + 2]); }
    index.push(at);
  }
  ball.dispose();
  const n = dirs.length / 3;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const size = (wall.depth > 0 ? wall.depth : 0.8) * 0.56;
  const lump = new Float32Array(n), vein = new Float32Array(n);
  const [deep, pale] = tints.map((t) => new THREE.Color(t));
  for (let v = 0; v < n; v++) {
    const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
    lump[v] = 0.2 * noise3(x * 1.7 + 5, y * 1.7 + 5, z * 1.7 + 5, R.seed + 41) + 0.07 * noise3(x * 4.5 + 9, y * 4.5 + 9, z * 4.5 + 9, R.seed + 43);
    vein[v] = 1 - sm(0.02, 0.16, Math.abs(noise3(x * 4 + 2, y * 4 + 2, z * 4 + 2, R.seed + 47)));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index);
  const mat = membrane({ roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, sheenColor: pale, emissive: deep.clone().multiplyScalar(0.25), iridescence: 0.6, iridescenceIOR: 1.35 }, 0.6);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const d = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  let beat = 0;
  const self: Soft = {
    kind: 'core', mesh, hold: 0.5, pace: 1,
    skin: { pos, normals: () => nor },
    spots(_, count, seed) {
      const pick = rng(seed), got: number[] = [];
      for (let tries = 0; got.length < count && tries < count * 60; tries++) {
        const v = Math.floor(pick() * n);
        const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
        if (got.every((g) => x * dirs[g * 3] + y * dirs[g * 3 + 1] + z * dirs[g * 3 + 2] < 0.94)) got.push(v);
      }
      return got;
    },
    phase: () => 0,
    step(dt, secs) {
      // drawn in quickly and let go slowly, about every seven seconds
      beat = (beat + dt * self.pace / 7) % 1;
      const pull = beat < 0.12 ? sm(0, 0.12, beat) : 1 - sm(0.12, 0.7, beat);
      for (let v = 0; v < n; v++) {
        const o = v * 3;
        d.set(dirs[o], dirs[o + 1], dirs[o + 2]);
        // it draws in most where it is thickest, so it wrings rather than shrinks
        const s = size * (1 + lump[v]) * (1 - pull * (0.1 + 0.25 * Math.max(0, lump[v]))) * (1 + 0.015 * Math.sin(secs * 0.9 + d.y * 4));
        form.put(d, s, p);
        pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z;
        // the veins come up pale as it tightens
        c.copy(deep).multiplyScalar(0.75 + 0.6 * Math.max(0, lump[v] * 3)).lerp(pale, vein[v] * (0.35 + 0.6 * pull));
        col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
      }
      geo.computeVertexNormals();
      geo.getAttribute('position').needsUpdate = true;
      geo.getAttribute('normal').needsUpdate = true;
      geo.getAttribute('color').needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
  self.step(0, 0);
  return self;
}
