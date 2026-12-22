// Membranes: thin sheets of soft tissue that a body holds out past its skeleton.
//
// A sheet is held in one of two ways. Where the skeleton has a crest, a sheet is hung along the crest's rim: a soft
// rib runs on from the end of each of the crest's rays, and the film is stretched between the ribs, so the rigid fan
// carries a far thinner margin, as the bones of a bat's hand carry its wing. Where there is no crest, a sheet leaves
// the body through an open cell of the wall, as a narrow neck from the soft skin inside, and opens into a fan past it.
//
// Either way it is the same thing. Its ribs are heavy where they start and drawn to a hair; each runs on past the
// film and is curled at its end. Between two ribs the free edge is drawn in, so the edge is a row of points. The edge
// has more length in it than the span it crosses (a little under a fifth more, unless it is given otherwise), and
// what is over stands in pleats that run out from where the sheet is held, one rib up and the next down, as a fan
// folds. The film is cut through with pores, laid as a honeycomb in the sheet's own measure: small by the ribs and
// by the root, wide at its middle. Rows of beads follow the free edge, the largest in the row at the edge itself,
// and pearls are strung along every other rib and on the curled ends. No two sheets of a body are the same size.
//
// They keep the body's time (see pulse.ts). At each beat a fold is sent out along a sheet from where it is held: it
// reaches the free edge 420 thousandths of a second after it leaves the root, at a resting heart, and the sheet is
// curled up behind it. Damp air holds a sheet curled, dry air lets it go; and it lets go slowly, from the root
// first, so the edge is the last of it to lie flat. The beat crosses the body, so a sheet low on it is still curling
// when one above has begun to let go. Between beats a slow roll goes across it from rib to rib. A sheet trails
// behind a body that swims, curls away from a hand, and comes out of nothing: rolled up tight while it is small.
//
// And they are in the wind of the place the body is from (`wind`, 0 to 1: forty kilometres an hour is all of it). The
// wind has one way in the room. A sheet streams down it, more toward its free edge; ripples run out along it from where
// it is held, faster and deeper the harder it blows; and it comes in gusts, each sheet taking them in its own time. In
// still air none of that is in it, and it is as it was. (A body whose sheets are held out in water has no wind in them:
// see `Membranes.water`.)
//
// And they keep to their own side of the water between their body and another's (`beside`). A sheet that would lie across
// the other draws in, as far as it must and no further, and streams back from it; it opens again as the two part. So what
// passes between two animals is seen, and no sheet goes through the other's bone.

import * as THREE from 'three';
import type { Skin } from './tissue';
import { toward, urged, type Extra, type Urge } from './elements';
import { rng } from './rng';
import { lit, patch, TOUCH } from './light';
import { normalsInto } from './normals';
import { BEAT, type Pulse } from './pulse';

/** The way the wind blows in the room: across it, a little up and a little away. It is the same for every body in it. */
const WIND = new THREE.Vector3(1, 0.12, -0.3).normalize();

/** Where one sheet is held. */
export type Seat =
  /** it leaves through an open cell of the wall: rooted at a point of the soft skin (which it rides), it comes out at `at` (as the body lies at rest) the way `out`, and spreads across that, along `side` */
  | { root: number; at: THREE.Vector3; out: THREE.Vector3; side: THREE.Vector3 }
  /** it is hung along the rim of a crest: a rib of it starts at each of these, in order across the crest, going the way given; `face` is the side of the crest that is its face, and `deep` how far the crest's own edge is drawn in between two of its rays, at the most (the sheet's root follows it) */
  | { rim: THREE.Vector3[]; ways: THREE.Vector3[]; face: THREE.Vector3; deep?: number };

export interface Membranes {
  /** its colour where it is held, and the colour of its edge and of the pearls on it */
  colour: number;
  tip: number;
  /** how long a sheet is, as a part of the body's size: no two are the same, and the longest is about a fifth longer */
  length: number;
  /** the rest length of the free edge over the span it crosses: 1.18 unless given */
  slack?: number;
  /** how open the film is, 0 to 1: 0 a whole film, 1 pores as wide as they go. Left out, 0.6 */
  pores?: number;
  /** how many rows of beads follow its free edge (left out, 4), and their colour (left out, they are pearls; given, every sixth row still is) */
  rows?: number;
  bead?: number;
  /** how many ribs a sheet has, as so many times what it would have of itself: 1 unless given. (One hung on a frame has a rib to each of the frame's fingers, so there it says how many more fingers the frame was given) */
  rays?: number;
  /** how its movement is changed by hand: may be changed again while it is shown (see `Grown.moves`) */
  moves?: Moves;
  /** on a small screen it is made of less */
  lite?: boolean;
  /**
   * They are held out in water, and not in air. What is given as `wind` is then how the sea about its place is moving
   * (its swell, or its tide): slow ripples run out along them by it, and they are not carried off down the room's wind,
   * since no wind reaches them.
   */
  water?: boolean;
  heart?: Pulse;
  urge?: Urge;
}

/**
 * One sheet as it lies open and at rest, between beats, with still water round it and no hand near: for whatever must
 * make a solid thing of it (a print: see src/export/sheets.ts). All of it is in the body's own space.
 */
export interface Laid {
  /** it is hung along the rim of a frame, which is bone; one that is not leaves through the wall, and is held by the soft skin inside */
  hung: boolean;
  /**
   * Its film, as rows of points from where it is held to its free edge: `rows` of them, `cols` to a row. The first
   * `neck` rows are the neck of one that leaves through the wall. A rib runs along every `per`-th column.
   */
  rows: number; cols: number; neck: number; per: number;
  at: Float32Array;
  /** how its pores are laid (see the film's own shader): how many lie along it for each that lies between two ribs, and how open it is, 0 to 1 */
  lengthwise: number; pores: number;
  /** its ribs, each as its middle line from where the sheet is held, through its edge, to the end of its curl (x, y, z), and how thick it is at each (a radius); the first `film` points of each lie in the film */
  ribs: { at: Float32Array; r: Float32Array }[];
  film: number;
  /** what stands on it: each bead and pearl as x, y, z and its radius */
  beads: Float32Array;
}

/** What of a sheet's movement may be changed by hand: how quickly it goes, how deep it folds, and the ripples that run out along it. */
export type MoveKey = 'pace' | 'sway' | 'ripple';
/**
 * One of those: less or more of it than a sheet has of itself, from -1 to 1 (at -1 it does not fold, or has no ripples;
 * or it goes at a quarter of its pace); and the reading it rises and falls with while the body is shown. With no `by` it
 * goes as it always did: its folds by the body's heart, its ripples by the wind, or by the sea where it is held out in
 * water. With 'always' it is steady, and nothing moves it more or less.
 */
export interface Move<By extends string = string> { much?: number; by?: By | 'always' }
export type Moves<By extends string = string> = Partial<Record<MoveKey, Move<By>>>;

