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
//
// Nothing about an arm changes in a moment. The skin it is rooted in may: a chamber is loaded under it, or the body
// starts at a touch, and the way that skin faces turns in one frame. An arm that took that as it came was thrown about
// by it, and looked jerked on a string. So an arm takes the place and the facing of its root as they have lately been,
// not as they are this instant: it swings to a new one over about half a second, slowly at first, as a thing with
// weight does; and whatever pulls on it (the water, the pointer, a place it is pointed at) turns it only by the part of
// the pull that lies across it, so that no two pulls can all but cancel and leave it pointing anywhere.
//
// And an arm grows out of the body: it does not pass through the bone as if the bone were not there. Rooted under its
// skeleton, it leaves by an open cell, as a stalk of its own flesh, broad where it is seated in the skin and swelling a
// little again where it goes through the wall. The cell does not move, since the bone is rigid: so the stalk is held at
// it, and the root may rock under it, and only past the wall is the arm free to bend and sway.
//
// Past the wall it hangs in the water as a thing with weight (see `ROPE`): what it is working toward is a shape, and
// it comes to it slowly, its end last, never fast. And it still knows the bone is there. Each ring of it is kept its
// own width clear of the skeleton, and the rest of the arm goes on from where that ring was put: so an arm that swings
// against a bar slides round it, or lies along it, and never passes through it. (The push is softer the nearer the
// ring is to its stalk, so the arm does not kink at the cell it leaves by.)
//
// And none of them should look like the leg of an insect: nothing jointed, nothing hard. A tendril draws down to a
// hair and is all but clear toward its end; a tentacle is slender for most of its length, its skin wet and flecked.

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
   * For arms rooted under a skeleton: how far each has to go, straight out from its root, before it is past the first
   * bone on its way (0 where nothing is in its way). That much of it is a stalk, held at the open cell it leaves by,
   * and is always there; its length is counted from the end of it.
   */
  past?: number[];
  /**
   * What it may not pass through: the skeleton. Given a point of the arm in the body's own space and how far it must
   * stay from the bone, it moves the point out to that distance where it is nearer (and leaves it where it is not).
   */
  keep?: (p: THREE.Vector3, clear: number) => void;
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

/** the rings of its stalk, the last of them the first ring of the arm itself */
const STALK = 6;
/** seconds: how long an arm's root takes to follow its skin's facing and place, to be swept, to be pointed, and to feel the water going past */
const SLOW = { facing: 0.5, place: 0.22, swept: 0.45, aimed: 0.35, going: 0.4, water: 0.7 } as const;
/**
 * And the fastest each of those may turn, in radians a second, however far it has to go. The end of a long arm goes
 * as fast as its root turns times its length: so a root that may turn a right angle in a tenth of a second throws
 * the end of a tendril across the room, however gently the turn is begun.
 */
const TURN = { facing: 0.4, swept: 1.0, aimed: 0.9 } as const;
/** how far an arm is ever bent back by the water going past it, and the most that may change in a second */
const TRAIL = { most: 1.1, change: 0.9 } as const;
/**
 * An arm hangs in the water as a thing with weight. Its shape (how it curls, the waves that pass down it, how the water
 * and the pointer bend it) is only what it is working toward: each ring comes to its place in that shape over `near`
 * seconds by its root and `far` toward its end, keeps going a little as it gets there, for `keeps` seconds, and is
 * never moved faster than `most` of its own length in a second. Then its rings are held together, each its own
 * distance from the one before, from the root out, and none is let into the bone. So the end of it lags, and drifts,
 * and an arm that meets a bar lies along it.
 */
const ROPE: Record<ArmKind, { near: number; far: number; keeps: number; most: number }> = {
  tendril: { near: 0.35, far: 1.6, keeps: 0.35, most: 0.18 },
  tentacle: { near: 0.3, far: 1.0, keeps: 0.3, most: 0.28 },
  club: { near: 0.2, far: 0.6, keeps: 0.2, most: 0.5 },
};

/** Turn the way held at `a[k]` toward (x, y, z), both of length 1: by `ease` of what is left to turn, and by no more than `most` radians. */
function turnTo(a: Float32Array, k: number, x: number, y: number, z: number, ease: number, most: number) {
  const ax = a[k], ay = a[k + 1], az = a[k + 2];
  if (ease >= 1 || ax * ax + ay * ay + az * az < 1e-8) { a[k] = x; a[k + 1] = y; a[k + 2] = z; return; }
  const dot = Math.min(1, Math.max(-1, ax * x + ay * y + az * z)), angle = Math.acos(dot);
  if (angle < 1e-5) return;
  // (toward what is straight behind it there is no shortest way round: it goes by whichever side it is nudged to)
  if (dot < -0.98) { const px = Math.abs(ax) < 0.9 ? 1 : 0, py = px ? 0 : 1; x += 0.3 * (py * az); y += 0.3 * (-px * az); z += 0.3 * (px * ay - py * ax); }
  const by = Math.min(1, Math.min(angle * ease, most) / angle);
  const nx = ax + (x - ax) * by, ny = ay + (y - ay) * by, nz = az + (z - az) * by, l = Math.hypot(nx, ny, nz);
  if (l < 1e-6) return;
  a[k] = nx / l; a[k + 1] = ny / l; a[k + 2] = nz / l;
}

