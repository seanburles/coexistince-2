// Two more kinds of inner body.
//
// A mantle: one thin sheet, wrapped round inside the wall and left open along a seam, with a
// lip that flares out of the shell's open end. It is thin enough to see through. Its edges
// are thrown into folds, and a wave travels along them from one end to the other.
//
// A core: a soft knot held in the middle of a double wall, which draws itself in and lets
// go, over and over. It is what vines are rooted in.
//
// A ferrofluid: a black liquid with iron in it. Left alone it is a ball, glossy as oil. Where
// something pulls at it, it stands up in spines, evenly spaced, each the same distance from
// its neighbours, as iron filings do along a magnet; the spines lean to what pulls, and travel
// slowly over it. It answers the visitor's pointer.
//
// Each has the body's heart (see pulse.ts). A mantle takes the beat at its closed end and passes it up to its lip, its
// edges lifting as it goes by. A core is drawn in by it, from one side across to the other, as a gut is. A ferrofluid's
// spines rise a little as it passes under them.

import * as THREE from 'three';
import { former, type Recipe, type Wall } from './shell';
import type { Skin } from './tissue';
import { noise3, rng } from './rng';
import { lit, patch, TOUCH } from './light';
import { ball } from './embryo';
import { atRest, skinned, type Dress } from './skin';
import { normalsInto } from './normals';
import type { Pulse } from './pulse';

export interface Soft {
  kind: 'mantle' | 'core' | 'ferro';
  mesh: THREE.Mesh;
  /** how long folds are held, 0 to 1: damp air holds them, dry air lets them go */
  hold: number;
  /** how fast a wave travels along the seam, or how often the core draws in; 1 is unhurried */
  pace: number;
  /** how large it is within its form, 0 to 1: drawn in along the form itself. 1 unless it is growing, or drawing in to push */
  size: number;
  /**
   * How far it is roused by whatever it is answering, -1 to 1; 0 unless set. Above 0 a ferrofluid stands taller and
   * sharper, a mantle's folds deepen and its lip flares out; below 0 a ferrofluid sinks back to a smooth ball, a
   * mantle draws its lip in, and a core wrings itself tight.
   */
  rouse: number;
  /**
   * A sound it is being played, as bands of pitch from low to high, each 0 to 1 (see sound/bands.ts); null for none.
   * A ferrofluid stands its spines by it, as the bars of a sound desk stand: the low notes at its foot, the high at
   * its crown, each spine up at once and falling back in a fifth of a second, and lit in a colour of its own.
   */
  bands: Float32Array | null;
  /** the body as it is just now, and the way things rooted in it should stand */
  skin: Skin;
  /** points to root things at: along the open edges, over the sheet, or over the core */
  spots(where: 'edge' | 'sheet' | 'core', count: number, seed: number): number[];
  /** where a point is in the travelling wave, so hairs rooted there can follow it */
  phase(v: number): number;
  /** a direction out of the middle that roots may be set at (the core only) */
  step(dt: number, secs: number): void;
  /** push with it, once, as hard as `amount` (0..1): a mantle claps shut along its seam and its lip flares, a core wrings itself */
  stroke(amount: number): void;
  dispose(): void;
}

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** the look of thin wet tissue: it lets some light through, and glows where it turns from the eye */
function membrane(o: THREE.MeshPhysicalMaterialParameters, glow: number, flecks = false, dress?: Dress) {
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.7, envMapIntensity: 1.2, ...o });
  patch(mat, `membrane ${glow} ${flecks}`, (sh) => {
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
  });
  if (dress) skinned(mat, dress.skin, dress);
  mat.userData.pearl = mat.iridescence * 0.6;
  return lit(mat, 'flesh', dress?.glow);
}

const U = 190, V = 92;

/**
 * A mantle. `tints` are its colours from the middle of the sheet out to its rim: the body,
 * a second body colour, the band near the edge, and the rim itself.
 * `seam` is the direction the open seam faces.
 */