/** Where another body is, as a body's sheets must know it: a point in the water between the two, and the way from this one to the other. Both in the room. */
export interface Beside { at: THREE.Vector3; way: THREE.Vector3 }

/** a body's sheets, once grown */
export type Grown = Extra & { hold: number; wind: number; beside: Beside | null; /** how its movement is changed by hand, and how each reading that has to do with it stands, 0 to 1 */ moves: Moves; told: Partial<Record<MoveKey, number>>; far(from: THREE.Vector3): number; laid(): Laid[] };

/** how many beats the edge of a sheet is behind its root: 420 thousandths of a second at a heart's resting pace */
export const RIM_LATE = 0.42 * BEAT;

// how a sheet is built: columns between two ribs, rings up a neck, rings from the root to the edge, rings of a rib's curled end, and sides round a rib
const SUB = 8, NECK = 4, ALONG = 30, TIP = 16, SIDES = 6;
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const sinus = (x: number) => 0.5 + 0.5 * Math.cos(6.2832 * x);

/**
 * A body's sheets. `wind` is how hard the wind of its place is blowing, 0 to 1: they stream and ripple by it. `hold` is how long a fold is held, 0 to 1: damp air holds it. `far` gives how far from a point they
 * reach, lying open and at rest, for whatever must frame the body with them. Only a sheet that leaves through the wall
 * needs the `skin` it is rooted in.
 */