/** A fixed scatter in [0, 1), the same every time it is made. */
function flecks(n: number) { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); }

/** How wide it is at ring `i`, as a part of its width at the root, and how much light it gives there. */
function wide(kind: ArmKind, i: number, rings: number): [number, number] {
  const t = i / (rings - 1), last = i === rings - 1;
  if (kind === 'tendril') {
    // A point of light at every eighth ring, the last of them just short of its end. They are lights in it and not
    // swellings of it: swollen, they read as the joints of a leg. It draws down to a hair, as a jelly's does
    const from = Math.abs(((i + 7) % 8) - 4), knot = i >= 10 ? Math.exp(-((from / 1.25) ** 2)) : 0;
    return [(0.08 + 0.92 * Math.pow(1 - t, 1.5)) * (1 + 0.12 * knot) * (last ? 0.3 : 1), 0.1 + 0.3 * t + knot];
  }
  // (a tentacle draws down slowly, so that most of it is slender, and its end is a thread)
  if (kind === 'tentacle') return [(0.025 + 0.975 * Math.pow(1 - t, 1.25)) * (last ? 0.3 : 1), 0];
  // a club keeps its width, swells just short of its end, and closes
  const knob = Math.exp(-(((t - 0.86) / 0.085) ** 2));
  return [(0.5 + 0.5 * (1 - t) + 0.85 * knob) * (last ? 0.12 : 1), knob];
}