export function growMantle(R: Recipe, wall: Wall, tints: number[], seam: THREE.Vector3, dress?: Dress, heart?: Pulse): Soft {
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
  const dirs = new Float32Array(n * 3), near = new Float32Array(n), lip = new Float32Array(n), along = new Float32Array(n), late = new Float32Array(n);
  // (how far the form stands from its middle each point's way, and which way round it that is: neither ever changes, and the first is slow to find)
  const unit = new Float64Array(n), round = new Float64Array(n);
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
  const mat = membrane({ side: THREE.DoubleSide, transparent: true, opacity: 0.74, depthWrite: false, sheenColor: band, emissive: body.clone().multiplyScalar(0.2), iridescence: 0.5, iridescenceIOR: 1.3 }, 0.7, true, dress);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;

  const FOLDS = 15, d = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let v = 0; v < n; v++) { d.set(dirs[v * 3], dirs[v * 3 + 1], dirs[v * 3 + 2]); unit[v] = form.radius(d); round[v] = Math.atan2(d.z, d.x); }
  // (how far its folds have slipped along it: kept as a sum, so that when the air changes they go on from where they are)
  let run = 0, slip = 0, held = 0.5, clap = 0, clapTo = 0, roused = 0;
  // its heart is at its closed end: the beat goes up it to the lip, each point as late as it lies along the way
  if (heart) {
    const lies = new Float32Array(n * 3);
    for (let v = 0; v < n; v++) { form.place(d.set(dirs[v * 3], dirs[v * 3 + 1], dirs[v * 3 + 2]), base, 0, p); lies[v * 3] = p.x; lies[v * 3 + 1] = p.y; lies[v * 3 + 2] = p.z; }
    heart.seat(lies);
    form.place(d.set(0, -1, 0), base, 0, p);
    heart.aim(p.x, p.y, p.z);
    for (let v = 0; v < n; v++) late[v] = heart.late(lies[v * 3], lies[v * 3 + 1], lies[v * 3 + 2]);
  }
  const self: Soft = {
    kind: 'mantle', mesh, hold: 0.5, pace: 1, size: 1, rouse: 0, bands: null,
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
    stroke(amount) { clapTo = Math.max(clapTo, amount); },
    step(dt, secs) {
      // (a stroke comes on over a breath and is let go slowly: nothing in a body starts in a single frame)
      clap += (clapTo - clap) * (1 - Math.exp(-dt / 0.16)); clapTo *= Math.exp(-dt / 0.5);
      held += (self.hold - held) * (1 - Math.exp(-dt / 3));
      roused += (Math.min(1, Math.max(-1, self.rouse)) - roused) * (1 - Math.exp(-dt / 0.5));
      run += dt * self.pace;
      // held folds stand deep and still; let go, they are shallow and keep slipping. Roused, they deepen
      const deep = 0.035 + 0.085 * held + 0.045 * Math.max(0, roused);
      slip += dt * self.pace * (0.5 + 1.1 * (1 - held));
      // (with no heart given it, one wave travels the length of the seam and starts again)
      const crest = (run * 0.13) % 1.3 - 0.15;
      for (let v = 0; v < n; v++) {
        const u = along[v], e = near[v], l = lip[v];
        d.set(dirs[v * 3], dirs[v * 3 + 1], dirs[v * 3 + 2]);
        const fold = Math.sin(u * FOLDS * Math.PI * 2 * 0.45 - slip + e * 2.2);
        const wave = heart ? heart.beat(late[v]) : Math.exp(-Math.pow((u - crest) / 0.07, 2));
        const frill = Math.sin(round[v] * 11 + run * 0.8 + u * 9);
        let s = base * (1 - 0.13 * e) + e * deep * fold * (1 - l) + e * 0.07 * wave * (1 - l)
          + l * (0.2 + 0.07 * frill + 0.05 * wave + 0.1 * clap + (roused > 0 ? 0.14 : 0.17) * roused) - 0.06 * clap * (1 - l) + 0.014 * wave * (1 - e) * (1 - l)
          + 0.03 * roused * (1 - l) * (roused > 0 ? e : 1)
          + 0.012 * Math.sin(secs * 0.6 + u * 5);
        // nowhere is it let out as far as the wall, but at the lip, which stands out of the open end
        s = Math.min(s, base + 0.05 + l * 0.6);
        form.put(d, unit[v] * (s * self.size), p);
        pos[v * 3] = p.x; pos[v * 3 + 1] = p.y; pos[v * 3 + 2] = p.z;
      }
      normalsInto(pos, index, nor);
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
  atRest(geo);
  return self;
}

/**
 * A ferrofluid. `tints` are the colour its sheen takes and the colour at the tips of its
 * spines. `hold` is how hard it is pulled at (how tall its spines stand); `pace` is how fast
 * they travel.
 */
export function growFerro(R: Recipe, wall: Wall, tints: number[], heart?: Pulse): Soft {
  const form = former(R.form, R.seed);
  const round = ball(5), dirs = round.points, index = round.faces, n = dirs.length / 3;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const size = (wall.depth > 0 ? wall.depth : 1) * 0.54;
  const d = new THREE.Vector3(), p = new THREE.Vector3();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  const [sheen, tip] = tints.map((t) => new THREE.Color(t));
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.16, metalness: 0.78, clearcoat: 0.7, clearcoatRoughness: 0.08, envMapIntensity: 1.8,
    sheen: 0.5, sheenColor: sheen, iridescence: 0.7, iridescenceIOR: 1.6, iridescenceThicknessMinimum: 240, iridescenceThicknessMaximum: 620,
  });
  // (oil on water: other colours ride on the black as it turns)
  mat.userData.pearl = 0.4;
  // (black in a dark room is seen by its edges: it holds a little of its sheen's colour where it turns from the eye.
  // And while it is played a sound, each spine gives a little light in the colour it has taken)
  const lit0 = { value: 0 };
  patch(mat, 'ferro', (sh) => {
    sh.uniforms.uFeRim = { value: sheen.clone().lerp(tip, 0.6) };
    sh.uniforms.uFePlay = lit0;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uFeRim;\nuniform float uFePlay;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float feT = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); totalEmissiveRadiance += uFeRim * (0.03 + 0.5 * pow(feT, 2.2)) + diffuseColor.rgb * uFePlay * (0.3 + 0.5 * pow(feT, 1.5)); }');
  });
  lit(mat, 'flesh', tints[1]);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const pull = new THREE.Vector3(0, 1, 0), to = new THREE.Vector3(), inv = new THREE.Matrix4();
  const black = new THREE.Color(0x050507), c = new THREE.Color();
  let run = 0, field = 0.5, jolt = 0, joltTo = 0, drawn = 0, roused = 0, playing = 0;
  // Where its spines stand: evenly over the ball, each as far from its neighbours as the next. Every
  // point of the surface belongs to the spine nearest it, and knows how far up that spine's side it is.
  const SPINES = 66, spine = new Float32Array(SPINES * 3), whose = new Uint8Array(n), up = new Float32Array(n), stand = new Float32Array(SPINES);
  for (let k = 0; k < SPINES; k++) {
    const y = 1 - (2 * (k + 0.5)) / SPINES, r = Math.sqrt(1 - y * y), a = k * 2.399963 + (R.seed % 7);
    spine[k * 3] = Math.cos(a) * r; spine[k * 3 + 1] = y; spine[k * 3 + 2] = Math.sin(a) * r;
  }
  const reach = Math.sqrt((4 * Math.PI) / SPINES) * 0.6;
  // A sound it is played (see `Soft.bands`): which band each spine stands by, by how high on the ball it is; how far
  // each is up for it just now; and the colour each takes, from red at the lowest notes round to blue at the highest,
  // with something of its own tip's colour in every one.
  const bandOf = new Uint8Array(SPINES), heard = new Float32Array(SPINES), hot: THREE.Color[] = [];
  // (how far out the form lets each point of the ball stand: a point is put in and out along its own way, through the form)
  const unit = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
    let best = -2, who = 0;
    for (let k = 0; k < SPINES; k++) { const c = x * spine[k * 3] + y * spine[k * 3 + 1] + z * spine[k * 3 + 2]; if (c > best) { best = c; who = k; } }
    whose[v] = who;
    up[v] = Math.max(0, 1 - Math.acos(Math.min(1, best)) / reach);
    // (where the form narrows, so does what is inside it)
    unit[v] = Math.min(1, form.radius(d.set(x, y, z)) / 0.8);
  }
  for (let k = 0; k < SPINES; k++) {
    const high = (spine[k * 3 + 1] + 1) / 2;
    bandOf[k] = Math.min(11, Math.floor(high * 12));
    hot.push(new THREE.Color().setHSL(0.98 + 0.64 * high, 0.9, 0.56).lerp(tip, 0.3));
  }
  // (how late the beat is under each spine)
  const lateK = new Float32Array(SPINES);
  if (heart) {
    const lies = new Float32Array(SPINES * 3);
    for (let k = 0; k < SPINES; k++) { form.put(d.set(spine[k * 3], spine[k * 3 + 1], spine[k * 3 + 2]), size, p); lies[k * 3] = p.x; lies[k * 3 + 1] = p.y; lies[k * 3 + 2] = p.z; }
    heart.seat(lies);
    for (let k = 0; k < SPINES; k++) lateK[k] = heart.late(lies[k * 3], lies[k * 3 + 1], lies[k * 3 + 2]);
  }
  const self: Soft = {
    kind: 'ferro', mesh, hold: 0.5, pace: 1, size: 1, rouse: 0, bands: null,
    skin: { pos, normals: () => nor },
    spots(_, count, seed) {
      const pick = rng(seed), got: number[] = [];
      for (let tries = 0; got.length < count && tries < count * 60; tries++) {
        const v = Math.floor(pick() * n);
        if (got.every((g) => dirs[v * 3] * dirs[g * 3] + dirs[v * 3 + 1] * dirs[g * 3 + 1] + dirs[v * 3 + 2] * dirs[g * 3 + 2] < 0.94)) got.push(v);
      }
      return got;
    },
    phase: () => 0,
    stroke(amount) { joltTo = Math.max(joltTo, amount); },
    step(dt, secs) {
      jolt += (joltTo - jolt) * (1 - Math.exp(-dt / 0.16)); joltTo *= Math.exp(-dt / 0.4);
      field += (self.hold - field) * (1 - Math.exp(-dt / 2));
      roused += (Math.min(1, Math.max(-1, self.rouse)) - roused) * (1 - Math.exp(-dt / 0.4));
      // (how far it is being played at all: it gives itself over to a sound as the sound comes, and takes itself back after)
      const B = self.bands;
      let most = 0;
      if (B) for (let i = 0; i < B.length; i++) most = Math.max(most, B[i]);
      playing += (Math.min(1, most * 1.6) - playing) * (1 - Math.exp(-dt / (most * 1.6 > playing ? 0.25 : 1.2)));
      if (playing < 0.002) playing = 0;
      lit0.value = playing;
      run += dt * self.pace;
      // what pulls at it: the visitor's pointer where that is near, and otherwise a slow pull of its own that goes round it
      const felt = TOUCH.power > 0.02;
      drawn += ((felt ? TOUCH.power : 0) - drawn) * (1 - Math.exp(-dt / 0.35));
      if (felt) pull.lerp(to.copy(TOUCH.at).applyMatrix4(inv.copy(mesh.matrixWorld).invert()).normalize(), 1 - Math.exp(-dt / 0.25)).normalize();
      else pull.lerp(to.set(Math.sin(run * 0.11), 0.55 * Math.sin(run * 0.07 + 1), Math.cos(run * 0.11)).normalize(), 1 - Math.exp(-dt / 1.5)).normalize();
      // (roused it stands taller and sharper; put down, it sinks back to a ball)
      const tall = Math.max(0.02, (0.2 + 0.5 * field) * (1 + 0.9 * roused) + 0.35 * drawn + 0.3 * jolt), sharp = 1.25 + 1.3 * (1 - Math.min(1, tall));
      // each spine stands by how nearly it points at what pulls: tall toward it, nearly flat on the far side, and never quite still
      for (let k = 0; k < SPINES; k++) {
        const toward = Math.min(1, Math.max(0, 0.5 + 0.5 * (spine[k * 3] * pull.x + spine[k * 3 + 1] * pull.y + spine[k * 3 + 2] * pull.z)));
        stand[k] = tall * (0.12 + 0.88 * Math.pow(toward, 1.5 + 1.5 * drawn)) * (heart ? 0.84 + 0.22 * heart.beat(lateK[k]) : 0.86 + 0.14 * Math.sin(secs * 1.7 + k * 2.1));
        // played a sound, each spine stands by its own band of it: up at once, and back in a fifth of a second
        const loud = B && playing > 0 ? B[bandOf[k]] : 0;
        heard[k] += (loud - heard[k]) * (1 - Math.exp(-dt / (loud > heard[k] ? 0.035 : 0.22)));
        if (heard[k] < 0.002) heard[k] = 0;
        stand[k] = stand[k] * (1 - 0.6 * playing) + 1.25 * heard[k];
      }
      for (let v = 0; v < n; v++) {
        const o = v * 3, st = stand[whose[v]], rise = Math.pow(up[v], sharp) * st;
        // (what goes into the spines comes out of the ball between them)
        const s = size * (0.84 - 0.1 * st + 0.78 * rise);
        form.put(d.set(dirs[o], dirs[o + 1], dirs[o + 2]), unit[v] * s * self.size, p);
        pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z;
        c.copy(black).lerp(tip, 0.3 * rise * rise);
        // (and takes its band's colour: a little all over the ground it stands on, and wholly at its tip)
        const h = heard[whose[v]];
        if (h > 0) c.lerp(hot[whose[v]], Math.min(1, h * (0.22 + 1.1 * rise)));
        col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
      }
      normalsInto(pos, index, nor);
      geo.getAttribute('position').needsUpdate = true;
      geo.getAttribute('normal').needsUpdate = true;
      geo.getAttribute('color').needsUpdate = true;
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
export function growCore(R: Recipe, wall: Wall, tints: number[], dress?: Dress, heart?: Pulse): Soft {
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
  const lump = new Float32Array(n), vein = new Float32Array(n), fit = new Float32Array(n), late = new Float32Array(n);
  const [deep, pale] = tints.map((t) => new THREE.Color(t));
  for (let v = 0; v < n; v++) {
    const x = dirs[v * 3], y = dirs[v * 3 + 1], z = dirs[v * 3 + 2];
    lump[v] = 0.2 * noise3(x * 1.7 + 5, y * 1.7 + 5, z * 1.7 + 5, R.seed + 41) + 0.07 * noise3(x * 4.5 + 9, y * 4.5 + 9, z * 4.5 + 9, R.seed + 43);
    vein[v] = 1 - sm(0.02, 0.16, Math.abs(noise3(x * 4 + 2, y * 4 + 2, z * 4 + 2, R.seed + 47)));
    // (where the form narrows, so does the core inside it)
    fit[v] = Math.min(1, form.radius(new THREE.Vector3(x, y, z)) / 0.8);
  }
  // (where it lies, and how late the beat is at each point of it)
  if (heart) {
    const lies = new Float32Array(n * 3), at = new THREE.Vector3();
    for (let v = 0; v < n; v++) { form.put(at.set(dirs[v * 3], dirs[v * 3 + 1], dirs[v * 3 + 2]), size * fit[v] * (1 + lump[v]), at); lies[v * 3] = at.x; lies[v * 3 + 1] = at.y; lies[v * 3 + 2] = at.z; }
    heart.seat(lies);
    for (let v = 0; v < n; v++) late[v] = heart.late(lies[v * 3], lies[v * 3 + 1], lies[v * 3 + 2]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index);
  const mat = membrane({ roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, sheenColor: pale, emissive: deep.clone().multiplyScalar(0.25), iridescence: 0.6, iridescenceIOR: 1.35 }, 0.6, false, dress);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const d = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  let beat = 0, wrung = 0, wrungTo = 0, roused = 0;
  const self: Soft = {
    kind: 'core', mesh, hold: 0.5, pace: 1, size: 1, rouse: 0, bands: null,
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
    stroke(amount) { wrungTo = Math.max(wrungTo, amount); },
    step(dt, secs) {
      wrung += (wrungTo - wrung) * (1 - Math.exp(-dt / 0.16)); wrungTo *= Math.exp(-dt / 0.45);
      roused += (Math.min(1, Math.max(-1, self.rouse)) - roused) * (1 - Math.exp(-dt / 0.5));
      // (with no heart given it, it is drawn in quickly and let go slowly, about every seven seconds, all of it at once)
      beat = (beat + dt * self.pace / 7) % 1;
      const whole = heart ? 0 : beat < 0.12 ? sm(0, 0.12, beat) : 1 - sm(0.12, 0.7, beat);
      for (let v = 0; v < n; v++) {
        const o = v * 3;
        // the beat draws it in where it is passing, and goes on across it
        const pull = Math.min(1, (heart ? heart.beat(late[v]) : whole) * (1 - 0.5 * Math.max(0, roused)) + 0.7 * wrung + 0.6 * Math.max(0, -roused));
        d.set(dirs[o], dirs[o + 1], dirs[o + 2]);
        // it draws in most where it is thickest, so it wrings rather than shrinks
        const s = size * fit[v] * (1 + lump[v]) * (1 - pull * (0.1 + 0.25 * Math.max(0, lump[v]))) * (1 + 0.015 * Math.sin(secs * 0.9 + d.y * 4));
        form.put(d, s * self.size, p);
        pos[o] = p.x; pos[o + 1] = p.y; pos[o + 2] = p.z;
        // the veins come up pale as it tightens
        c.copy(deep).multiplyScalar(0.75 + 0.6 * Math.max(0, lump[v] * 3)).lerp(pale, vein[v] * (0.35 + 0.6 * pull));
        col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
      }
      normalsInto(pos, index, nor);
      geo.getAttribute('position').needsUpdate = true;
      geo.getAttribute('normal').needsUpdate = true;
      geo.getAttribute('color').needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
  self.step(0, 0);
  atRest(geo);
  return self;
}