export function growMembranes(skin: Skin | null, seats: Seat[], seed: number, o: Membranes): Grown {
  const rand = rng(seed), n = seats.length, slack = Math.max(1, o.slack ?? 1.18), open = Math.min(1, Math.max(0, o.pores ?? 0.6));
  const rowsN = Math.max(0, Math.round(o.rows ?? 4)), along = o.lite ? 20 : ALONG, sub = o.lite ? 5 : SUB;
  const base = new THREE.Color(o.colour), edge = new THREE.Color(o.tip), pale = base.clone().lerp(new THREE.Color(0xeef5ff), 0.5), c = new THREE.Color();

  // how each sheet is laid out in the one film and the one set of ribs
  interface Sheet {
    K: number; C: number; neck: number; rings: number; v0: number; r0: number;
    /** how many pores lie along it for each that lies between two of its ribs */
    lengthwise: number;
    through: boolean; long: number; way: number; arch: number; turned: number; late: number; amp0: number; amp1: number; gap: number; billow: number; shift: number; wn: number;
    /** each column: where it starts (about the seat, for one that rides the skin), the way it leaves and the way it goes on, the sheet's face there, how far it reaches, and where it is in its pleat */
    start: Float32Array; d0: Float32Array; d1: Float32Array; face: Float32Array; far: Float32Array; pleat: Float32Array;
    /** each rib: how wide, how long its curled end is, and which way that hooks */
    wide: Float32Array; tail: Float32Array; hook: Float32Array;
    root0: THREE.Vector3;
  }
  const made: Sheet[] = [];
  let verts = 0, ribRings = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), W = new THREE.Vector3();
  const UNEVEN = [1.18, 0.94, 0.8, 1.02, 0.88, 0.72];
  seats.forEach((seat, f) => {
    const ch = Array.from({ length: 16 }, () => rand()), through = 'root' in seat;
    // (how many ribs it has, and how many it would have of itself)
    const more = o.rays ?? 1, own = through ? 4 + Math.floor(ch[0] * 2) : Math.max(1, Math.round(seat.rim.length / more));
    const K = through ? Math.min(9, Math.max(3, Math.round(own * more))) : seat.rim.length, C = (K - 1) * sub + 1, neck = through ? NECK : 0, rings = neck + along + 1;
    const long = o.length * UNEVEN[f % UNEVEN.length] * (0.94 + 0.12 * ch[1]);
    const start = new Float32Array(C * 3), d0 = new Float32Array(C * 3), d1 = new Float32Array(C * 3), face = new Float32Array(C * 3), far = new Float32Array(C), pleat = new Float32Array(C);
    const wn = long * 0.03, fan = 1.7 + 0.8 * ch[2], lean = (ch[3] - 0.5) * 0.5;
    // (which side of it is the longer: its leading side)
    const lead = ch[4] < 0.5;
    for (let j = 0; j < C; j++) {
      const k = Math.min(K - 2, Math.floor(j / sub)), t = j / sub - k, v = j / (C - 1), a = v * 2 - 1;
      let dip = 0;
      if ('root' in seat) {
        // a fan about the way out, opened across it
        W.crossVectors(seat.out, seat.side).normalize();
        const th = lean + a * fan * 0.5;
        A.copy(seat.side).multiplyScalar(a * wn);
        D.copy(seat.out).multiplyScalar(Math.cos(th)).addScaledVector(seat.side, Math.sin(th));
        d0.set([seat.out.x, seat.out.y, seat.out.z], j * 3);
      } else {
        // along the rim, from one ray's end to the next; each rib starts a little back along its ray, so the two lap
        A.copy(seat.rim[k]).addScaledVector(seat.ways[k], -0.05 * long).multiplyScalar(1 - t).addScaledVector(B.copy(seat.rim[k + 1]).addScaledVector(seat.ways[k + 1], -0.05 * long), t);
        D.copy(seat.ways[k]).multiplyScalar(1 - t).addScaledVector(seat.ways[k + 1], t).normalize();
        // (between two rays the crest's own edge is drawn in toward its root, and the sheet starts on that edge)
        dip = Math.min(0.5 * seat.rim[k].distanceTo(seat.rim[k + 1]), seat.deep ?? 0) * Math.sin(Math.PI * t);
        A.addScaledVector(D, -dip);
        W.copy(seat.face).addScaledVector(D, -seat.face.dot(D)).normalize();
        d0.set([D.x, D.y, D.z], j * 3);
      }
      start.set([A.x, A.y, A.z], j * 3); d1.set([D.x, D.y, D.z], j * 3); face.set([W.x, W.y, W.z], j * 3);
      // how far it reaches: longest a third of the way in from its leading side, and drawn in between each two ribs, so its edge is a row of points
      const w = lead ? v : 1 - v, lobe = Math.pow(0.5 + 0.5 * Math.cos(6.2832 * t), 2.4);
      far[j] = long * (0.66 + 0.34 * Math.sin(Math.PI * (0.16 + 0.72 * Math.pow(w, 0.85)))) * (1 - 0.2 * Math.pow(w, 1.5)) * (0.8 + 0.2 * lobe) + dip;
      // one rib up and the next down
      // (creased at each rib and nearly flat between, as a fan is folded: half a wave and half a zigzag)
      { const cs = Math.cos(Math.PI * (j / sub)); pleat[j] = 0.5 * cs + (1 / Math.PI) * Math.asin(Math.max(-1, Math.min(1, cs))); }
    }
    // (how far apart its ribs are where it is held and at its edge, as it lies flat: a pleat is as deep as its slack asks of that)
    let near = 0, wide = 0;
    for (let k = 0; k + 1 < K; k++) {
      const a = k * sub * 3, b = (k + 1) * sub * 3;
      near += Math.hypot(start[a] - start[b], start[a + 1] - start[b + 1], start[a + 2] - start[b + 2]) / (K - 1);
      wide += Math.hypot(start[a] + d1[a] * far[k * sub] - start[b] - d1[b] * far[(k + 1) * sub], start[a + 1] + d1[a + 1] * far[k * sub] - start[b + 1] - d1[b + 1] * far[(k + 1) * sub], start[a + 2] + d1[a + 2] * far[k * sub] - start[b + 2] - d1[b + 2] * far[(k + 1) * sub]) / (K - 1);
    }
    const deep = 0.465 * Math.sqrt(slack * slack - 1);
    const ribW = new Float32Array(K), tail = new Float32Array(K), hook = new Float32Array(K);
    // (which way is across it, from its first rib to its last, as its ribs' ends are hooked: each away from the middle of the sheet)
    const m3 = Math.floor(C / 2) * 3, l3 = (C - 1) * 3;
    A.set(face[m3 + 1] * d1[m3 + 2] - face[m3 + 2] * d1[m3 + 1], face[m3 + 2] * d1[m3] - face[m3] * d1[m3 + 2], face[m3] * d1[m3 + 1] - face[m3 + 1] * d1[m3]);
    const across = A.dot(B.set(start[l3] + d1[l3] * far[C - 1] - start[0] - d1[0] * far[0], start[l3 + 1] + d1[l3 + 1] * far[C - 1] - start[1] - d1[1] * far[0], start[l3 + 2] + d1[l3 + 2] * far[C - 1] - start[2] - d1[2] * far[0])) < 0 ? -1 : 1;
    // (each rib's own lot is drawn for as many as it would have of itself, and any more than those have lots of their own: so a rib more changes nothing on the next sheet)
    const lots = Array.from({ length: own * 2 }, () => rand()), extra = K > own ? rng(seed * 131 + f * 17 + 3) : null;
    for (let k = 0; k < K; k++) {
      const outer = k === 0 || k === K - 1, lot = k < own ? lots[k * 2] : extra!(), lot2 = k < own ? lots[k * 2 + 1] : extra!();
      ribW[k] = long * (outer ? 0.018 : 0.011 + 0.006 * lot);
      tail[k] = long * (outer ? 0.32 + 0.18 * lot2 : 0.09 + 0.12 * lot2);
      hook[k] = across * (k < (K - 1) / 2 ? -1 : 1) * (outer ? 2.9 + 0.8 * lot : 1.3 + 1.2 * lot);
    }
    const at = 'root' in seat ? seat.at : seat.rim[Math.floor(K / 2)], r = 'root' in seat ? seat.root * 3 : -1;
    made.push({
      K, C, neck, rings, v0: verts, r0: ribRings, lengthwise: 4, through, long, way: ch[5] < 0.5 ? -1 : 1, arch: 0.15 + 0.25 * ch[6], turned: 0.15 + 0.25 * ch[7],
      late: o.heart ? o.heart.late(at.x, at.y, at.z) : ch[8] * 0.8, amp0: deep * near, amp1: deep * wide, gap: (near + wide) / 2, billow: long * (0.035 + 0.03 * ch[9]), shift: ch[10] * 6.28, wn,
      start, d0, d1, face, far, pleat, wide: ribW, tail, hook,
      root0: r >= 0 && skin ? new THREE.Vector3(skin.pos[r], skin.pos[r + 1], skin.pos[r + 2]) : new THREE.Vector3(),
    });
    verts += rings * C; ribRings += K * (along + 1 + TIP);
  });

  // the film
  const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), col = new Float32Array(verts * 3), where = new Float32Array(verts * 3);
  const index: number[] = [];
  for (const s of made) {
    // (how many pores lie along it for each that lies between two ribs, so that a pore is as long as it is wide)
    let reach = 0;
    for (let j = 0; j < s.C; j++) reach += s.far[j] / s.C;
    const lengthwise = (s.lengthwise = Math.max(4, (4.33 * reach) / Math.max(1e-4, s.gap)));
    for (let i = 0; i < s.rings; i++) for (let j = 0; j < s.C; j++) {
      const v = s.v0 + i * s.C + j, u = i <= s.neck ? (s.neck ? -0.2 * (1 - i / s.neck) : 0) : (i - s.neck) / along;
      where[v * 3] = u; where[v * 3 + 1] = j / sub; where[v * 3 + 2] = lengthwise;
      c.copy(base).multiplyScalar(u < 0 ? 0.85 : 1).lerp(pale, 0.8 * sm(0, 0.6, u)).lerp(edge, 0.7 * sm(0.88, 1, u));
      col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b;
      if (i + 1 < s.rings && j + 1 < s.C) { const b = v + 1, d = v + s.C, e = d + 1; index.push(v, d, b, b, d, e); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSheet', new THREE.BufferAttribute(where, 3));
  geo.setIndex(index);
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, roughness: 0.26, clearcoat: 0.7, clearcoatRoughness: 0.2,
    sheen: 0.3, sheenColor: edge, iridescence: 1, iridescenceIOR: 1.33, emissive: base.clone().multiplyScalar(0.04), envMapIntensity: 1.3,
  });
  patch(mat, `membranes ${open.toFixed(3)}`, (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSheet;\nvarying vec3 vSheet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSheet = aSheet;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSheet;\nfloat mbPore = 1.0;\nfloat mbRim = 0.0;\nfloat mbLine = 0.0;\nvec2 mbSlope = vec2(0.0);\n' +
        'float mbHex(vec2 p) { vec2 s = vec2(1.0, 1.7320508), a = mod(p, s) - 0.5 * s, b = mod(p + 0.5 * s, s) - 0.5 * s; return sqrt(min(dot(a, a), dot(b, b))); }')
      // Its pores: a honeycomb in the sheet's own measure, so it is carried with the sheet as it folds. A pore is small
      // by a rib and by the root and wide at the middle of a span; its rim is a little raised, and paler.
      .replace('#include <color_fragment>', '#include <color_fragment>\n{ float mbU = clamp(vSheet.x, 0.0, 1.0), mbC = abs(cos(3.14159 * vSheet.y));\n' +
        '  mbLine = pow(mbC, 16.0) + 0.22 * pow(mbC, 4.0);\n' +
        (open > 0.01
          ? '  float mbD = mbHex(vec2(mbU * vSheet.z + 0.45 * sin(vSheet.y * 1.3 + 2.0 * mbU), vSheet.y * 4.33 + 0.433 + 0.16 * sin(7.0 * mbU + vSheet.y)));\n' +
            `  float mbR = ${open.toFixed(3)} * (0.25 + 0.15 * sin(3.14159 * pow(mbU, 0.73)) - 0.1 * pow(mbC, 16.0)) * smoothstep(0.0, 0.1, mbU) * step(0.0, vSheet.x);\n` +
            '  float mbAa = clamp(fwidth(mbD) * 0.65, 0.012, 0.23);\n' +
            '  mbPore = smoothstep(mbR - mbAa, mbR + mbAa, mbD);\n  mbRim = (1.0 - smoothstep(0.0, 0.05 + mbAa, abs(mbD - mbR))) * step(0.02, mbR);\n  mbSlope = vec2(dFdx(mbD), dFdy(mbD));\n'
          : '') +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 0.98, 1.0), 0.4 * mbRim + 0.22 * mbLine);\n  ltMark = max(ltMark, 0.8 * mbRim); }')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vec3(mbSlope / (length(mbSlope) + 1e-5), 0.0) * 0.4 * mbRim);')
      // It is thin: clear where it is looked straight through, and more of it is seen where it turns from the eye, as with
      // any film. It is thicker by its ribs, about its pores and at its edge. Its neck is flesh, and is not seen through.
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float mbTurn = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), mbU = clamp(vSheet.x, 0.0, 1.0);\n' +
        '  float mbA = vSheet.x < 0.0 ? 0.92 : 0.17 + 0.34 * mbLine + 0.4 * mbRim + 0.16 * (1.0 - mbU) + 0.34 * smoothstep(0.955, 1.0, mbU);\n' +
        '  diffuseColor.a = clamp((mbA + 0.5 * pow(mbTurn, 2.0)) * mbPore, 0.0, 0.98);\n' +
        '  if (diffuseColor.a < 0.025) discard;\n' +
        '  totalEmissiveRadiance += diffuseColor.rgb * 0.3 * pow(mbTurn, 2.0) * mbPore; }')
      // A film is seen by the light that falls on it. Where it is lit it hides what is behind it, and where it is not it
      // is clear: so each pleat of it shows, one side of it toward the lamp and the other turned away.
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n{ float mbL = dot(outgoingLight, vec3(0.3, 0.55, 0.15));\n  gl_FragColor.a = clamp(gl_FragColor.a + 0.8 * smoothstep(0.1, 1.0, mbL), 0.0, 1.0);\n  gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(1.35)); }');
  });
  mat.userData.thin = 0.9;
  mat.userData.pearl = 0.85;
  lit(mat, 'flesh', o.tip);
  const film = new THREE.Mesh(geo, mat);
  film.frustumCulled = false;
  film.renderOrder = 3;
  const group = new THREE.Group();

  // its ribs, each a tube: from where the sheet is held to its edge, and on past it into a curled end
  const RR = along + 1 + TIP, ribVerts = ribRings * SIDES;
  const rpos = new Float32Array(ribVerts * 3), rnor = new Float32Array(ribVerts * 3), rcol = new Float32Array(ribVerts * 3), rindex: number[] = [];
  const mid = new Float32Array(ribRings * 3), upw = new Float32Array(ribRings * 3), thick = new Float32Array(ribRings);
  const ribTint = base.clone().lerp(new THREE.Color(0xf6f2ea), 0.45);
  for (const s of made) for (let k = 0; k < s.K; k++) for (let i = 0; i < RR; i++) {
    const ring = s.r0 + k * RR + i, t = i / (RR - 1);
    c.copy(ribTint).lerp(edge, 0.7 * sm(0.5, 1, t));
    for (let a = 0; a < SIDES; a++) {
      const v = ring * SIDES + a;
      rcol[v * 3] = c.r; rcol[v * 3 + 1] = c.g; rcol[v * 3 + 2] = c.b;
      if (i + 1 < RR) { const b = ring * SIDES + ((a + 1) % SIDES); rindex.push(v, b, v + SIDES, b, b + SIDES, v + SIDES); }
    }
  }
  const rgeo = new THREE.BufferGeometry();
  rgeo.setAttribute('position', new THREE.BufferAttribute(rpos, 3));
  rgeo.setAttribute('normal', new THREE.BufferAttribute(rnor, 3));
  rgeo.setAttribute('color', new THREE.BufferAttribute(rcol, 3));
  rgeo.setIndex(rindex);
  const rmat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.26, clearcoat: 0.9, clearcoatRoughness: 0.12, sheen: 0.4, sheenColor: edge, iridescence: 0.35, iridescenceIOR: 1.3, emissive: base.clone().multiplyScalar(0.05) });
  rmat.userData.thin = 0.6;
  lit(rmat, 'flesh', o.tip);
  const ribs = new THREE.Mesh(rgeo, rmat);
  ribs.castShadow = true;
  ribs.frustumCulled = false;
  group.add(ribs, film);

  // What stands on it. Rows of beads that follow its free edge, the row at the edge the largest; pearls strung along
  // every other rib, and along both of its outermost; and pearls on each rib's curled end, smaller toward its point.
  // (each is kept as the two points of the film, or the two rings of a rib, it lies between, and how far from the first)
  const on: { film: boolean; a: number; b: number; w: number; big: number; dark: boolean; lift: number }[] = [];
  // (and where each sheet's own begin in that list)
  const onFrom: number[] = [];
  made.forEach((s, f) => {
    onFrom.push(on.length);
    const dots = Math.round((o.lite ? 6 : 12) * (s.K - 1));
    for (let r = 0; r < rowsN; r++) for (let i = 0; i < dots; i++) {
      const v = (i + 0.5 + 0.4 * (r % 2)) / dots, u = Math.min(1, Math.max(0, 0.985 - 0.52 * Math.pow(r / Math.max(1, rowsN), 1.28) - 0.035 * Math.sin(v * 8 + r * 0.4)));
      const j = Math.round(v * (s.C - 1)), x = u * along, i0 = Math.min(along - 1, Math.floor(x));
      const big = s.long * (o.bead !== undefined ? 0.019 : 0.014) * (1 - 0.8 * (r / Math.max(1, rowsN))) * (0.43 + 0.82 * sinus(v * 2.5 + 0.1 * f + r * 0.062));
      on.push({ film: true, a: s.v0 + (s.neck + i0) * s.C + j, b: s.v0 + (s.neck + i0 + 1) * s.C + j, w: x - i0, big, dark: o.bead !== undefined && r % 6 !== 5, lift: 0.4 });
    }
    for (let k = 0; k < s.K; k++) {
      const outer = k === 0 || k === s.K - 1, strung = o.lite ? 9 : 17;
      if (outer || k % 2 === 0) for (let i = 0; i < strung; i++) {
        const u = (i + 0.5) / strung, x = u * along, i0 = Math.min(along - 1, Math.floor(x)), ring = s.r0 + k * RR + i0;
        on.push({ film: false, a: ring, b: ring + 1, w: x - i0, big: 0.0012 * s.long + s.wide[k] * (0.22 + 0.5 * sinus(i / strung + 0.23 * k)) * (1 - 0.5 * u), dark: false, lift: 1 });
      }
      for (let i = 1; i < 9; i++) {
        const x = along + (i / 9) * TIP, i0 = Math.min(RR - 2, Math.floor(x)), ring = s.r0 + k * RR + i0;
        on.push({ film: false, a: ring, b: ring + 1, w: x - i0, big: s.long * (0.002 + 0.007 * (1 - i / 9)) * (outer ? 1.25 : 0.9), dark: false, lift: 0.3 });
      }
    }
  });
  onFrom.push(on.length);
  const ball = new THREE.SphereGeometry(1, 10, 7);
  const pearlMat = new THREE.MeshPhysicalMaterial({ color: edge.clone().lerp(new THREE.Color(0xfffaf2), 0.7), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.7, iridescenceIOR: 1.5, emissive: edge.clone().multiplyScalar(0.06) });
  pearlMat.userData.pearl = 0.6;
  lit(pearlMat, 'small');
  // (a dark bead is glass: black, and seen by what it reflects)
  const darkMat = new THREE.MeshPhysicalMaterial({ color: o.bead ?? 0x15161b, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 });
  lit(darkMat, 'small');
  const lightN = on.filter((p) => !p.dark).length, darkN = on.length - lightN;
  const pearls = new THREE.InstancedMesh(ball, pearlMat, Math.max(1, lightN)), beads = new THREE.InstancedMesh(ball, darkMat, Math.max(1, darkN));
  pearls.count = lightN; beads.count = darkN;
  for (const x of [pearls, beads]) { x.castShadow = true; x.frustumCulled = false; if (x.count > 0) group.add(x); }

  const P0 = new THREE.Vector3(), P = new THREE.Vector3(), R = new THREE.Vector3(), N = new THREE.Vector3(), X = new THREE.Vector3(), Q = new THREE.Vector3(), mv = new THREE.Vector3();
  const inv = new THREE.Matrix4(), touch = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  // where each sheet was in the room a frame ago, and the water going past it, as it has come to feel it
  const was = new Float32Array(n * 3), flow = new Float32Array(n * 3), F = new THREE.Vector3();
  const will = urged(o.urge), heart = o.heart;
  let g = 1, known = false, held = 0.5;

  /** how far a place is curled, by how many beats it is since the fold last reached it: up quickly, held, and let go slowly */
  const curled = (x: number, hold: number, ease: number) => (x < 0.07 ? sm(0, 0.07, x) : x < 0.07 + hold ? 1 : Math.exp(-(x - 0.07 - hold) / ease));

  /** What a sheet is doing at one moment: all that where it lies then follows from. */
  interface Does {
    /** how long it is, as a part of its full length */
    len: number;
    /** how it arches from where it is held, how it turns over toward its edge, and how far it is rolled up besides */
    bend0: number; bend1: number; more: number;
    /** where it is in the beat, and in the slow roll that goes across it; and how deep the beat is (at 0, no fold is in it, and nothing rolls) */
    ph: number; roll: number; beat: number;
    /** how long a fold is held in it, and how slowly it is let go */
    hold: number; ease: number;
    /** how far its ribs are filled out, and how far its neck is opened */
    grown: number; neck: number;
    /** how hard the wind is in it just now, 0 to about 1.2, and where its ripples are in their running */
    flut: number; fph: number;
  }
  const does: Does = { len: 1, bend0: 0, bend1: 0, more: 0, ph: 0, roll: 0, beat: 0, hold: 0.33, ease: 0.27, grown: 1, neck: 1, flut: 0, fph: 0 };
  /**
   * One sheet, put where it lies at one moment: its film, the middles of its ribs with how thick each is there, and
   * the ribs round those. One that rides the skin starts from `P0`, and is carried by `mv`; `F` is the water going
   * past it. (Those three are set by whoever asks.)
   */
  const lay = (s: Sheet, seat: Seat, does: Does) => {
    const { len, bend0, bend1, more, ph, roll, beat, hold, ease, grown, flut, fph } = does;
    for (let j = 0; j < s.C; j++) {
      const o3 = j * 3, v = j / (s.C - 1), k = j % sub === 0 ? j / sub : -1;
      const fx = s.face[o3], fy = s.face[o3 + 1], fz = s.face[o3 + 2];
      // where this column starts: on the rim, or at the end of the neck
      if ('root' in seat) {
        const a = v * 2 - 1;
        // its neck: a narrow strip from the skin to the wall, folded along its length so that it is never seen edge on as nothing
        for (let i = 0; i <= s.neck; i++) {
          const t = i / s.neck, w = (0.6 + 0.4 * t) * does.neck, dip = s.way * s.wn * w * 0.9 * Math.cos(a * Math.PI), e = (s.v0 + i * s.C + j) * 3;
          pos[e] = P0.x + (seat.at.x + mv.x - P0.x) * t + s.start[o3] * w + fx * dip;
          pos[e + 1] = P0.y + (seat.at.y + mv.y - P0.y) * t + s.start[o3 + 1] * w + fy * dip;
          pos[e + 2] = P0.z + (seat.at.z + mv.z - P0.z) * t + s.start[o3 + 2] * w + fz * dip;
        }
        const e = (s.v0 + s.neck * s.C + j) * 3;
        P.set(pos[e], pos[e + 1], pos[e + 2]);
      } else {
        P.set(s.start[o3], s.start[o3 + 1], s.start[o3 + 2]);
        const e = (s.v0 + j) * 3;
        pos[e] = P.x; pos[e + 1] = P.y; pos[e + 2] = P.z;
      }
      const far = s.far[j] * len, ds = far / along;
      let phi = 0;
      if (k >= 0) { const ring = s.r0 + k * RR; mid[ring * 3] = P.x; mid[ring * 3 + 1] = P.y; mid[ring * 3 + 2] = P.z; upw[ring * 3] = fx; upw[ring * 3 + 1] = fy; upw[ring * 3 + 2] = fz; thick[ring] = s.wide[k] * 0.4 * grown; }
      for (let i = 1; i <= along; i++) {
        const u = i / along, e = (s.v0 + (s.neck + i) * s.C + j) * 3, w = s.through ? sm(0, 0.32, u) : 1;
        // (one that leaves through the wall opens out of its neck over the first third of its length)
        R.set(s.d0[o3] + (s.d1[o3] - s.d0[o3]) * w, s.d0[o3 + 1] + (s.d1[o3 + 1] - s.d0[o3 + 1]) * w, s.d0[o3 + 2] + (s.d1[o3 + 2] - s.d0[o3 + 2]) * w).normalize();
        // the fold: how far this place is curled just now. (What is left of the fold before this one is still in it)
        const x = ph - RIM_LATE * u - 0.03 * v, since = x - Math.floor(x);
        const fold = beat * Math.max(curled(since, hold, ease), curled(since + 1, hold, ease));
        phi += (bend0 + 3 * bend1 * u * u + s.way * 0.7 * fold * (0.3 + 1.7 * u) + more * (0.4 + 1.2 * u)) / along;
        const cp = Math.cos(phi), sn = Math.sin(phi);
        D.set(R.x * cp + fx * sn, R.y * cp + fy * sn, R.z * cp + fz * sn);
        N.set(fx * cp - R.x * sn, fy * cp - R.y * sn, fz * cp - R.z * sn);
        P.addScaledVector(D, ds);
        // its pleats, which run out from where it is held; a slow billow over the whole of it and a roll that goes across it from rib to rib; and it trails in the water going past it
        const z = (s.amp0 + (s.amp1 - s.amp0) * u) * len * Math.pow(u, 1.15) * s.pleat[j]
          + s.billow * len * Math.sin(Math.PI * u) * Math.sin(6.2832 * (0.9 * u + 0.5 * v) + s.shift)
          + beat * s.long * len * u * u * (0.05 * Math.sin(6.2832 * v + 2.7 * u - roll) + 0.022 * Math.sin(16 * v - 2 * roll))
          // (the wind: ripples that run out along it from where it is held, two lengths of them, deeper toward its free edge)
          + (flut > 0 ? flut * s.long * len * Math.pow(u, 1.4) * (0.1 * Math.sin(6.2832 * (1.5 * u + 0.35 * v) - fph) + 0.05 * Math.sin(6.2832 * (3.2 * u - 0.6 * v) - 1.7 * fph + s.shift)) : 0);
        const lag = far * 0.6 * u * u;
        pos[e] = P.x + N.x * z + F.x * lag; pos[e + 1] = P.y + N.y * z + F.y * lag; pos[e + 2] = P.z + N.z * z + F.z * lag;
        if (k >= 0) { const ring = s.r0 + k * RR + i; mid[ring * 3] = pos[e]; mid[ring * 3 + 1] = pos[e + 1]; mid[ring * 3 + 2] = pos[e + 2]; upw[ring * 3] = N.x; upw[ring * 3 + 1] = N.y; upw[ring * 3 + 2] = N.z; thick[ring] = s.wide[k] * (0.3 + 1.0 * Math.pow(1 - u, 1.6)) * Math.min(1, 0.3 + 10 * u) * grown; }
      }
      // a rib runs on past the edge, hooked over to its own side and curled out of the sheet
      if (k >= 0) {
        const e = (s.v0 + (s.neck + along) * s.C + j) * 3;
        P.set(pos[e], pos[e + 1], pos[e + 2]);
        X.set(fy * R.z - fz * R.y, fz * R.x - fx * R.z, fx * R.y - fy * R.x);
        const step = (s.tail[k] * len) / TIP;
        for (let i = 1; i <= TIP; i++) {
          // (it runs on nearly straight, and is curled over at its end)
          const t = i / TIP, ang = s.hook[k] * t * t * (0.5 + 0.5 * t), ca = Math.cos(ang), sa = Math.sin(ang);
          phi += (s.way * 1.3) / TIP;
          const cp = Math.cos(phi), sn = Math.sin(phi), rx = R.x * ca + X.x * sa, ry = R.y * ca + X.y * sa, rz = R.z * ca + X.z * sa;
          P.x += (rx * cp + fx * sn) * step; P.y += (ry * cp + fy * sn) * step; P.z += (rz * cp + fz * sn) * step;
          const ring = s.r0 + k * RR + along + i;
          mid[ring * 3] = P.x; mid[ring * 3 + 1] = P.y; mid[ring * 3 + 2] = P.z;
          upw[ring * 3] = fx * cp - rx * sn; upw[ring * 3 + 1] = fy * cp - ry * sn; upw[ring * 3 + 2] = fz * cp - rz * sn;
          thick[ring] = (s.wide[k] * 0.3 * Math.pow(1 - t, 1.2) + s.long * 0.0011) * grown;
        }
      }
    }
    // its ribs, round the middles just found
    for (let k = 0; k < s.K; k++) for (let i = 0; i < RR; i++) {
      const ring = s.r0 + k * RR + i, a3 = ring * 3, p3 = (i > 0 ? ring - 1 : ring) * 3, n3 = (i + 1 < RR ? ring + 1 : ring) * 3;
      D.set(mid[n3] - mid[p3], mid[n3 + 1] - mid[p3 + 1], mid[n3 + 2] - mid[p3 + 2]);
      if (D.lengthSq() < 1e-12) D.set(0, 1, 0);
      D.normalize();
      N.set(upw[a3], upw[a3 + 1], upw[a3 + 2]).addScaledVector(D, -(upw[a3] * D.x + upw[a3 + 1] * D.y + upw[a3 + 2] * D.z));
      if (N.lengthSq() < 1e-10) N.set(D.y, -D.x, 0);
      N.normalize();
      X.crossVectors(D, N);
      const r = thick[ring];
      for (let a = 0; a < SIDES; a++) {
        const ang = (a / SIDES) * 6.2832, ca = Math.cos(ang), sa = Math.sin(ang), e = (ring * SIDES + a) * 3;
        const nx = N.x * ca + X.x * sa, ny = N.y * ca + X.y * sa, nz = N.z * ca + X.z * sa;
        rpos[e] = mid[a3] + nx * r; rpos[e + 1] = mid[a3 + 1] + ny * r; rpos[e + 2] = mid[a3 + 2] + nz * r;
        rnor[e] = nx; rnor[e + 1] = ny; rnor[e + 2] = nz;
      }
    }
  };

  // the wind, as they have come to feel it; where their ripples are in their running; and the way it blows, in their own space
  let blow = 0, flap = 0;
  // how its movement is changed by hand, as it has come to that: how many times as quick and as deep it is, how much ripple
  // is put to it or taken from it; how far its own time has run ahead of the heart's; and how the readings given it stand
  let quick = 1, deeper = 1, ripply = 0, ahead = 0, last = 0;
  const stood: Record<MoveKey, number> = { pace: 0.5, sway: 0.5, ripple: 0.5 };
  const Wd = new THREE.Vector3();
  // how much of its length each sheet may have beside another body, 1 being all of it, as it has come to that; and where that body is, in their own space
  const free = new Float32Array(n).fill(1), Ba = new THREE.Vector3(), Bw = new THREE.Vector3();
  /** How much of a sheet's length keeps it on its own side of the water: of several of its columns, lying at rest and folded over in a beat, the one that goes furthest across. */
  const allowed = (s: Sheet, seat: Seat, full: number) => {
    let least = 1, tail = 0;
    for (let k = 0; k < s.K; k++) tail = Math.max(tail, s.tail[k]);
    for (let j = 0; j < s.C; j += Math.max(1, sub >> 1)) {
      const o3 = j * 3;
      A.set(s.start[o3], s.start[o3 + 1], s.start[o3 + 2]);
      if ('root' in seat) A.add(seat.at).add(mv);
      const water = Math.max(0, B.copy(Ba).sub(A).dot(Bw)), on = s.d1[o3] * Bw.x + s.d1[o3 + 1] * Bw.y + s.d1[o3 + 2] * Bw.z, over = s.way * (s.face[o3] * Bw.x + s.face[o3 + 1] * Bw.y + s.face[o3 + 2] * Bw.z);
      const half = (s.arch + s.turned) / 2, across = Math.max(on * Math.cos(half) + over * Math.sin(half), on * Math.cos(half + 0.4) + over * Math.sin(half + 0.4)) * (s.far[j] + 0.5 * tail) * full;
      if (across > water) least = Math.min(least, water / across);
    }
    return Math.max(0.1, least);
  };
  const self: Grown = {
    mesh: group, grow: 1, hold: 0.5, wind: 0, beside: null, moves: o.moves ?? {}, told: {},
    far(from) {
      const at = new THREE.Vector3();
      let most = 0;
      made.forEach((s, f) => {
        const seat = seats[f];
        // (a rib's curled end reaches about half its own length past the film)
        let tail = 0;
        for (let k = 0; k < s.K; k++) tail = Math.max(tail, s.tail[k]);
        for (let j = 0; j < s.C; j++) {
          const r = s.far[j] + 0.5 * tail;
          at.set(s.start[j * 3] + s.d1[j * 3] * r, s.start[j * 3 + 1] + s.d1[j * 3 + 1] * r, s.start[j * 3 + 2] + s.d1[j * 3 + 2] * r);
          if ('root' in seat) at.add(seat.at);
          most = Math.max(most, at.distanceTo(from));
        }
      });
      return most;
    },
    from(now) { g = now; },
    laid() {
      // (they are laid at rest in the arrays they are drawn from, read out, and put back as they were: nothing on the screen moves for it)
      const kept = [pos.slice(), mid.slice(), upw.slice(), thick.slice(), rpos.slice(), rnor.slice()] as const;
      F.set(0, 0, 0); mv.set(0, 0, 0);
      made.forEach((s, f) => {
        P0.copy(s.root0);
        lay(s, seats[f], { len: 1, bend0: s.way * s.arch, bend1: s.way * s.turned, more: 0, ph: 0, roll: 0, beat: 0, hold: 0.33, ease: 0.27, grown: 1, neck: 1, flut: 0, fph: 0 });
      });
      const faces = new Float32Array(pos.length);
      normalsInto(pos, index, faces);
      const out: Laid[] = made.map((s, f) => {
        const beads: number[] = [];
        for (let i = onFrom[f]; i < onFrom[f + 1]; i++) {
          const pe = on[i], a3 = pe.a * 3, b3 = pe.b * 3, off = pe.film ? pe.big * pe.lift : (thick[pe.a] + pe.big * 0.5) * pe.lift, up = pe.film ? faces : upw, from = pe.film ? pos : mid;
          beads.push(from[a3] + (from[b3] - from[a3]) * pe.w + up[a3] * off, from[a3 + 1] + (from[b3 + 1] - from[a3 + 1]) * pe.w + up[a3 + 1] * off, from[a3 + 2] + (from[b3 + 2] - from[a3 + 2]) * pe.w + up[a3 + 2] * off, pe.big);
        }
        return {
          hung: !s.through, rows: s.rings, cols: s.C, neck: s.neck, per: sub, at: pos.slice(s.v0 * 3, (s.v0 + s.rings * s.C) * 3), lengthwise: s.lengthwise, pores: open,
          ribs: Array.from({ length: s.K }, (_, k) => { const a = s.r0 + k * RR; return { at: mid.slice(a * 3, (a + RR) * 3), r: thick.slice(a, a + RR) }; }),
          film: along + 1, beads: Float32Array.from(beads),
        };
      });
      pos.set(kept[0]); mid.set(kept[1]); upw.set(kept[2]); thick.set(kept[3]); rpos.set(kept[4]); rnor.set(kept[5]);
      return out;
    },
    step(dt, secs) {
      g = toward(g, self.grow, dt);
      held += (Math.min(1, Math.max(0, self.hold)) - held) * (dt > 0 ? 1 - Math.exp(-dt / 3) : 1);
      will.step(dt);
      const sp = skin?.pos, felt = TOUCH.power > 0.01;
      inv.copy(film.matrixWorld).invert();
      if (felt) touch.copy(TOUCH.at).applyMatrix4(inv);
      const take = dt > 0 ? 1 - Math.exp(-dt / 0.6) : 0;
      // (with no heart given them, they keep a time of their own at a heart's resting pace)
      const time = heart ? heart.at : secs * BEAT;
      // What a maker asked of its movement. Each is come to over a second, so that nothing in it starts at once; and with
      // nothing asked every one of these is as it always was.
      const { pace, sway, ripple } = self.moves, soon = known && dt > 0 ? 1 - Math.exp(-dt / 0.8) : 1, slow = known && dt > 0 ? 1 - Math.exp(-dt / 2.5) : 1;
      for (const k of ['pace', 'sway', 'ripple'] as const) stood[k] += ((self.told[k] ?? 0.5) - stood[k]) * slow;
      const read = (m?: Move) => !!m?.by && m.by !== 'always', much = (m?: Move) => Math.min(1, Math.max(-1, m?.much ?? 0));
      quick += (Math.pow(2, much(pace) * (much(pace) < 0 ? 2 : 1.5)) * (read(pace) ? 0.35 + 1.5 * stood.pace : 1) - quick) * soon;
      deeper += ((much(sway) < 0 ? 1 + much(sway) : 1 + 1.3 * much(sway)) * (read(sway) ? 0.2 + 1.4 * stood.sway : 1) - deeper) * soon;
      ripply += (much(ripple) - ripply) * soon;
      // (steady, it keeps a resting heart's time, whatever its body's heart is doing)
      if (known && dt > 0) ahead += (pace?.by === 'always' ? dt * BEAT : time - last) * quick - (time - last);
      last = time;
      const at = time + ahead, deep = Math.min(2.4, (sway?.by === 'always' ? 1 : heart ? heart.uniforms.now.y : 1) * deeper);
      const hold = 0.08 + 0.5 * held, ease = 0.16 + 0.22 * held;
      // reaching, a sheet is longer and nearly flat; drawn in, short and rolled
      const out = will.out, stretch = 1 + 0.2 * out, flat = out > 0 ? 1 - 0.55 * out : 1;
      // small, it is rolled up tight; it opens as it comes out
      const size = 0.05 + 0.95 * g, rolled = 2.6 * (1 - g) + (out < 0 ? -1.5 * out : 0), grown = Math.min(1, g * 8);
      const turn = 6.2832 * at;
      // the wind: it comes on and dies away over seconds, and its ripples run faster the harder it blows
      blow += (Math.min(1, Math.max(0, self.wind)) - blow) * (dt > 0 ? 1 - Math.exp(-dt / 2.5) : 1);
      if (blow < 0.002) blow = 0;
      // (how much of a ripple is in it: by the wind or the sea, or by the reading it was given, and more or less than that by hand)
      const moved = ripple?.by === 'always' ? 0.6 : read(ripple) ? stood.ripple : blow, rip = ripply < 0 ? moved * (1 + ripply) : ripply > 0 ? moved + ripply * Math.max(0, 1.5 - moved) : moved;
      flap += dt * 6.2832 * (o.water ? 0.16 + 0.42 * moved : 0.35 + 1.5 * moved) * quick;
      if (blow > 0) Wd.copy(WIND).transformDirection(inv);
      const by = self.beside;
      if (by) { Ba.copy(by.at).applyMatrix4(inv); Bw.copy(by.way).transformDirection(inv); }
      made.forEach((s, f) => {
        const seat = seats[f];
        // (one that leaves through the wall rides the skin it is rooted in: where that goes, its neck and all of it go)
        if ('root' in seat && sp) { const r3 = seat.root * 3; P0.set(sp[r3], sp[r3 + 1], sp[r3 + 2]); mv.copy(P0).sub(s.root0); } else mv.set(0, 0, 0);
        // how it is going through the room, and so how the water goes past it
        {
          const k = f * 3, j = Math.floor(s.C / 2) * 3;
          if ('root' in seat) Q.copy(seat.at).add(mv); else Q.set(s.start[j], s.start[j + 1], s.start[j + 2]);
          R.copy(Q).applyMatrix4(film.matrixWorld);
          if (known && dt > 0) {
            let vx = (was[k] - R.x) / dt, vy = (was[k + 1] - R.y) / dt, vz = (was[k + 2] - R.z) / dt;
            const s2 = vx * vx + vy * vy + vz * vz;
            // (a body that is set down somewhere else has not swum there: nothing is felt of that)
            if (s2 > 64) vx = vy = vz = 0;
            else if (s2 > 0.36) { const l = 0.6 / Math.sqrt(s2); vx *= l; vy *= l; vz *= l; }
            flow[k] += (vx - flow[k]) * take; flow[k + 1] += (vy - flow[k + 1]) * take; flow[k + 2] += (vz - flow[k + 2]) * take;
          }
          was[k] = R.x; was[k + 1] = R.y; was[k + 2] = R.z;
          const l = Math.hypot(flow[k], flow[k + 1], flow[k + 2]);
          if (l > 1e-5) F.set(flow[k], flow[k + 1], flow[k + 2]).transformDirection(inv).multiplyScalar(Math.min(1.2, l * 2.4)); else F.set(0, 0, 0);
        }
        // (a gust: the wind is never even, and no two sheets take it at the same moment)
        const gust = blow > 0 || rip > 0 ? Math.max(0, 0.72 + 0.3 * Math.sin(secs * 0.41 + s.shift) * Math.sin(secs * 0.13 + 2.1 * s.shift) + 0.26 * Math.sin(secs * 1.1 + 1.3 * s.shift) + 0.12 * Math.sin(secs * 2.3 + 3 * s.shift)) : 0, gusty = blow * gust;
        if (gusty > 0 && !o.water) F.addScaledVector(Wd, 0.6 * gusty);
        does.flut = rip * gust; does.fph = flap + s.shift;
        // (beside another body: no more of it than keeps to its own side, taken in and let out again over a second or so; and what it takes in, it streams back)
        const may = by ? allowed(s, seat, size * stretch) : 1;
        free[f] += (may - free[f]) * (known && dt > 0 ? 1 - Math.exp(-dt / (may < free[f] ? 0.7 : 1.6)) : 1);
        const back = 1 - free[f];
        if (by && back > 0.001) F.addScaledVector(Bw, -Math.max(0, F.dot(Bw)) * Math.min(1, back * 4) - 0.8 * back);
        const len = size * stretch * free[f];
        // a hand near it: it curls away
        const swept = felt ? TOUCH.power * Math.exp(-Q.addScaledVector(X.set(s.d1[Math.floor(s.C / 2) * 3], s.d1[Math.floor(s.C / 2) * 3 + 1], s.d1[Math.floor(s.C / 2) * 3 + 2]), s.long * 0.5 * len).distanceToSquared(touch) / 0.16) : 0;
        does.len = len; does.bend0 = s.way * s.arch * flat; does.bend1 = s.way * s.turned * flat; does.more = s.way * (rolled + 1.6 * swept);
        does.ph = at - s.late; does.roll = turn * 0.3 - s.late * 4; does.beat = deep; does.hold = hold; does.ease = ease; does.grown = grown; does.neck = Math.min(1, g * 12);
        lay(s, seat, does);
      });
      known = true;
      normalsInto(pos, index, nor);
      let li = 0, di = 0;
      const full = Math.min(1, g * 1.6);
      for (const pe of on) {
        const big = pe.big * full + 1e-7, a3 = pe.a * 3, b3 = pe.b * 3;
        if (pe.film) P.set(pos[a3] + (pos[b3] - pos[a3]) * pe.w + nor[a3] * big * pe.lift, pos[a3 + 1] + (pos[b3 + 1] - pos[a3 + 1]) * pe.w + nor[a3 + 1] * big * pe.lift, pos[a3 + 2] + (pos[b3 + 2] - pos[a3 + 2]) * pe.w + nor[a3 + 2] * big * pe.lift);
        else { const off = (thick[pe.a] + big * 0.5) * pe.lift; P.set(mid[a3] + (mid[b3] - mid[a3]) * pe.w + upw[a3] * off, mid[a3 + 1] + (mid[b3 + 1] - mid[a3 + 1]) * pe.w + upw[a3 + 1] * off, mid[a3 + 2] + (mid[b3 + 2] - mid[a3 + 2]) * pe.w + upw[a3 + 2] * off); }
        m.compose(P, q, sc.set(big, big, big));
        if (pe.dark) beads.setMatrixAt(di++, m); else pearls.setMatrixAt(li++, m);
      }
      pearls.instanceMatrix.needsUpdate = true; beads.instanceMatrix.needsUpdate = true;
      geo.getAttribute('position').needsUpdate = true; geo.getAttribute('normal').needsUpdate = true;
      rgeo.getAttribute('position').needsUpdate = true; rgeo.getAttribute('normal').needsUpdate = true;
    },
    dispose() { geo.dispose(); mat.dispose(); rgeo.dispose(); rmat.dispose(); ball.dispose(); pearlMat.dispose(); darkMat.dispose(); },
  };
  return self;
}