export function growArms(skin: Skin, spots: number[], seed: number, o: Arms): Extra & { sway: number; far(from: THREE.Vector3): number } {
  const rand = rng(seed), n = spots.length, kind = o.kind, { rings, sides, gives, light } = MADE[kind];
  // (every arm is drawn as its stalk and then itself: the stalk's last ring is the arm's first)
  const all = STALK - 1 + rings, count = n * all * sides;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 4), arm = new Float32Array(count * 3);
  // (where each point of a tentacle's skin is on it, along it and round it, as its small dark cells are laid out: see below)
  const skinAt = new Float32Array(kind === 'tentacle' ? count * 4 : 0);
  const index: number[] = [];
  const base = new THREE.Color(o.colour), end = new THREE.Color(o.tip), pale = base.clone().lerp(new THREE.Color(0xfff1e6), 0.74), c = new THREE.Color();
  // (the small dark cells in a tentacle's skin: its own colour, deeper and richer)
  const dark = base.clone().offsetHSL(0.02, 0.3, -0.35);
  const width = new Float32Array(rings), shine = new Float32Array(rings);
  for (let i = 0; i < rings; i++) [width[i], shine[i]] = wide(kind, i, rings);
  const phase = spots.map((_, f) => (o.wave ? -o.wave[f] + rand() * 0.5 : rand() * 6.28));
  // (how late the body's beat is at each arm's root; and how far each arm is out of its place in the wave that goes round them)
  const heart = o.heart, late = lateAt(heart, skin, spots), own = spots.map(() => (rand() - 0.5) * 0.6);
  for (let f = 0; f < n; f++) for (let ri = 0; ri < all; ri++) {
    const i = Math.max(0, ri - (STALK - 1)), t = i / (rings - 1), stalk = ri < STALK - 1;
    for (let j = 0; j < sides; j++) {
      const v = (f * all + ri) * sides + j, a = (j / sides) * Math.PI * 2;
      // (its stalk is its own flesh, the colour it is where it leaves the body, a little deeper where it is seated)
      if (stalk) c.copy(base).multiplyScalar(0.9 + 0.1 * (ri / (STALK - 1)));
      else if (kind === 'tendril') c.copy(base).lerp(end, Math.min(1, 0.12 + 0.88 * Math.min(1, shine[i])));
      // A tentacle is its own colour along its back, and pale down the side its cups stand on; and its skin is a living
      // one, as an octopus's is: flecked all over with small dark cells of its colour, denser on its back, and fewer and
      // finer toward its end, with the colour in it coming and going in patches (not one smooth even paint)
      else if (kind === 'tentacle') {
        const back = Math.max(0, Math.sin(a)), belly = Math.pow(Math.max(0, -Math.sin(a)), 0.7);
        const patchy = 0.5 + 0.5 * Math.sin(ri * 0.53 + f * 2.1) * Math.sin(j * 1.9 + ri * 0.21);
        c.copy(base).lerp(end, 0.5 * Math.min(1, Math.max(0, (t - 0.55) / 0.4)));
        c.multiplyScalar(0.72 + 0.34 * patchy * back);
        c.lerp(pale, 0.75 * belly).multiplyScalar(0.86 + 0.2 * t);
        // (round it as far as it is wide, so that a cell is as large across as along; fewer and fainter on its pale side)
        const w = stalk ? 1.6 : wide(kind, i, rings)[0], k4 = v * 4;
        skinAt[k4] = ri * 0.85; skinAt[k4 + 1] = Math.cos(a) * w * 4; skinAt[k4 + 2] = Math.sin(a) * w * 4; skinAt[k4 + 3] = (0.35 + 0.65 * back) * (1 - 0.55 * t);
      }
      else c.copy(base).lerp(end, Math.min(1, Math.max(0, (t - 0.55) / 0.35))).multiplyScalar(0.8 + 0.3 * t);
      col[v * 4] = c.r; col[v * 4 + 1] = c.g; col[v * 4 + 2] = c.b;
      // (how much of it is there to see: a tendril is all but clear toward its end, a tentacle's end a little)
      col[v * 4 + 3] = stalk ? 0.95 : kind === 'tendril' ? 0.82 - 0.7 * Math.pow(t, 0.8) : kind === 'tentacle' ? 1 - 0.35 * Math.pow(t, 2) : 1;
      arm[v * 3] = t; arm[v * 3 + 1] = (stalk ? 0.25 * shine[0] : shine[i]) * light; arm[v * 3 + 2] = heart ? late[f] : phase[f];
      if (ri + 1 < all) {
        const p = (f * all + ri) * sides + j, q = (f * all + ri) * sides + ((j + 1) % sides);
        index.push(p, q, p + sides, q, q + sides, p + sides);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('aArm', new THREE.BufferAttribute(arm, 3));
  if (skinAt.length) geo.setAttribute('aSkin', new THREE.BufferAttribute(skinAt, 4));
  geo.setIndex(index);
  // (a tentacle's skin is wet and soft, with a film of water on it, and not lacquered: what shone like glazed china read
  // as a toy. A tendril is half clear, and lets what is behind it through)
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: kind === 'tentacle' ? 0.46 : 0.3, clearcoat: kind === 'tentacle' ? 0.45 : 0.6, clearcoatRoughness: kind === 'tentacle' ? 0.3 : 0.12,
    sheen: kind === 'tentacle' ? 0.5 : 0, sheenRoughness: 0.6, sheenColor: pale,
    emissive: base.clone().multiplyScalar(0.06), side: THREE.DoubleSide,
    transparent: kind !== 'club', depthWrite: kind !== 'tendril',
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
  // A tentacle's small dark cells, as an octopus's skin is flecked: drawn finer than its points stand, each a round
  // spot of its colour deepened, of its own size, scattered and not in rows
  if (kind === 'tentacle') patch(mat, 'arm flecks', (sh) => {
    sh.uniforms.uFleck = { value: dark };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSkin;\nvarying vec4 vSkin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = aSkin;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vSkin;\nuniform vec3 uFleck;')
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 fp = vSkin.xyz, fb = floor(fp); float fd = 9.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 fc = fb + vec3(float(x), float(y), float(z));
    vec3 fh = fract(sin(vec3(dot(fc, vec3(127.1, 311.7, 74.7)), dot(fc, vec3(269.5, 183.3, 246.1)), dot(fc, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
    fd = min(fd, length(fp - fc - fh) - (0.2 + 0.24 * fh.x));
  }
  float fs = 1.0 - smoothstep(-0.03, 0.05, fd);
  diffuseColor.rgb = mix(diffuseColor.rgb, uFleck, fs * 0.92 * vSkin.w);
}`);
  });
  mat.userData.thin = kind === 'tendril' ? 0.9 : 0.5;
  lit(mat, 'small');
  const tubes = new THREE.Mesh(geo, mat);
  tubes.castShadow = true;
  tubes.frustumCulled = false;

  // each arm's own length and width, how it curls and at what pace, and the way it leans
  // (a tentacle is slenderer than its body's build would make it: thick, it read as a horn)
  const long = spots.map(() => o.length * (0.7 + 0.5 * rand())), fat = spots.map(() => o.thick * (kind === 'tentacle' ? 0.7 : 1) * (0.85 + 0.3 * rand()));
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
    // (the cups are the arm's own pale flesh, their rims only a little lighter: white rings on it read as drawn on)
    cupGeo = cup(pale.clone().lerp(base, 0.5).getHex(), pale.clone().lerp(base, 0.2).getHex(), 10);
    cupMat = lit(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.25, side: THREE.DoubleSide, emissive: pale.clone().multiplyScalar(0.03) }), 'small');
    cupMesh = new THREE.InstancedMesh(cupGeo, cupMat, cups.length);
    cupMesh.castShadow = true;
    cupMesh.frustumCulled = false;
    group.add(cupMesh);
  }

  const N = new THREE.Vector3(), S = new THREE.Vector3(), W = new THREE.Vector3(), D = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), P = new THREE.Vector3();
  const inv = new THREE.Matrix4(), touch = new THREE.Vector3(), away = new THREE.Vector3();
  // where each root was in the room a frame ago, and the water going past it, as it has come to feel it. (The root's
  // place in the room is eased twice before its going is taken from it: so what is felt is where the body is
  // travelling, and not the skin starting under the root at a beat or a touch.)
  const was = new Float32Array(n * 3), flow = new Float32Array(n * 3), gone1 = new Float32Array(n * 3), gone = new Float32Array(n * 3), trail = new Float32Array(n * 3);
  const R = new THREE.Vector3(), F = new THREE.Vector3(), G = new THREE.Vector3();
  // each root's facing and place, as the arm has come to take them (the facing through two easings, so that it starts
  // to turn slowly); how far it is swept by the pointer; the side it bends to; and the way it is pointed
  const face1 = new Float32Array(n * 3), face = new Float32Array(n * 3), seat = new Float32Array(n * 3), sweep = new Float32Array(n), plane = new Float32Array(n * 3), aims = new Float32Array(n * 3);
  // the open cell each leaves by, in the body's own space: straight out from its root as it was grown, just past the bone
  const port = new Float32Array(n * 3), held = spots.map((_, f) => (o.past?.[f] ?? 0) > 0);
  {
    const sp = skin.pos, sn = skin.normals();
    for (let f = 0; f < n; f++) {
      const v = spots[f] * 3, l = Math.hypot(sn[v], sn[v + 1], sn[v + 2]) || 1, d = o.past?.[f] ?? 0;
      for (let c = 0; c < 3; c++) port[f * 3 + c] = sp[v + c] + (sn[v + c] / l) * d;
    }
  }
  const Nr = new THREE.Vector3(), E = new THREE.Vector3(), Q = new THREE.Vector3();
  // Each arm as it hangs in the water: where every ring of it is, and where it was a step ago (see `ROPE`); the shape it
  // is working toward this step; where its rings were before they were held together; and which arms are hung yet
  const at = new Float32Array(n * rings * 3), was0 = new Float32Array(n * rings * 3), goal = new Float32Array(rings * 3), free = new Float32Array(rings * 3);
  const hung = new Uint8Array(n);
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
      inv.copy(tubes.matrixWorld).invert();
      touch.copy(TOUCH.at).applyMatrix4(inv);
      // the floor of the room, as this body has it just now: a tendril sinks toward it a little along its length
      G.set(0, -1, 0).transformDirection(inv);
      const ease = (over: number) => (!known ? 1 : dt > 0 ? 1 - Math.exp(-dt / over) : 0);
      const take = known && dt > 0 ? 1 - Math.exp(-dt / SLOW.water) : 0, kFace = ease(SLOW.facing), kSeat = ease(SLOW.place), kSwept = ease(SLOW.swept), kGo = ease(SLOW.going);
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
        const v = spots[f] * 3, k3 = f * 3;
        // its root, as the arm has come to take it (see the head of this file)
        {
          const l = Math.hypot(sn[v], sn[v + 1], sn[v + 2]) || 1;
          turnTo(face1, k3, sn[v] / l, sn[v + 1] / l, sn[v + 2] / l, kFace, known ? TURN.facing * dt : 9);
        }
        for (let c = 0; c < 3; c++) {
          face[k3 + c] += (face1[k3 + c] - face[k3 + c]) * kFace;
          seat[k3 + c] += (sp[v + c] - seat[k3 + c]) * kSeat;
        }
        Nr.set(face[k3], face[k3 + 1], face[k3 + 2]);
        if (Nr.lengthSq() < 1e-8) Nr.set(sn[v], sn[v + 1], sn[v + 2]);
        Nr.normalize();
        const rx = seat[k3], ry = seat[k3 + 1], rz = seat[k3 + 2];
        // The way it leaves: through the open cell it is held at, where it is held; else straight out of the skin
        // (As the skin swells and draws in, the root rocks under its cell; the way out is the way to the cell, leaned
        // always outward by half as much again as the stalk is long, so that it never lies along the skin, and never
        // jumps from one way to another.)
        let through = 0;
        if (held[f]) {
          const d = o.past![f];
          N.set(port[k3] - rx, port[k3 + 1] - ry, port[k3 + 2] - rz);
          through = Math.max(0.6 * d, N.length());
          N.addScaledVector(Nr, 0.5 * d);
          if (N.lengthSq() < 1e-10) N.copy(Nr);
          N.normalize();
        } else N.copy(Nr);
        // (how far it stands toward the place they are pointed at, 0 with the body between them to 1; and so how
        // far it can be pointed, and how far it reaches: it is the side of the body toward the place that reaches for it.
        // It is pointed the way from its root to the place, the same way all along it: an arm steered ring by ring at
        // a place nearer than it is long turned back on itself there, and thrashed. And it comes round to a place that
        // has moved as slowly as it comes round to anything.)
        if (aimed) {
          Aim.set(T.x - rx, T.y - ry, T.z - rz).normalize();
          turnTo(aims, k3, Aim.x, Aim.y, Aim.z, ease(SLOW.aimed), known ? TURN.aimed * dt : 9);
          Aim.set(aims[k3], aims[k3 + 1], aims[k3 + 2]);
        }
        const faces = aimed ? Math.min(1, Math.max(0, 0.5 + 0.7 * Aim.dot(N))) : 1;
        const can = aimed ? will.aim * (0.3 + 0.7 * faces) : 0;
        const stretch = out > 0 ? 1 + 0.6 * out * (1 - 0.8 * will.aim * (1 - faces)) : 1 + 0.55 * out;
        // (drawn in it is short, and fatter for it; and it comes out of nothing, never all at once)
        const len = long[f] * (0.1 + 0.9 * g) * stretch, root = (fat[f] * (1.3 - 0.3 * g) * Math.min(1, g * 20)) / Math.sqrt(stretch);
        // (its stalk grows with it out of nothing and then stays: at the least a short foot of flesh, where no bone is in its way)
        const stalk = Math.max(through, 2.2 * fat[f]) * Math.min(1, g * 3);
        // It bends in one plane first: from straight out toward the side it leans to; and a little away from the pointer,
        // where that is on it. The side it bends to is carried round with its root as that turns, and only drawn toward
        // the side it leans to: worked out afresh each frame, it spun wherever the root came to face nearly the way the arm leans.
        S.copy(lean[f]).addScaledVector(N, -lean[f].dot(N));
        const sure = Math.min(1, S.length() / (0.35 * lean[f].length() + 1e-6));
        if (sure > 1e-4) S.normalize();
        away.set(rx - touch.x, ry - touch.y, rz - touch.z);
        sweep[f] += (TOUCH.power * Math.exp(-away.lengthSq() / 0.1) - sweep[f]) * (known ? kSwept : 1);
        const swept = sweep[f] < 0.004 ? 0 : sweep[f];
        if (swept > 0 && sure > 1e-4) {
          away.addScaledVector(N, -away.dot(N));
          const l = away.length();
          if (l > 1e-4) S.lerp(away.multiplyScalar(1 / l), 0.5 * Math.min(1, swept * 1.4) * Math.min(1, l / 0.18)).normalize();
        }
        {
          const px = plane[k3], py = plane[k3 + 1], pz = plane[k3 + 2], on = px * N.x + py * N.y + pz * N.z;
          A.set(px - on * N.x, py - on * N.y, pz - on * N.z);
          if (!known || A.lengthSq() < 1e-8) { if (sure > 1e-4) A.copy(S); else A.set(N.y, -N.x, 0); if (A.lengthSq() < 1e-8) A.set(1, 0, 0).addScaledVector(N, -N.x); }
          A.normalize();
          plane[k3] = A.x; plane[k3 + 1] = A.y; plane[k3 + 2] = A.z;
          if (sure > 1e-4) turnTo(plane, k3, S.x, S.y, S.z, kSwept * sure, known ? TURN.swept * sure * dt : 9);
          S.set(plane[k3], plane[k3 + 1], plane[k3 + 2]).addScaledVector(N, -(plane[k3] * N.x + plane[k3 + 1] * N.y + plane[k3 + 2] * N.z));
          if (S.lengthSq() < 1e-8) S.copy(A);
          S.normalize();
        }
        W.crossVectors(N, S);
        if (W.lengthSq() < 1e-6) W.set(1, 0, 0);
        W.normalize();
        // (it is seated in the skin, deep enough that its first ring is never seen)
        P.set(rx, ry, rz).addScaledVector(Nr, -Math.max(len * 0.03, root * 0.6));
        // how its root is going through the room, and so how the water goes past it
        {
          const k = k3;
          R.set(rx, ry, rz).applyMatrix4(tubes.matrixWorld);
          gone1[k] += (R.x - gone1[k]) * kGo; gone1[k + 1] += (R.y - gone1[k + 1]) * kGo; gone1[k + 2] += (R.z - gone1[k + 2]) * kGo;
          gone[k] += (gone1[k] - gone[k]) * kGo; gone[k + 1] += (gone1[k + 1] - gone[k + 1]) * kGo; gone[k + 2] += (gone1[k + 2] - gone[k + 2]) * kGo;
          if (known && dt > 0) {
            let vx = (was[k] - gone[k]) / dt, vy = (was[k + 1] - gone[k + 1]) / dt, vz = (was[k + 2] - gone[k + 2]) / dt;
            const sp2 = vx * vx + vy * vy + vz * vz;
            // (a body that is set down somewhere else has not swum there: nothing is felt of that)
            if (sp2 > 64) { vx = vy = vz = 0; for (let c = 0; c < 3; c++) gone1[k + c] = gone[k + c] = R.getComponent(c); }
            else if (sp2 > 0.36) { const s = 0.6 / Math.sqrt(sp2); vx *= s; vy *= s; vz *= s; }
            flow[k] += (vx - flow[k]) * take; flow[k + 1] += (vy - flow[k + 1]) * take; flow[k + 2] += (vz - flow[k + 2]) * take;
          }
          was[k] = gone[k]; was[k + 1] = gone[k + 1]; was[k + 2] = gone[k + 2];
          const l = Math.hypot(flow[k], flow[k + 1], flow[k + 2]);
          if (l > 1e-5) F.set(flow[k], flow[k + 1], flow[k + 2]).transformDirection(inv).multiplyScalar(Math.min(TRAIL.most, l * gives)); else F.set(0, 0, 0);
          // (and how far it is bent back comes on no faster than so much a second)
          if (known) {
            const dx = F.x - trail[k], dy = F.y - trail[k + 1], dz = F.z - trail[k + 2], d = Math.hypot(dx, dy, dz), most = TRAIL.change * dt;
            const by = d > most ? most / d : 1;
            trail[k] += dx * by; trail[k + 1] += dy * by; trail[k + 2] += dz * by;
          } else { trail[k] = F.x; trail[k + 1] = F.y; trail[k + 2] = F.z; }
          F.set(trail[k], trail[k + 1], trail[k + 2]);
        }
        // where it is in its working: by the body's heart, as late as it is rooted; or, with none, in a time of its own
        const step = len / (rings - 1), beat = heart ? (o.wave ? heart.turn(0, 0.42) - o.wave[f] : heart.turn(late[f], 0.42, 1.3)) + own[f] : secs * pace[f] + phase[f];
        const swell0 = heart ? 1 + 0.2 * heart.beat(late[f]) : 1;
        // Its stalk: from where it is seated in the skin to just past the wall, straight, broad at its foot and swelling
        // a little again where it goes through the cell. (From the seat to where it leaves the skin it goes the way the
        // skin faces, and from there the way out through its cell.)
        E.set(rx, ry, rz).addScaledVector(N, stalk);
        U.copy(W);
        for (let ri = 0; ri < STALK - 1; ri++) {
          const s = ri / (STALK - 1);
          // (its first two rings stay under the skin; the rest run out to the end of the stalk)
          D.copy(ri < 2 ? Nr : N);
          A.set(rx, ry, rz).addScaledVector(Nr, -Math.max(len * 0.03, root * 0.6) * (1 - Math.min(1, s * 2.5)));
          const p = ri === 0 ? P : A.addScaledVector(N, stalk * Math.pow(Math.max(0, (s - 0.4) / 0.6), 0.6));
          U.addScaledVector(D, -U.dot(D));
          if (U.lengthSq() < 1e-8) U.set(D.y, -D.x, 0);
          if (U.lengthSq() < 1e-8) U.set(1, 0, 0);
          U.normalize();
          V.crossVectors(D, U);
          const r = (root * width[0] * swell0 + len * 0.002) * (1 + 0.9 * (1 - s) * (1 - s) + (held[f] ? 0.28 * Math.exp(-(((s - 0.78) / 0.12) ** 2)) : 0));
          for (let j = 0; j < sides; j++) {
            const a = (j / sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = ((f * all + ri) * sides + j) * 3;
            const nx = U.x * ca + V.x * sa, ny = U.y * ca + V.y * sa, nz = U.z * ca + V.z * sa;
            pos[k] = p.x + nx * r; pos[k + 1] = p.y + ny * r; pos[k + 2] = p.z + nz * r;
            nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
          }
        }
        // and then the arm itself, from the end of its stalk: first the shape it is working toward
        P.copy(E);
        for (let i = 0; i < rings; i++) {
          const t = i / (rings - 1);
          let bend: number, side = 0;
          if (kind === 'club') bend = ((curl[f] + 0.55 * Math.sin(beat - t * 2.4)) * unbent + 1.3 * swept) * t;
          else if (kind === 'tentacle') {
            // It leaves the body nearly straight, and its end is curled in on itself: tighter drawn in, looser reaching
            // out. It works slowly, and waves pass down it, and its curl turns as it goes, so its end winds round as
            // well as over and is never a hook drawn in one plane
            bend = (curl[f] * 0.45 * t + coil[f] * (1.05 - 0.35 * g + 0.25 * Math.sin(beat * 0.4)) * Math.pow(t, 2.3)) * unbent + 0.4 * Math.sin(beat * 0.7 - t * 3.6) * t + 1.1 * swept * t;
            side = (0.35 * Math.sin(beat * 0.33 + phase[f] - t * 2.6) + 0.5 * coil[f] * Math.pow(t, 2.5) * (0.6 + 0.4 * Math.sin(beat * 0.21 + phase[f]))) * t;
          } else {
            // a tendril has no stiffness to speak of: slow waves pass down it, two ways at once, slower than its beat
            bend = (curl[f] * 0.4 * t + 0.4 * Math.sin(beat * 0.3 - t * 5.5) * (0.2 + 0.8 * t)) * (0.35 + 0.65 * unbent) + 1.3 * swept * t;
            side = 0.32 * Math.sin(beat * 0.23 + phase[f] * 1.3 - t * 4.3) * t;
          }
          D.copy(N).multiplyScalar(Math.cos(bend)).addScaledVector(S, Math.sin(bend)).addScaledVector(W, side);
          // (a tendril sinks a little along its length, and a tentacle a little toward its end, as a thing heavier than water does)
          if (kind !== 'club') { const h = (kind === 'tendril' ? 0.3 : 0.16 * t) * Math.min(1, t * 1.5) * (1 - 0.8 * can); D.multiplyScalar(1 - h).addScaledVector(G, h); }
          // What turns it from there turns it by the part that lies across it, and never by the part along it. (Added to
          // it whole, a pull straight against the way it ran all but cancelled it: what was left pointed anywhere, and
          // swung right round at the least change in the pull.)
          // Pointed: it leaves as it is rooted and is turned to the place along its length; and waved, across the way to it
          if (can > 0) { const w = can * Math.min(1, t * 1.5) * 0.9, k = Math.min(1.2, w / (1 - w)), on = Aim.dot(D); D.multiplyScalar(1 - k * on).addScaledVector(Aim, k).normalize(); }
          if (waved > 0.01) { const k = waved * 0.75 * t * Math.sin(secs * 5.6 + phase[f] * 0.2 - t * 2.2), on = X.dot(D); D.multiplyScalar(1 - k * on).addScaledVector(X, k).normalize(); }
          // and it trails in the water going past it, more toward its end
          { const k = Math.min(1, t * 1.6), on = F.dot(D); D.multiplyScalar(1 - k * on).addScaledVector(F, k); }
          // (and in the swell: to and fro, and a little up and down, each ring behind the one before)
          if (carried > 0) { const a = round - 2.4 * t - own[f], k = carried * Math.min(1, t * 1.6); D.addScaledVector(Sx, k * Math.sin(a)).addScaledVector(Sy, 0.35 * k * Math.cos(a)); }
          if (D.lengthSq() < 1e-6) D.copy(N);
          D.normalize();
          if (i > 0) P.addScaledVector(D, step);
          goal[i * 3] = P.x; goal[i * 3 + 1] = P.y; goal[i * 3 + 2] = P.z;
        }
        // Then the arm as it hangs (see `ROPE`). Its first two rings are held where its stalk leaves them, so that it
        // never kinks there; the rest come toward their places as things in water do
        const b3 = f * rings * 3, rope = ROPE[kind];
        const fresh = !hung[f] || !known;
        if (fresh) { at.set(goal, b3); was0.set(goal, b3); hung[f] = 1; }
        else if (dt > 0) {
          const keep = Math.exp(-dt / rope.keeps), most = rope.most * Math.max(len, 1e-4) * dt;
          for (let i = 2; i < rings; i++) {
            const t = i / (rings - 1), k = 1 - Math.exp(-dt / (rope.near + (rope.far - rope.near) * t)), a = b3 + i * 3;
            for (let c = 0; c < 3; c++) {
              const x = at[a + c], v = (x - was0[a + c]) * keep;
              was0[a + c] = x;
              at[a + c] = x + v + (goal[i * 3 + c] - x - v) * k;
            }
            const dx = at[a] - was0[a], dy = at[a + 1] - was0[a + 1], dz = at[a + 2] - was0[a + 2], d = Math.hypot(dx, dy, dz);
            if (d > most) { const s = most / d; at[a] = was0[a] + dx * s; at[a + 1] = was0[a + 1] + dy * s; at[a + 2] = was0[a + 2] + dz * s; }
          }
        }
        for (let i = 0; i < 2; i++) for (let c = 0; c < 3; c++) at[b3 + i * 3 + c] = was0[b3 + i * 3 + c] = goal[i * 3 + c];
        free.set(at.subarray(b3, b3 + rings * 3));
        // (no ring is let bend sharply against its neighbours: an arm in water has no joints)
        for (let i = 2; i < rings - 1; i++) for (let c = 0; c < 3; c++) {
          const a = b3 + i * 3 + c;
          at[a] += 0.3 * ((at[a - 3] + at[a + 3]) * 0.5 - at[a]);
        }
        // and each ring its own distance from the one before, from the root out, and clear of the bone by its own width
        for (let pass = fresh ? 6 : 1; pass > 0; pass--) for (let i = 2; i < rings; i++) {
          const a = b3 + i * 3;
          let dx = at[a] - at[a - 3], dy = at[a + 1] - at[a - 2], dz = at[a + 2] - at[a - 1], d = Math.hypot(dx, dy, dz);
          if (d < 1e-9) { dx = goal[i * 3] - goal[i * 3 - 3]; dy = goal[i * 3 + 1] - goal[i * 3 - 2]; dz = goal[i * 3 + 2] - goal[i * 3 - 1]; d = Math.hypot(dx, dy, dz) || 1; }
          Q.set(at[a - 3] + (dx / d) * step, at[a - 2] + (dy / d) * step, at[a - 1] + (dz / d) * step);
          if (o.keep) {
            P.copy(Q); o.keep(P, root * width[i] * 1.1 + len * 0.003 + 0.01);
            // (softer by its stalk, so that it does not kink at the cell it leaves by)
            Q.lerp(P, i < 5 ? (i - 1) / 4 : 1);
          }
          at[a] = Q.x; at[a + 1] = Q.y; at[a + 2] = Q.z;
        }
        // (what holding it together moved it by is mostly not kept as a going: or it would spring)
        if (fresh) was0.set(at.subarray(b3, b3 + rings * 3), b3);
        else for (let i = 2; i < rings; i++) for (let c = 0; c < 3; c++) { const a = b3 + i * 3 + c; was0[a] += 0.85 * (at[a] - free[i * 3 + c]); }
        // and it is drawn round where it hangs
        for (let i = 0; i < rings; i++) {
          const t = i / (rings - 1), a = b3 + i * 3, lo = b3 + Math.max(0, i - 1) * 3, hi = b3 + Math.min(rings - 1, i + 1) * 3;
          P.set(at[a], at[a + 1], at[a + 2]);
          D.set(at[hi] - at[lo], at[hi + 1] - at[lo + 1], at[hi + 2] - at[lo + 2]);
          if (D.lengthSq() < 1e-12) D.copy(N);
          D.normalize();
          // (the two ways across it are carried along it without turning about its length, so it is round all the way)
          U.addScaledVector(D, -U.dot(D));
          if (U.lengthSq() < 1e-8) U.set(D.y, -D.x, 0);
          if (U.lengthSq() < 1e-8) U.set(1, 0, 0);
          U.normalize();
          V.crossVectors(D, U);
          // (the beat goes down it as a thickening)
          const r = root * width[i] * (heart ? 1 + 0.2 * heart.beat(late[f] + 0.7 * t) : 1) + len * 0.002 * (1 - 0.8 * t);
          mid[i * 3] = P.x; mid[i * 3 + 1] = P.y; mid[i * 3 + 2] = P.z;
          across[i * 3] = U.x; across[i * 3 + 1] = U.y; across[i * 3 + 2] = U.z;
          under[i * 3] = -V.x; under[i * 3 + 1] = -V.y; under[i * 3 + 2] = -V.z;
          girth[i] = r;
          for (let j = 0; j < sides; j++) {
            const a = (j / sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = ((f * all + STALK - 1 + i) * sides + j) * 3;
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
          const open = heart ? 1.5 * heart.beat(late[f] + 0.7 * cu.at) - 0.4 + 0.1 * Math.sin(secs * 0.6 + cu.phase) : Math.sin(secs * 0.9 + cu.phase), big = (0.36 + 0.08 * flecks(next * 7.3)) * r + 1e-5;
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
