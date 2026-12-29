// The stage: a dark room with one soft key and one cool rim, in which bodies are stood,
// turned and looked through. Every page that shows a body shows it on one of these.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { LensPass } from './lens';
import { growShellAside } from '../body/grow';
import { growTissue, type Skin, type Tissue } from '../body/tissue';
import { growStrands, type Strands } from '../body/strands';
import { atRest, growBoils, growCilia, growFungus, growMist, growNuclei, growSuckers, growVines, weave, type Extra, type FungusForm, type Urge } from '../body/elements';
import { growArms, type ArmKind } from '../body/arms';
import { growMembranes, type Beside, type Moves, type Laid, type Seat } from '../body/membranes';
import { SKINS, type Dress, type SkinName } from '../body/skin';
import { LIGHT, TOUCH, redress, setMode, type Mode } from '../body/light';
import { quiet, shown as signalled, type Signal } from '../body/signal';
import { growFlow, type Flow, type Stuff } from '../body/flow';
import { growCore, growFerro, growMantle, type Soft } from '../body/soft';
import { noise3, rng } from '../body/rng';
import { BEAT, pulse, type Pulse } from '../body/pulse';
import { grown } from '../shown';

/** The colours and smaller things an inner body is given. A body with no look is one plain colour. */
export interface Look {
  /** the colours of its bladders: the ones at the ports first, then the ones between */
  tints?: string[];
  /** the colour of the core where its strands meet, and of the gel in the strands */
  core?: string;
  gel?: string;
  /** the way a mantle's open seam faces */
  seam?: [number, number, number];
  /** the colour of the soft skin it grows inside; left out, the colour of what it holds */
  blob?: string;
  /** what its skeleton is made of, and the colour that takes; left out, it is plain ivory as it grew */
  bone?: FinishName;
  boneTint?: string;
  /** that finish moved by hand or by a reading: matte or polished, solid or clear, clean or slimed, dry or wet, ivory or coloured (see `finished` in src/body/bone.ts) */
  surface?: Moved;
  /** what its tissue is made of (see SKINS in src/body/skin.ts); left out, its kind of inner body has one of its own */
  skin?: SkinName;
  /** the colour of what is marked on its tissue: its vessels, the rings of its spots, the specks in it. They glow in it under black light */
  marks?: string;
  /**
   * Its colours are soft ones, as the colours of things that live in water are. Its bladders' creases, and the thin
   * places where one stands out through the wall, are then found from its own colours; left out, they are the dark red
   * and the flushed pink they always were, whatever its colours.
   */
  soft?: boolean;
  elements?: Element[];
}

/** What in the world a thing grows by. Each is a level from 0 to 1, made from a reading. */
export type By = 'wet' | 'damp' | 'moon' | 'tide' | 'warm' | 'light' | 'wind' | 'mist' | 'swell' | 'haze' | 'flow';
export type Levels = Partial<Record<By, number>>;
export type Inner = 'chambers' | 'strands' | 'mantle' | 'core' | 'ferro' | 'none';

export interface Element {
  kind: 'nuclei' | 'cilia' | 'fungus' | 'vines' | 'drape' | 'mist' | 'suckers' | 'arms' | 'membranes';
  /**
   * What it is rooted in: a part of the inner body, the bone itself, or under the wall. (Membranes on the `wall` are let
   * out through it wherever it is open. On the `edge` they are hung along the rims of its crests first, and any more
   * than it has crests are let out through the wall.)
   */
  on: 'creases' | 'crowns' | 'nodes' | 'core' | 'edge' | 'sheet' | 'shell' | 'wall' | 'air';
  colour: string;
  /** a second colour, for the tips of hairs and vines */
  tip?: string;
  count: number;
  /** a nucleus's or a cap's width, a hair's or an arm's length, or a vine's thickness, as a part of the body's size */
  size: number;
  /** how fat a hair is, as a part of its length; how thick an arm is where it leaves the body, as a part of the body's size */
  thick?: number;
  /**
   * On membranes (see src/body/membranes.ts): the rest length of a sheet's free edge over the span it crosses (left out,
   * 1.18); how open its film is, 0 to 1 (left out, 0.6); and how many rows of beads follow its free edge (left out, 4).
   * `band`, on these, is the colour of those beads: left out, they are pearls.
   */
  slack?: number;
  pores?: number;
  rows?: number;
  /** and, by hand: how many times as many ribs a sheet has as it would have of itself; and how its movement is changed, and what it moves by */
  rays?: number;
  moves?: Moves<By>;
  /** on arms: which kind they are (see src/body/arms.ts) */
  arm?: ArmKind;
  /**
   * On arms rooted in a core, deep inside the skeleton: they are rooted where they look out through its most open
   * cells, and their length is counted from the first bone they pass on their way out, so that they are seen. A body
   * made by the method gives its arms this; left out, an arm is as long as it is given from its root.
   */
  past?: boolean;
  /** how far out it is at the least, 0 to 1, however its reading stands: what a maker gave it by hand is never drawn back to nothing */
  least?: number;
  /** and how far out at the most, where a maker keeps it short */
  most?: number;
  /** on a fungus: the kind of fruiting body. Left out, caps on stalks */
  form?: FungusForm;
  /** on a hair: a band of this colour below its tip, a bead at its tip, rings along it */
  band?: string;
  bead?: boolean;
  ringed?: boolean;
  /** the reading it grows by; left out, it is always full grown */
  by?: By;
}
const hex = (c: string) => new THREE.Color(c).getHex();
/** the skin each kind of inner body wears when it is given none, and the colour it is when it is given none */
export const OWN_SKIN: Record<Inner, SkinName | null> = { chambers: 'muscle', strands: 'jelly', mantle: 'spotted', core: 'veined', ferro: null, none: null };
const OWN_COLOUR: Record<Inner, number> = { chambers: 0xc8553a, strands: 0xb9d2da, mantle: 0x7a4fc0, core: 0x3d2f8f, ferro: 0x4a5a8c, none: 0xffffff };
import { boneMaterial, finished, seeThrough, shadowOf, type FinishName, type Moved } from '../body/bone';
import { growSpores, type Spores } from './spores';
import { growEmbryo, type Embryo, type Growing } from '../body/embryo';
import { studioEnvironment } from '../body/studio';
import { closed, former, type Recipe, type Shell } from '../body/shell';

/** A small or touch-first screen is given a coarser shell and a plainer room, so it can keep up. */
export const LITE = typeof window !== 'undefined' && window.matchMedia('(max-width: 720px), (pointer: coarse)').matches;
/** Where the visitor has asked for less motion, nothing moves of its own accord. */
const CALM = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export type Part = 'whole' | 'shell' | 'tissue';

export interface Body {
  recipe: Recipe;
  /** what it was given to look like: its colours, and what its skeleton is made of */
  look: Look;
  group: THREE.Group;
  shell: Shell;
  /** the inner body, of whichever kind it is: chambers that fill, or strands that carry gel */
  tissue: Tissue | null;
  strands: Strands | null;
  soft: Soft | null;
  /** the smaller things that ride on the inner body */
  extras: Extra[];
  /** the kind of inner body it has */
  kind: Inner;
  /** the colour of what it holds: of the soft skin it grew inside, and of whatever it pushes out to move */
  tint: THREE.Color;
  /** what moves inside it, shown under the X-ray */
  flow: Flow;
  /** its heart: the one time that everything soft on it keeps (see src/body/pulse.ts) */
  pulse: Pulse;
  /** grow it from nothing, where it stands: the lattice from its lowest junction outward, then its life inside, then the small things */
  sprout(): void;
  /** true while it is growing so */
  sprouting: boolean;
  /** what it is doing just now as it grows, in words; null once it is grown */
  growth: string | null;
  /** plant something of another body's on its bone, near where it touches others. It starts at nothing; raise `grow` to bring it out */
  graft(e: Element): Extra | null;
  /** how well it is. Above 0 it has taken in something it was short of: its colours deepen and what grows on it grows. Below 0 it has been drained. It wears off */
  vigour: number;
  /** how far something that harms it has spread through it, 0 to 1, from the place it touches others with. That wears off too, more slowly */
  ail: number;
  /** draw its inner body in about its middle, to a part of its size (1 is at rest). Its bone is hard, and does not change */
  breathe(to: number): void;
  /**
   * How full its soft parts are to be: 1 as it is at rest. Below 1 they are withered in toward its middle, and hang small
   * inside the bone; above 1 it is bloated, and stands out through its bone. It gets there over some seconds. The bone
   * does not change: it is hard.
   */
  girth: number;
  /**
   * How far it is dead, 0 to 1. The colour goes out of its soft parts from the place it touches others with, in blotches;
   * they dry; what grows on it dies back; nothing in it loads or blooms. Its bone keeps its form and is bleached, as dead
   * coral is: chalk white, with no sheen on it. It comes on over some seconds.
   */
  dead: number;
  /**
   * How far its soft parts are swollen or shrunk by a reading it answers to while it is shown: 0 where that reading
   * usually stands, 1 at the most it has lately been, -1 at the least. Above 0 a body of chambers stands out through
   * every pore of its wall, and any other kind swells; below 0 it is drawn back inside its bone. Null, as it is unless
   * set: it answers to nothing so, and blooms in its own time.
   */
  swell: number | null;
  /** how far its hairs, vines and threads are out, 0 to 1, where they answer to a reading of their own. Null: each grows by what it always grew by */
  reach: number | null;
  /**
   * What its hairs and arms are being made to do just now, over and above how they sway of themselves: reach out long
   * and straight or draw in tight, point at a place in the room, wave. They take it up in under a second. Set its
   * parts; left alone, it is at rest.
   */
  urge: Urge;
  /**
   * What it is showing in its skin just now, as a squid does: its colour spots opened dark or shut pale, bands of dark
   * passing over it, its warning face, its sheen (see body/signal.ts). Every soft part of it shows it, hairs and arms
   * too; its bone does not. Set its parts; left alone, it shows nothing, and looks as it always did.
   */
  signal: Signal;
  /** how many seconds its fullness takes to follow what it is set to: 5 unless set */
  follow: number;
  /** A shock, as hard as `power` (0..1): its soft parts start out through its bone and fall back within a second or two. An earthquake does this. */
  jolt(power?: number): void;
  /** Begin again as it was before anything happened to it: nothing taken, nothing ailing, alive. (Call `sprout` to grow it anew.) */
  renew(): void;
  /**
   * Something touches it at a point (in its own space), as hard as `power` (0..1). What is soft in it answers there
   * first: it pales and draws in. The answer travels through the body from that point, and passes over some seconds,
   * leaving it flushed a while. A body just touched does not answer again at once. Its bone does not answer at all.
   */
  stir(at: THREE.Vector3, power?: number): void;
  /**
   * It has taken in something of another body's, at the place it touches others with. `colour` is the giver's; `amount`
   * how much came (0..1); `effect` what it does to it: 1 it was short of it, -1 it harms it, 0 neither; `stuff` what it was.
   * The giver's colour comes into it there and spreads, and under black light it glows in that colour as far as it has
   * gone. What it was does its own work besides, on the skeleton most of all: water glazes it, wet and shining; food dyes
   * it deep; a charge lights it; spores eat it clear as glass. Where it harms, the flesh is inflamed and blisters, and the
   * bone is bleached to chalk. All of it wears off, over some minutes.
   */
  take(colour: THREE.Color, amount: number, effect: number, stuff?: Stuff): void;
  /**
   * Make its skeleton ready to go clear (see `take`): from here on it is drawn as a clear one is, after what is inside
   * it. Nothing looks different until spores come. Called before a meeting in which they may, so nothing is made mid-meeting.
   */
  clears(): void;
  /** make ready the blisters it would raise were it harmed (see `take`): none is to be seen until it is. Called as `clears` is */
  blisters(): void;
  /** it has given `amount` (0..1) of what it holds: the colour goes out of it where it gave, for a while */
  spend(amount: number): void;
  /** a place on it a spore is leaving from just now, in its own space, and the spore's colour; null where nothing on it is fruiting */
  spore(out: THREE.Vector3): THREE.Color | null;
  /** called each frame by the stage */
  tick(dt: number, secs: number): void;
  /** tell it how the world stands: whatever grows by a reading grows toward its level */
  feed(levels: Levels): void;
  /** the middle of the body and how far it reaches, in its own space */
  centre: THREE.Vector3;
  radius: number;
  /** how far it reaches from its middle with what it holds out past its skeleton, its sheets: what a camera must take in. Never less than `radius`, which is its skeleton's alone, and is what it bumps with */
  span: number;
  /** Where another body is beside it: a point in the water between the two, and the way to the other, in the room. Its sheets then keep to their own side (see membranes.ts). Null, as it is unless told: it has the room to itself */
  beside(where: Beside | null): void;
  /** change how its sheets move, while it is shown (see membranes.ts). Nothing of it is grown again */
  movesAs(moves: Moves<By>): void;
  /** its sheets as they lie open and at rest, in its own space: what a print of them is made from (see src/export/sheets.ts). None, where it holds none */
  laid(): Laid[];
  /** the place on it a label should point to: its leading port, or where it reaches furthest */
  mark: THREE.Vector3;
  show(part: Part): void;
  dispose(): void;
}

/** A whole body from a recipe: the shell is grown aside, the inner body once the shell is back. */
/** How much of what the wall says stands off it (see `Wall.stands`) may be in a sheet's way, and the cell still count as clear. */
const CLEAR = 12;
/** How far a full moon rouses the sheen under a body's skin, of all the way (see `Signal.sheen`). */
const MOON_SHEEN = 0.35;
/**
 * How far a sheet opens: it is a fan about the way out of its cell, some 65 degrees to either side at its widest (see
 * membranes.ts), so a thing is in its way only where it stands higher off the wall than this much of how far to the
 * side it is (the tangent of 25 degrees).
 */
const OPENS = 0.47;

export async function growBody(recipe: Recipe, inner: boolean | Inner, look: Look = {}): Promise<Body> {
  if (LITE && recipe.res > 176) recipe = { ...recipe, res: 176 };
  const shell = await growShellAside(recipe);
  const group = new THREE.Group();
  const bone = new THREE.Mesh(shell.geometry, boneMaterial(finished(look.bone ?? 'raw', look.surface), { tint: look.boneTint, pick: recipe.seed, closed: closed(recipe) }));
  // (a skeleton that can be seen through is drawn last, over what is inside it)
  let clear = seeThrough(bone);
  bone.castShadow = bone.receiveShadow = true;
  // (its shadow is thrown by as much of it as is grown, so it is never without one and never has one it should not)
  bone.customDepthMaterial = shadowOf(bone.material as THREE.Material);
  group.add(bone);
  const kind: Inner = inner === true ? 'chambers' : inner === false ? 'none' : inner;
  // its skin: the one it was given, or its kind's own; in colours found from its own
  const dress: Dress | undefined = (() => {
    const skin = look.skin ?? OWN_SKIN[kind];
    if (!skin || !(skin in SKINS)) return undefined;
    const main = new THREE.Color(look.tints?.[0] ?? look.core ?? OWN_COLOUR[kind]);
    const second = look.tints?.[2] ?? look.tints?.[1] ?? look.core ?? `#${main.clone().offsetHSL(-0.07, 0, -0.14).getHexString()}`;
    const pale = `#${main.clone().lerp(new THREE.Color(0xfff6ea), 0.72).getHexString()}`;
    const marks = look.marks ?? look.gel ?? pale;
    return { skin, second, vein: marks, pale, glow: look.marks ?? `#${new THREE.Color(marks).offsetHSL(0, 0.4, 0).getHexString()}` };
  })();
  // Its heart (see pulse.ts): made before anything soft is, so that all of it is grown already knowing how late the
  // beat is where it lies. The inner body says where the beat starts.
  const heart = pulse({ centre: shell.geometry.boundingSphere!.center, radius: shell.geometry.boundingSphere!.radius, start: recipe.seed });
  const tissue = kind === 'chambers' ? growTissue(recipe, shell.wall, look.tints?.map(hex), dress, heart, !!look.soft) : null;
  const strands = inner === 'strands' ? growStrands(recipe, shell.wall, look.core ? hex(look.core) : undefined, look.gel ? hex(look.gel) : undefined, dress, heart) : null;
  if (tissue) {
    tissue.mesh.frustumCulled = false;
    group.add(tissue.mesh);
  }
  if (strands) group.add(strands.mesh);
  const tints = look.tints?.map(hex);
  const soft = inner === 'mantle' ? growMantle(recipe, shell.wall, tints && tints.length >= 4 ? tints : [0x7a4fc0, 0x5a3aa8, 0x4fc4b8, 0xf08a4b], new THREE.Vector3(...(look.seam ?? [0.45, 0, 1])), dress, heart)
    : inner === 'core' ? growCore(recipe, shell.wall, tints && tints.length >= 2 ? tints : [0x3d2f8f, 0xbfe6e2], dress, heart)
    : inner === 'ferro' ? growFerro(recipe, shell.wall, tints && tints.length >= 2 ? tints : [0x4a5a8c, 0x9fd0ff], heart) : null;
  if (soft) group.add(soft.mesh);
  const form = former(recipe.form, recipe.seed);
  const b = shell.geometry.boundingSphere!;
  const extras: Extra[] = [], grows: { extra: Extra; by: By }[] = [], onBone = new Set<Extra>(), airy = new Set<Extra>(), tendrils = new Set<Extra>();
  // (what has a least it is out by: a level of nothing is that least, and a level of 1 is all of it)
  const floor = new Map<Extra, number>(), ceiling = new Map<Extra, number>();
  const raised = (x: Extra, level: number) => { const f = floor.get(x) ?? 0, most = Math.max(f, ceiling.get(x) ?? 1); return f + (most - f) * level; };
  // how far each small thing would be grown were the body neither fed nor ailing
  const wants = new Map<Extra, number>();
  const urge = atRest();
  // what it is showing in its skin, as it is asked and as it has got to
  const signal = quiet(), sig = signalled(group, b.center);

  // the bone itself, as somewhere to root things: it does not move, so it is read once
  const bonePos = shell.geometry.getAttribute('position').array as Float32Array, boneNor = shell.geometry.getAttribute('normal').array as Float32Array;
  const boneSpots = (count: number, seed: number, apart: number, under = false, near = false) => {
    const pick = rng(seed), got: number[] = [], n = bonePos.length / 3, apart2 = apart * apart;
    for (let tries = 0; got.length < count && tries < count * 400; tries++) {
      const v = Math.floor(pick() * n), o = v * 3;
      const x = bonePos[o] - b.center.x, y = bonePos[o + 1] - b.center.y, z = bonePos[o + 2] - b.center.z, l = Math.hypot(x, y, z) || 1;
      if (under) {
        // on the underside of a rib, anywhere on the body, so that what is rooted there hangs clear
        if (boneNor[o + 1] > -0.75) continue;
      } else {
        // on the outside of a rib, facing out; and only in the patches where it has taken hold
        if ((boneNor[o] * x + boneNor[o + 1] * y + boneNor[o + 2] * z) / l < 0.72) continue;
        // (a graft keeps to the side it was given on: about the place the body touches others with)
        if (near ? (x * toMark.x + y * toMark.y + z * toMark.z) / l < 0.62 : noise3(x * 2.1 + 13, y * 2.1 + 13, z * 2.1 + 13, seed) < 0.12) continue;
      }
      if (got.some((g) => (bonePos[g * 3] - bonePos[o]) ** 2 + (bonePos[g * 3 + 1] - bonePos[o + 1]) ** 2 + (bonePos[g * 3 + 2] - bonePos[o + 2]) ** 2 < apart2)) continue;
      got.push(v);
    }
    return got;
  };
  // cells a vine must keep out of: the ports and the open end belong to the inner body, and a veiled cell is closed
  const size = new Map<number, number>(), veiled = new Set(shell.wall.veiled ?? []);
  shell.wall.group.forEach((g) => size.set(g, (size.get(g) ?? 0) + 1));
  const barred = (i: number) => (size.get(shell.wall.group[i]) ?? 1) > 1 || veiled.has(i);

  // Where its membranes may leave it (see membranes.ts): each through the middle of an open cell of the wall, rooted
  // in the nearest of its soft skin, and turned the way it has most room. A place is the better the less stands in the
  // space a sheet would open into; and each sheet has a part of the wall to itself, so they stand all round it.
  // A sheet keeps its cell, and the way it lies, while anything else about the body is changed a little. Four things
  // see to that.
  // What stands in its way is measured as for a sheet as long as the body is wide, whatever length is asked: so its
  // sheets stay where they are as they are made longer.
  // It is measured on the wall's own account of what stands off it (`Wall.stands`: its fans, horns and threads, and
  // for a quarter as much its own ribs, without its spines or its fine work), only within the fan a sheet opens into,
  // and in steps that each double the last: so a spine, a row of pearls, a little more of a fan or a body drawn out a
  // little moves none of them, and a fan stood where a sheet was does.
  // Each cell has lots of its own, by its number: so a cell closed with a veil gives up its sheet and no other's.
  // And the parts of the wall are laid out on its own layout of cells, which is the same whatever shape the body is
  // drawn into, and each sheet chooses within its own: so what becomes of one sheet's cell moves no other sheet.
  type Through = Extract<Seat, { root: number }>;
  const seated = (skin: Skin, count: number, seed: number): Through[] => {
    const sp = skin.pos, n = sp.length / 3, sites = shell.wall.sites, st = shell.wall.stands ?? new Float32Array(0);
    // (the cells it may come through: the open ones. Those of a port are the inner body's, and count as two steps fuller than they are)
    const open = sites.map((_, i) => i).filter((i) => !veiled.has(i));
    const ways = open.length >= 6 ? open.map((i) => ({ i, w: sites[i], port: barred(i) })) : Array.from({ length: 48 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 48, c = Math.sqrt(1 - y * y), a = i * 2.399963; return { i, w: new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c), port: false }; });
    const at = new THREE.Vector3(), q = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), W = new THREE.Vector3();
    const far2 = 1.15 ** 2, slab = 0.22;
    // (clear; and then four steps, each twice as full as the one before)
    const full = (hits: number) => (hits < CLEAR ? 0 : Math.min(4, 1 + Math.floor(Math.log2(hits / CLEAR))));
    const found: { w: THREE.Vector3; at: THREE.Vector3; out: THREE.Vector3; side: THREE.Vector3; busy: number; k: number }[] = [];
    for (const { i, w, port } of ways) {
      const own = rng(seed + (i + 1) * 7919);
      form.place(w, 1, recipe.rib * 1.5, at);
      const out = at.clone().sub(form.place(w, 0.88, 0, q)).normalize();
      // what stands out past the wall here, within reach
      const near: number[] = [];
      for (let v = 0; v < st.length; v += 4) {
        const x = st[v] - at.x, y = st[v + 1] - at.y, z = st[v + 2] - at.z;
        const up = x * out.x + y * out.y + z * out.z;
        if (up > 0.04 && x * x + y * y + z * z < far2) near.push(x, y, z, st[v + 3], up);
      }
      // the way it lies: of eight ways about the way out, the first from its own that has least of that near its plane
      t1.set(0, 1, 0).addScaledVector(out, -out.y);
      if (t1.lengthSq() < 0.01) t1.set(1, 0, 0).addScaledVector(out, -out.x);
      t1.normalize(); t2.crossVectors(out, t1);
      const turn = Math.floor(own() * 8);
      let side = t1.clone(), busy = Infinity;
      for (let a = 0; a < 8; a++) {
        const ang = ((a + turn) % 8) * (Math.PI / 8), S = t1.clone().multiplyScalar(Math.cos(ang)).addScaledVector(t2, Math.sin(ang));
        W.crossVectors(out, S);
        let hits = 0;
        for (let v = 0; v < near.length; v += 5) if (Math.abs(near[v] * W.x + near[v + 1] * W.y + near[v + 2] * W.z) < slab && near[v + 4] > OPENS * Math.abs(near[v] * S.x + near[v + 1] * S.y + near[v + 2] * S.z)) hits += near[v + 3];
        const c = full(hits);
        if (c < busy) { busy = c; side = S; }
      }
      // (it spreads to one side of that way or the other, by its own chance)
      if (own() < 0.5) side.negate();
      found.push({ w, at: at.clone(), out, side, busy: busy + (port ? 2 : 0), k: own() });
    }
    // Its parts: as many ways out from the body's middle as there are sheets, set evenly round it (as seeds are in a
    // seed head) and turned by its own chance; a cell belongs to the way it lies nearest. A sheet leaves by the
    // clearest cell of its part: of cells as clear as one another, one near the middle of the part before one near
    // its edge (so two sheets are never side by side), and then by the cell's own lot. Only a part with no open cell
    // left sends its sheet into another's.
    const spin = rng(seed + 3), u1 = spin(), u2 = spin() * Math.PI * 2, u3 = spin() * Math.PI * 2;
    const turned = new THREE.Quaternion(Math.sqrt(1 - u1) * Math.sin(u2), Math.sqrt(1 - u1) * Math.cos(u2), Math.sqrt(u1) * Math.sin(u3), Math.sqrt(u1) * Math.cos(u3));
    const mids = Array.from({ length: count }, (_, j) => { const y = 1 - (2 * j + 1) / count, c = Math.sqrt(Math.max(0, 1 - y * y)), a = j * 2.399963; return new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c).applyQuaternion(turned); });
    let room = Math.PI;
    for (let a = 0; a < count; a++) for (let b = a + 1; b < count; b++) room = Math.min(room, mids[a].angleTo(mids[b]));
    const got: typeof found = [];
    for (let j = 0; j < count; j++) {
      let best: (typeof found)[number] | null = null, least = Infinity;
      for (const f of found) {
        if (got.includes(f)) continue;
        const d = f.w.dot(mids[j]), ang = Math.acos(Math.min(1, Math.max(-1, d)));
        const ring = ang < 0.25 * room ? 0 : ang < 0.4 * room ? 1 : mids.every((m) => f.w.dot(m) <= d + 1e-9) ? 2 : 9;
        const rank = (ring === 9 ? 1000 : 0) + f.busy * 100 + ring * 10 + f.k;
        if (rank < least) { least = rank; best = f; }
      }
      if (best) got.push(best);
    }
    return got.map((f) => {
      let root = 0, best = Infinity;
      for (let v = 0; v < n; v++) { const d = (sp[v * 3] - f.at.x) ** 2 + (sp[v * 3 + 1] - f.at.y) ** 2 + (sp[v * 3 + 2] - f.at.z) ** 2; if (d < best) { best = d; root = v; } }
      return { root, at: f.at, out: f.out, side: f.side };
    });
  };
  // Arms rooted deep in a body have its skeleton to pass. Of the places they might be rooted, these are the ones that
  // look out through its most open cells; and for each, how far it is from there, straight out, to just past the last
  // bone on its way: a body with two walls has both to pass, and an arm let out of the first would be shut in by the
  // second. (Every other point of the bone is looked at: it is found once, as the body is made.)
  const wayOut = (skin: Skin, from: number[], count: number) => {
    const sp = skin.pos, sn = skin.normals(), n = bonePos.length / 3, near2 = (0.18 * b.radius) ** 2, band = 0.12 * b.radius;
    const found = from.map((v) => {
      const px = sp[v * 3], py = sp[v * 3 + 1], pz = sp[v * 3 + 2], l = Math.hypot(sn[v * 3], sn[v * 3 + 1], sn[v * 3 + 2]) || 1;
      const nx = sn[v * 3] / l, ny = sn[v * 3 + 1] / l, nz = sn[v * 3 + 2] / l;
      // the first bone near its way; or, where its way is clear of all of it, the bone that comes nearest
      let depth = Infinity, last = 0, nearest = Infinity, nearestAt = 0;
      for (let i = 0; i < n; i += 2) {
        const o = i * 3, x = bonePos[o] - px, y = bonePos[o + 1] - py, z = bonePos[o + 2] - pz, t = x * nx + y * ny + z * nz;
        if (t <= 0) continue;
        const off = x * x + y * y + z * z - t * t;
        if (off < near2 && t < depth) depth = t;
        if (off < near2 && t > last) last = t;
        if (off < nearest) { nearest = off; nearestAt = t; }
      }
      if (depth === Infinity) depth = last = nearestAt;
      // and how open the wall is where it passes it
      let open = Infinity;
      for (let i = 0; i < n; i += 2) {
        const o = i * 3, x = bonePos[o] - px, y = bonePos[o + 1] - py, z = bonePos[o + 2] - pz, t = x * nx + y * ny + z * nz;
        if (Math.abs(t - depth) > band) continue;
        const off = x * x + y * y + z * z - t * t;
        if (off < open) open = off;
      }
      return { v, depth: last + 0.04 * b.radius, open };
    });
    const best = new Set([...found].sort((x, y) => y.open - x.open).slice(0, count).map((f) => f.v)), chosen = found.filter((f) => best.has(f.v));
    return { spots: chosen.map((f) => f.v), past: chosen.map((f) => f.depth) };
  };
  // What the arms may not pass through: the bone. Its surface points and the way each faces are laid out in a grid of
  // cells, found once and only when an arm first asks. For a point of an arm, the bone's surface near it is taken from
  // its nearest points (each having its say by how little farther it is than the nearest), and where the point is
  // nearer that surface than it may be, on the outside of it or within it, it is moved straight out from it by as much
  // as it is short. So the push comes on and goes off smoothly as an arm moves, and does not hop from one bar to the
  // next; and a point between the bone's own points is found as well as one on them.
  let boneGrid: { cell: number; at: Map<number, number[]>; way: Float32Array } | null = null;
  const near: number[] = [], nearD: number[] = [];
  const keepOff = (p: THREE.Vector3, clear: number) => {
    if (!boneGrid) {
      const cell = 0.05 * b.radius, at = new Map<number, number[]>(), n = bonePos.length / 3;
      for (let v = 0; v < n; v++) {
        const key = (Math.floor(bonePos[v * 3] / cell) + 512) * 1048576 + (Math.floor(bonePos[v * 3 + 1] / cell) + 512) * 1024 + (Math.floor(bonePos[v * 3 + 2] / cell) + 512);
        const list = at.get(key);
        if (list) list.push(v); else at.set(key, [v]);
      }
      const way = new Float32Array(boneNor.length);
      for (let v = 0; v < n; v++) { const o = v * 3, l = Math.hypot(boneNor[o], boneNor[o + 1], boneNor[o + 2]) || 1; way[o] = boneNor[o] / l; way[o + 1] = boneNor[o + 1] / l; way[o + 2] = boneNor[o + 2] / l; }
      boneGrid = { cell, at, way };
    }
    const { cell, at, way } = boneGrid, cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell), cz = Math.floor(p.z / cell);
    near.length = 0; nearD.length = 0;
    let least = Infinity, first = -1;
    const cell2 = cell * cell;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
      const list = at.get((cx + i + 512) * 1048576 + (cy + j + 512) * 1024 + (cz + k + 512));
      if (!list) continue;
      for (const v of list) {
        const o = v * 3, dx = p.x - bonePos[o], dy = p.y - bonePos[o + 1], dz = p.z - bonePos[o + 2], d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > cell2) continue;
        near.push(v); nearD.push(d2);
        if (d2 < least) { least = d2; first = v; }
      }
    }
    // (nothing of the bone near enough to matter)
    if (first < 0) return;
    least = Math.sqrt(least);
    if (least > clear + 0.6 * cell) return;
    const width = 0.3 * clear + 0.15 * cell;
    let x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0, sum = 0;
    for (let q = 0; q < near.length; q++) {
      const e = (Math.sqrt(nearD[q]) - least) / width;
      if (e > 3) continue;
      const w = Math.exp(-e * e), o = near[q] * 3;
      x += bonePos[o] * w; y += bonePos[o + 1] * w; z += bonePos[o + 2] * w;
      nx += way[o] * w; ny += way[o + 1] * w; nz += way[o + 2] * w; sum += w;
    }
    x /= sum; y /= sum; z /= sum;
    let nl = Math.hypot(nx, ny, nz);
    // (deep in a thin bar its two faces have an equal say and face opposite ways: then the nearest alone is believed)
    if (nl < 0.35 * sum) { const o = first * 3; x = bonePos[o]; y = bonePos[o + 1]; z = bonePos[o + 2]; nx = way[o]; ny = way[o + 1]; nz = way[o + 2]; nl = 1; }
    nx /= nl; ny /= nl; nz /= nl;
    const s = (p.x - x) * nx + (p.y - y) * ny + (p.z - z) * nz;
    if (s < clear) p.set(p.x + nx * (clear - s), p.y + ny * (clear - s), p.z + nz * (clear - s));
  };
  // For arms already rooted under the open cells of a wall: how far each is, straight out from its root, to just past
  // the last bone in its way; 0 where nothing is in its way (it is outside the wall already, or there is none).
  const pastOf = (skin: Skin, spots: number[]) => {
    const sp = skin.pos, sn = skin.normals(), n = bonePos.length / 3, near2 = (0.18 * b.radius) ** 2;
    return spots.map((v) => {
      const px = sp[v * 3], py = sp[v * 3 + 1], pz = sp[v * 3 + 2], l = Math.hypot(sn[v * 3], sn[v * 3 + 1], sn[v * 3 + 2]) || 1;
      const nx = sn[v * 3] / l, ny = sn[v * 3 + 1] / l, nz = sn[v * 3 + 2] / l;
      let depth = 0;
      for (let i = 0; i < n; i += 2) {
        const o = i * 3, x = bonePos[o] - px, y = bonePos[o + 1] - py, z = bonePos[o + 2] - pz, t = x * nx + y * ny + z * nz;
        if (t <= depth || t > 0.9 * b.radius) continue;
        if (x * x + y * y + z * z - t * t < near2) depth = t;
      }
      return depth === 0 ? 0 : depth + 0.04 * b.radius;
    });
  };
  // its membranes: they are held curled by damp air (see `feed`)
  const sheets: ReturnType<typeof growMembranes>[] = [];
  // (sheets held out in water, and the reading of its sea each moves by: see `Membranes.water`)
  const afloat = new Map<ReturnType<typeof growMembranes>, By>(), wet = (by?: By) => by === 'swell' || by === 'tide';
  // its arms, and the reading each grows by: they sway in the swell (see `feed`)
  const armed: { arms: ReturnType<typeof growArms>; by?: By }[] = [];
  // how much of the moon is lit, as it was last told: the sheen under its skin is roused that far (see `tick`)
  let moonlit = 0;
  const showing = quiet();

  const toMark = new THREE.Vector3(0, 0, 1);
  // the fungi on its bone, as places spores leave from
  const fruiting: { spots: number[]; colour: THREE.Color; extra: Extra | null }[] = [];
  const plant = (e: Element, i: number, near = false): Extra | null => {
    // (what grows on top of a body is kept in its recipe, and not grown while it is hidden: see src/shown.ts)
    if (!grown(e)) return null;
    const seed = recipe.seed * 31 + i * 7 + 5;
    let extra: Extra | null = null;
    if (e.kind === 'mist') {
      extra = growMist((d, s, out) => form.place(d, s, 0, out), e.size, hex(e.colour), LITE ? Math.round(e.count / 2) : e.count, seed);
    } else if (e.kind === 'drape') {
      const spots = boneSpots(e.count, seed, e.size * 0.12, true);
      if (spots.length > 0) extra = growCilia({ pos: bonePos, normals: () => boneNor }, spots, hex(e.colour), e.size, seed, { tip: e.tip ? hex(e.tip) : undefined, thick: e.thick ?? 0.03, hang: 1, heart, urge });
    } else if (e.kind === 'membranes') {
      const skin = tissue?.skin ?? strands?.skin ?? soft?.skin ?? null;
      tissue?.step(0, 0);
      // they are hung along the rims of its crests, where its build has crests (`on: 'edge'`), and any more than those are
      // let out through the wall. (Fans stood on a net by hand carry none: its sheets keep to the cells they came out of)
      const vecs = (f: number[]) => { const out: THREE.Vector3[] = []; for (let i = 0; i < f.length; i += 3) out.push(new THREE.Vector3(f[i], f[i + 1], f[i + 2])); return out; };
      const seats: Seat[] = (e.on === 'edge' ? shell.wall.margins ?? [] : []).filter((m) => m.at.length >= 6).slice(0, e.count).map((m) => ({ rim: vecs(m.at), ways: vecs(m.way), face: new THREE.Vector3(...m.face), deep: 0.17 * m.long }));
      if (skin && seats.length < e.count) seats.push(...seated(skin, e.count - seats.length, seed));
      if (seats.length > 0) { const made = growMembranes(skin, seats, seed, { colour: hex(e.colour), tip: hex(e.tip ?? e.colour), length: e.size, slack: e.slack, pores: e.pores, rows: e.rows, bead: e.band ? hex(e.band) : undefined, lite: LITE, water: wet(e.by), rays: e.rays, moves: CALM ? {} : e.moves, heart, urge }); sheets.push(made); if (wet(e.by)) afloat.set(made, e.by!); extra = made; }
    } else if (e.kind === 'vines') {
      const pick = rng(seed), routes: THREE.Vector3[][] = [];
      const second = shell.wall.depth > 0 ? { cells: shell.wall.inner, depth: shell.wall.depth } : null;
      // rooted in the core where there is one, and under the wall where not
      const depth = soft?.kind === 'core' ? shell.wall.depth * 0.3 : second ? second.depth * 0.8 : 0.6;
      for (let k = 0, tries = 0; k < e.count && tries < e.count * 12; tries++) {
        const y = pick() * 1.7 - 0.85, a = pick() * Math.PI * 2, c = Math.sqrt(1 - y * y);
        const route = weave(form, shell.wall.sites, barred, new THREE.Vector3(Math.cos(a) * c, y, Math.sin(a) * c), depth, 3 + Math.floor(pick() * 5), seed + tries * 13, second);
        if (route.length < 4) continue;
        routes.push(route);
        k++;
      }
      // (the fourth point of a route is the first that lies over a rib: see `weave`)
      if (routes.length > 0) extra = growVines(routes, hex(e.colour), hex(e.tip ?? e.colour), e.size, seed, routes.map(() => 3), heart);
    } else {
      let skin = null, spots: number[] = [], wave: number[] | undefined;
      if (e.on === 'shell') {
        skin = { pos: bonePos, normals: () => boneNor };
        spots = boneSpots(e.count, seed, e.size * 0.7, false, near);
        if (e.kind === 'fungus') fruiting.push({ spots, colour: new THREE.Color(e.colour), extra: null });
      } else if (tissue && (e.on === 'creases' || e.on === 'crowns')) {
        tissue.step(0, 0);
        skin = tissue.skin;
        // (an arm leaves the body, and so starts under an open cell: a veiled one is closed)
        spots = tissue.spots(e.on, e.count, seed, e.kind === 'arms' ? 0.34 : e.kind === 'nuclei' || e.kind === 'suckers' ? e.size * 2.4 : e.kind === 'fungus' ? e.size * 0.8 : e.size * (e.bead ? 0.5 : 0.22), e.kind === 'arms');
      } else if (strands && (e.on === 'nodes' || e.on === 'core')) {
        skin = strands.skin;
        spots = strands.spots(e.on, e.count, seed);
      } else if (soft && (e.on === 'edge' || e.on === 'sheet' || e.on === 'core')) {
        skin = soft.skin;
        spots = soft.spots(e.on, e.count, seed);
        if (e.on === 'edge') wave = spots.map((v) => soft.phase(v));
      }
      if (!skin || spots.length === 0) return null;
      if (e.kind === 'arms') {
        let past: number[] | undefined;
        if (e.past && soft && e.on === 'core') { soft.step(0, 0); const out = wayOut(skin, soft.spots('core', e.count * 4, seed), spots.length); spots = out.spots; past = out.past; }
        else past = pastOf(skin, spots);
        const arms = growArms(skin, spots, seed, { kind: e.arm ?? 'club', colour: hex(e.colour), tip: hex(e.tip ?? e.colour), length: e.size, thick: e.thick ?? e.size * 0.08, wave, past, keep: keepOff, cups: LITE ? 20 : 44, heart, urge });
        armed.push({ arms, by: e.by }); extra = arms;
      }
      else extra = e.kind === 'nuclei' ? growNuclei(skin, spots, hex(e.colour), e.size, seed, heart)
        : e.kind === 'fungus' ? growFungus(skin, spots, hex(e.colour), e.size, seed, e.form, heart)
        : e.kind === 'suckers' ? growSuckers(skin, spots, hex(e.colour), e.size, seed, e.tip ? hex(e.tip) : undefined, heart)
        : growCilia(skin, spots, hex(e.colour), e.size, seed, { tip: e.tip ? hex(e.tip) : undefined, thick: e.thick, wave, band: e.band ? hex(e.band) : undefined, bead: e.bead, ringed: e.ringed, heart, urge });
    }
    if (!extra) return null;
    if (e.kind === 'fungus' && e.on === 'shell') fruiting[fruiting.length - 1].extra = extra;
    wants.set(extra, e.kind === 'mist' ? extra.grow : e.most !== undefined ? Math.min(1, Math.max(0, e.most)) : 1);
    if (e.by) grows.push({ extra, by: e.by });
    if (e.kind === 'cilia' || e.kind === 'vines' || e.kind === 'drape' || e.kind === 'arms' || e.kind === 'membranes') tendrils.add(extra);
    if (e.least) floor.set(extra, Math.min(1, Math.max(0, e.least)));
    if (e.most !== undefined) ceiling.set(extra, Math.min(1, Math.max(0, e.most)));
    if (e.on === 'shell' || e.on === 'air') onBone.add(extra);
    // what hangs in the air about a clear skeleton is drawn after it, so the skeleton still stands in front of what is behind it
    // (and so is a membrane, which stands outside it)
    if (e.on === 'air' || e.kind === 'membranes') { airy.add(extra); if (clear) extra.mesh.renderOrder = 12; }
    extras.push(extra);
    group.add(extra.mesh);
    return extra;
  };
  (look.elements ?? []).forEach((e, i) => plant(e, i));
  // The last touch, as every material of the body is told of it: one place and one time for all of them, so the
  // answer runs through tissue, hairs and beads alike. What is rooted in the bone is mineral's guest, and does not answer.
  const stirred = new THREE.Vector4(0, 0, 0, -1), stirHow = new THREE.Vector2(0, b.radius);
  // What it holds of another body, and has given of itself (see `Body.take`): how much of each there is, and how much is shown
  // (which follows, over a few seconds: nothing comes into a body in a single frame). Every material shares it, bone and all.
  const gotAt = new THREE.Vector4(0, 0, 0, 0), gotHow = new THREE.Vector4(0, 0, 0, b.radius), gotDid = new THREE.Vector4(0, 0, 0, 0), gotCol = new THREE.Color(0xffffff);
  // (how much has come in all told, which is how far it has gone; then each thing it has done; and how long each lasts, in seconds)
  // how full its soft parts are, and how far it is dead, as they are shown (see `Body.girth` and `Body.dead`)
  let girth = 1, gone = 0;
  // a shock: how far it has started out, and how far it is still to (see `Body.jolt`)
  let kick = 0, kickTo = 0;
  const deadAt = new THREE.Vector4(0, 0, 0, 0);
  const GOT = ['dose', 'stain', 'boil', 'spent', 'gloss', 'clear', 'glow', 'bleach'] as const;
  const LASTS = { dose: 300, stain: 260, boil: 110, spent: 140, gloss: 170, clear: 240, glow: 150, bleach: 280 };
  const got = { dose: 0, stain: 0, boil: 0, spent: 0, gloss: 0, clear: 0, glow: 0, bleach: 0 }, shown = { ...got };
  let gotAny = false;
  // the blisters that stand on its bone where it is harmed, about the place it touches others with: made when first they may be wanted
  let boils: ReturnType<typeof growBoils> | null = null;
  const told = () => {
    group.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined, u = m?.userData?.light;
      if (u?.uStir) { u.uStir.value = stirred; u.uStirB.value = stirHow; }
      // (a blister is itself what was done to the body: nothing more is done to it)
      if (u?.uGot && !m!.userData.plain) { u.uGot.value = gotAt; u.uGotB.value = gotHow; u.uGotC.value = gotDid; u.uGotCol.value = gotCol; }
      if (u?.uDead) u.uDead.value = deadAt;
      if (u?.uPulse) { u.uPulse.value = heart.uniforms.way; u.uPulseB.value = heart.uniforms.mid; u.uPulseC.value = heart.uniforms.now; }
      if (u?.uSig) { u.uSig.value = sig.uniforms.a; u.uSigB.value = sig.uniforms.b; u.uSigC.value = sig.uniforms.c; }
    });
    // (nor does the blood come up in it: it sways in the body's time, and keeps its own colour)
    for (const x of onBone) x.mesh.traverse((o) => { const u = ((o as THREE.Mesh).material as THREE.Material | undefined)?.userData?.light; if (u?.uStirK) { u.uStirK.value = 0; u.uPulseK.value = 0; u.uSigK.value = 0; } });
  };
  told();
  // its second state, where it has one: now and then it blooms, by how damp the air is, holds so, and lets go
  let bloomIn = 9 + (recipe.seed % 13), bloomFor = 0, dampNow = 0.5;
  const mark = new THREE.Vector3(), d = new THREE.Vector3(), p = new THREE.Vector3();
  if (tissue && tissue.chambers.length > 0) {
    form.place(tissue.chambers[0].dir, 1, 0.05, mark);
  } else if (strands) {
    form.place(strands.way(0, d), 1, 0.05, mark);
  } else if (soft?.kind === 'mantle' && recipe.form.open > 0) {
    // its lip, where it stands out of the open end
    form.place(d.set(0.3, 0.95, 0.1).normalize(), 0.75, 0, mark);
  } else {
    // no port to point at: the place the wall stands furthest out, among the directions toward the viewer's side
    let far = 0;
    for (let i = 0; i < 600; i++) {
      const y = 1 - (2 * (i + 0.5)) / 600, c = Math.sqrt(1 - y * y), a = i * 2.399963;
      d.set(Math.cos(a) * c, y, Math.sin(a) * c);
      const l = form.place(d, 1, 0, p).length();
      if (l > far) { far = l; mark.copy(p); }
    }
  }
  toMark.copy(mark).sub(b.center).normalize();
  const flow = growFlow(form.place, shell.wall.sites, b.center.clone(), recipe.seed, LITE ? 240 : 520);
  group.add(flow.mesh);

  // Growing (see embryo.ts). A bead of soft skin swells into the form; the ribs rise under it;
  // the skin draws back onto them and is gone; they harden. Its life swells inside meanwhile,
  // and is seen as the skin opens. The small things come out last.
  const SWELLED = 3, RISE = 1.7, BONE = 8.2, LIFE = 3, SMALL = 8.4, DONE = 11;
  const growU = (bone.material as THREE.Material).userData.grow as { value: number };
  const growing = (bone.material as THREE.Material).userData.growing as Growing;
  growing.mid.value.set(b.center.x, b.center.y, b.center.z, (recipe.seed % 89) * 0.71);
  {
    // the skin is the colour of what the body holds: never so dark, or so grey, that it does not read as living
    const c = new THREE.Color(look.blob ?? look.tints?.[0] ?? look.core ?? look.gel ?? OWN_COLOUR[kind]), hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    growing.colour.value.setHSL(hsl.h, Math.max(0.45, hsl.s), Math.min(0.68, Math.max(0.5, hsl.l)));
  }
  let embryo: Embryo | null = null;
  const born = () => { if (embryo) { group.remove(embryo.mesh); embryo.dispose(); embryo = null; } growing.soft.value.set(1, 0, 0.7, 0); };
  const inners = [tissue?.mesh, strands?.mesh, soft?.mesh].filter((m): m is THREE.Mesh => !!m);
  let age = -1, part: Part = 'whole';
  /** how far grown the inner body is (0..1), and how far drawn in it is just now (1 is at rest) */
  let full = 1, breath = 1;
  /**
   * The inner body and what rides on it, at a part of their size, about the body's middle. The
   * bone is never scaled: it is hard. Until the small things are due they are kept with the
   * inner body, a thousandth of their size at the middle, where nothing can be seen of them:
   * so everything on the body has been drawn before it is first seen, and nothing appears in a
   * single frame at a size it was left at.
   */
  // (a body wound round on itself has nothing at its middle: what is inside it is drawn in along its own form instead, and stays in its tube)
  const wound = !!recipe.form.coil && !strands;
  const sized = (s = full) => {
    full = s;
    const small = age >= 0 && age <= SMALL, to = wound ? 1 : Math.max(1e-3, s * breath * girth * (1 + kick));
    if (wound) { const z = Math.max(0.02, s * breath * girth * (1 + kick)); if (tissue) tissue.size = z; if (soft) soft.size = z; }
    for (const m of inners) put(m, to);
    for (const x of extras) put(x.mesh, small ? 1e-3 : onBone.has(x) ? 1 : to);
  };
  const put = (m: THREE.Object3D, s: number) => { m.scale.setScalar(s); m.position.copy(b.center).multiplyScalar(1 - s); };
  const seen = () => {
    bone.visible = part !== 'tissue';
    if (embryo) embryo.mesh.visible = bone.visible;
    // (a clear skeleton's own depth grows with it, and is never drawn under the X-ray)
    for (const c of bone.children) c.visible = LIGHT.mode !== 'xray';
    for (const m of inners) m.visible = part !== 'shell';
    // what is rooted in the bone is shown with the bone, and with nothing else
    for (const x of extras) x.mesh.visible = onBone.has(x) ? part === 'whole' : part !== 'shell';
    if (boils) boils.mesh.visible = part === 'whole';
  };
  const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

  // how it is, as it is shown: it comes on and wears off slowly
  let ailing = 0, fed = 0;
  const lamps = () => {
    const us: { uAil: { value: THREE.Vector4 }; uVig: { value: number } }[] = [];
    group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m?.userData?.light?.uAil) us.push(m.userData.light); });
    return us;
  };
  const self: Body = {
    kind, flow, pulse: heart, tint: growing.colour.value, sprouting: false, growth: null, vigour: 0, ail: 0, girth: 1, dead: 0, swell: null, reach: null, urge, signal, follow: 5,
    jolt(power = 1) { if (age < 0 && gone < 0.5) { kickTo = Math.max(kickTo, 0.26 * Math.min(1, Math.max(0, power))); tissue?.press(0.6 + 0.4 * power); soft?.stroke(0.5 + 0.5 * power); heart.race(0.5 * power); } },
    renew() {
      self.vigour = self.ail = self.dead = 0; self.girth = 1; kick = kickTo = 0;
      ailing = fed = gone = 0; girth = 1;
      deadAt.w = 0;
      for (const k of GOT) got[k] = shown[k] = 0;
      gotHow.set(0, 0, 0, b.radius); gotDid.set(0, 0, 0, 0); gotAny = false;
      if (boils) boils.grow = 0;
      for (const u of lamps()) { u.uAil.value.set(mark.x, mark.y, mark.z, 0); u.uVig.value = 0; }
      for (const x of extras) x.grow = Math.min(1, Math.max(0.05, wants.get(x) ?? 1));
      sized();
    },
    sprout() {
      age = 0;
      self.sprouting = true;
      growU.value = 0;
      growing.soft.value.set(0, 0.006 * b.radius, 0.7, 0);
      if (!embryo) { embryo = growEmbryo(form.place, shell.geometry, growing, LITE ? 5 : 6); group.add(embryo.mesh); }
      for (const x of extras) x.from(0);
      sized(0);
      seen();
    },
    graft(e) {
      const x = plant({ ...e, on: 'shell', by: undefined }, 100 + extras.length, true);
      // (it is set at nothing before it is ever drawn)
      if (x) { x.from(0); x.grow = 0; x.step(0, 0); sized(); seen(); told(); }
      return x;
    },
    stir(at, power = 1) {
      if (age >= 0 || CALM || (stirred.w >= 0 && stirred.w < 2.4)) return;
      stirred.set(at.x, at.y, at.z, 0);
      stirHow.x = power;
      tissue?.flinch(at, power, b.radius);
      soft?.stroke(0.85 * power);
      strands?.flinch(power);
      // (and its heart goes faster for a while)
      heart.race(0.7 * power);
      // (a body in bloom shuts; and it is a while before it opens again)
      bloomFor = 0; bloomIn = Math.max(bloomIn, 9);
    },
    take(colour, amount, effect, stuff) {
      const more = (k: keyof typeof got, by: number) => { got[k] = Math.min(1, got[k] + amount * by); };
      // (a second giver's colour is mixed into the first's, by how much of each it holds)
      if (got.dose < 0.02) gotCol.copy(colour); else gotCol.lerp(colour, Math.min(1, amount / (got.dose + amount)));
      more('dose', 1.7);
      // (what harms it does not colour it so much as burn it)
      more('stain', effect < 0 ? 0.7 : stuff === 'food' ? 3.4 : 1.5);
      if (stuff === 'water') more('gloss', 4);
      if (stuff === 'charge') more('glow', 4);
      if (stuff === 'spores') { self.clears(); more('clear', 4); }
      if (effect < 0) { self.blisters(); boils?.tint(gotCol); more('boil', 3.2); more('bleach', 3.6); }
    },
    blisters() {
      if (boils) return;
      const spots = boneSpots(LITE ? 40 : 70, recipe.seed * 17 + 3, b.radius * 0.035, false, true);
      if (spots.length === 0) return;
      boils = growBoils({ pos: bonePos, normals: () => boneNor }, spots, b.radius * 0.043, recipe.seed + 11);
      group.add(boils.mesh);
      told();
      seen();
    },
    clears() {
      if (clear) return;
      const mat = bone.material as THREE.MeshPhysicalMaterial;
      // (and it stays so when the X-ray has been on and is turned off again)
      redress(mat, { transparent: true, depthWrite: false });
      mat.userData.clear = 0.01; mat.needsUpdate = true;
      clear = seeThrough(bone);
      for (const x of airy) x.mesh.renderOrder = 12;
      seen();
    },
    spend(amount) { got.spent = Math.min(1, got.spent + amount * 1.3); },
    breathe(to) {
      if (Math.abs(to - breath) < 1e-4) return;
      breath = to;
      if (age < 0) sized();
    },
    spore(out) {
      if (age >= 0 || fruiting.length === 0) return null;
      const f = fruiting[Math.floor(Math.random() * fruiting.length)];
      // (only what is fruiting lets anything go)
      if (!f.extra || f.extra.grow < 0.3 || Math.random() > f.extra.grow || !f.extra.mesh.visible) return null;
      const o = f.spots[Math.floor(Math.random() * f.spots.length)] * 3;
      out.set(bonePos[o] + boneNor[o] * 0.05, bonePos[o + 1] + boneNor[o + 1] * 0.05, bonePos[o + 2] + boneNor[o + 2] * 0.05);
      return f.colour;
    },
    tick(dt, secs) {
      self.vigour *= Math.exp(-dt / 200);
      self.ail *= Math.exp(-dt / 150);
      const a = self.ail < 0.004 ? 0 : self.ail, v = Math.abs(self.vigour) < 0.004 ? 0 : self.vigour;
      // it withers, or swells, or dies, over some seconds: never in one frame
      const was0 = gone, girth0 = girth;
      // (a reading it answers to swells it or draws it in, over what it already is: a body of chambers swells little, and comes out through its pores instead)
      const aim = self.girth * (self.swell === null ? 1 : 1 + (self.swell < 0 ? 0.36 : tissue ? 0.07 : 0.24) * Math.min(1, Math.max(-1, self.swell)));
      girth += (aim - girth) * (1 - Math.exp(-dt / Math.max(0.3, self.follow)));
      gone += (self.dead - gone) * (1 - Math.exp(-dt / 4));
      if (Math.abs(aim - girth) < 0.001) girth = aim;
      // (a shock goes out in a few frames and comes back over a second: fast, but never in one frame)
      const kick0 = kick;
      if (kickTo > 0.002 || kick > 0.002) { kick += (kickTo - kick) * (1 - Math.exp(-dt / 0.07)); kickTo *= Math.exp(-dt / 0.55); } else kick = kickTo = 0;
      if (kick !== kick0 && age < 0) sized();
      if (Math.abs(self.dead - gone) < 0.002) gone = self.dead;
      if (girth !== girth0 && age < 0) sized();
      if (gone !== was0) {
        deadAt.set(mark.x, mark.y, mark.z, gone);
        // (what is dead neither loads nor blooms, and its small things die back to stubs)
        for (const x of extras) x.grow = Math.min(1, Math.max(0.05, (wants.get(x) ?? 1) * (1 - 0.6 * ailing) + 0.3 * fed)) * (1 - 0.92 * gone);
      }
      if (a !== ailing || v !== fed) {
        ailing += (a - ailing) * (1 - Math.exp(-dt / 2.5));
        fed += (v - fed) * (1 - Math.exp(-dt / 2.5));
        if (Math.abs(a - ailing) < 0.002) ailing = a;
        if (Math.abs(v - fed) < 0.002) fed = v;
        for (const u of lamps()) { u.uAil.value.set(mark.x, mark.y, mark.z, ailing * b.radius * 2.4); u.uVig.value = fed; }
        // what grows on it grows by how it is: back when it ails or is drained, on when it is fed
        for (const x of extras) x.grow = Math.min(1, Math.max(0.05, (wants.get(x) ?? 1) * (1 - 0.6 * ailing) + 0.3 * fed)) * (1 - 0.92 * gone);
      }
      if (stirred.w >= 0 && (stirred.w += dt) > 8) stirred.w = -1;
      // what it shows in its skin comes on and goes, each part at its own speed; and none of it in what is dead
      // (and under it all, the moon: the sheen under its skin is roused by as much of the moon as is lit, a little, whatever
      // else it is asked to show. The sheen is light that is not its own, as the moon's is. A third of full at the most:
      // what it shows to a visitor or to another body is always more than what it shows to the moon)
      showing.dark = signal.dark; showing.cloud = signal.cloud; showing.to = signal.to; showing.pace = signal.pace; showing.warn = signal.warn; showing.flicker = signal.flicker;
      showing.sheen = Math.max(signal.sheen, MOON_SHEEN * moonlit);
      sig.step(showing, dt, 1 - gone);
      // Its heart. It beats faster by whatever already sets the pace of the body it is in: rain for a body of chambers,
      // wind for a mantle or a ferrofluid, the moon for a core, how hard its gel is running for one of strands. It beats
      // faster and shallower where it ails; and as it dies it slows, and stops. A body with nothing soft in it has none.
      {
        const quick = tissue ? 0.85 + 0.4 * tissue.pressure : soft ? 0.72 + 0.28 * Math.min(2, soft.pace) : strands ? 0.85 + 0.3 * Math.min(1, Math.abs(strands.flow)) : 1;
        heart.rate = CALM ? 0 : BEAT * quick * (1 + 0.35 * ailing) * (1 - 0.7 * gone);
        heart.depth = CALM || kind === 'none' ? 0 : (1 - 0.3 * ailing) * (1 - gone);
      }
      // what it took wears off, each thing in its own time: a blister first, and last the other's colour goes out of it
      let any = 0;
      // (and whatever a body had taken in goes out of it as it dies: a dead thing holds no one's colour, and nothing on it is wet)
      for (const k of GOT) { got[k] *= Math.exp(-dt / LASTS[k] - (k === 'spent' ? 0 : dt * gone / 2.5)); any += got[k] + shown[k]; }
      if (any > 0.004) {
        // (what is shown follows what is there, over a few seconds: nothing comes into a body in a single frame)
        const f = 1 - Math.exp(-dt / 3.5);
        for (const k of GOT) shown[k] += (got[k] - shown[k]) * f;
        // (it goes further into the body the more of it there is: all through it, when there is all there can be)
        gotAt.set(mark.x, mark.y, mark.z, b.radius * (0.35 + 2.0 * shown.dose));
        gotHow.set(shown.stain, shown.boil, shown.spent, b.radius);
        gotDid.set(shown.gloss, shown.clear, shown.glow, shown.bleach);
        gotAny = true;
        if (boils) boils.grow = shown.boil;
      } else if (gotAny) { for (const k of GOT) got[k] = shown[k] = 0; gotHow.set(0, 0, 0, b.radius); gotDid.set(0, 0, 0, 0); gotAny = false; if (boils) boils.grow = 0; }
      if (boils && part === 'whole' && age < 0) boils.step(dt, secs);
      // blooming: seldom and a little in dry air, often and fully in damp. Not while it grows, nor while it holds a lobe out to another
      if (tissue && self.swell !== null) {
        // (it answers to a reading: it stands out through its pores as far as that reading is above its usual level, and no further)
        tissue.bloom = age >= 0 || tissue.hold > 0 || gone > 0.05 ? 0 : Math.max(0, Math.min(1, self.swell));
      } else if (tissue && !CALM) {
        if (age >= 0 || tissue.hold > 0 || gone > 0.05) { tissue.bloom = 0; bloomFor = 0; bloomIn = Math.max(bloomIn, 6); }
        else if (bloomFor > 0) { if ((bloomFor -= dt) <= 0) { tissue.bloom = 0; bloomIn = 30 - 14 * dampNow + 8 * Math.random(); } }
        else if ((bloomIn -= dt) <= 0) { tissue.bloom = 0.55 + 0.45 * dampNow; bloomFor = 9 + 5 * dampNow + 3 * Math.random(); }
      }
      if (age < 0) return;
      const was = age;
      age += dt;
      growing.soft.value.x = Math.min(1, age / SWELLED);
      self.growth = age < RISE + 0.4 ? 'A bead of soft skin swells into its form' : age < 3.8 ? 'Ribs rise under the skin' : age < 6.9 ? 'The skin draws back onto the ribs' : age < BONE ? 'The ribs thin, and harden to bone' : 'What lives on it comes out';
      growU.value = 2 * Math.min(1, Math.max(0, (age - RISE) / (BONE - RISE)));
      // (the small things are held at nothing until they are due, and are set at nothing in the very frame they come out)
      if (age <= SMALL) for (const x of extras) x.from(0);
      else if (was <= SMALL) for (const x of extras) { x.from(0); x.step(0, secs); }
      sized(smooth((age - LIFE) / (DONE - 1.5 - LIFE)));
      if (was <= BONE && age > BONE) born();
      if (age > DONE) { age = -1; self.sprouting = false; self.growth = null; growU.value = 2; born(); sized(1); }
    },
    recipe, look, group, shell, tissue, strands, soft, extras, mark,
    centre: b.center.clone(),
    radius: b.radius,
    // (its arms are long and thin: it is framed with half of their reach, so that they are seen and it is still large)
    span: Math.max(b.radius, ...sheets.map((m) => m.far(b.center)), ...armed.map((a) => { a.arms.step(0, 0); return b.radius + 0.5 * Math.max(0, a.arms.far(b.center) - b.radius); })),
    beside(where) { for (const m of sheets) m.beside = where; },
    movesAs(moves) { if (!CALM) for (const m of sheets) m.moves = moves; },
    laid: () => sheets.flatMap((m) => m.laid()),
    feed(levels) {
      if (levels.damp !== undefined) { dampNow = levels.damp; for (const m of sheets) m.hold = levels.damp; }
      // The wind of its place is in its sheets: they stream and flutter by this hour's wind. And the swell of its sea is
      // in its arms: they sway by it, or, where no swell is read, by the reading they grow by, if that is water, or the
      // wind, which is what moves water. (Where the visitor has asked for less motion, neither moves them.)
      // (Sheets held out in water have its sea in them and no wind: its swell, or its tide where no swell is read.)
      if (!CALM) for (const m of sheets) { const by = afloat.get(m), level = by ? levels[by] ?? levels.swell ?? levels.tide : levels.wind; if (level !== undefined) m.wind = level; }
      // (and where a maker gave their movement readings of its own, how those stand. One that is not read at its place is left at the middle)
      if (!CALM) for (const m of sheets) for (const k of ['pace', 'sway', 'ripple'] as const) { const by = m.moves[k]?.by; m.told[k] = by && by !== 'always' ? levels[by as By] : undefined; }
      if (!CALM) for (const a of armed) {
        const by = a.by === 'swell' || a.by === 'tide' || a.by === 'flow' || a.by === 'wet' ? levels[a.by] ?? levels.swell : levels.swell ?? (a.by === 'wind' ? levels.wind : undefined);
        if (by !== undefined) a.arms.sway = by;
      }
      if (levels.moon !== undefined) moonlit = Math.min(1, Math.max(0, levels.moon));
      const out = self.reach;
      for (const g of grows) { const at = out !== null && tendrils.has(g.extra) ? undefined : levels[g.by]; if (at !== undefined) { const l = raised(g.extra, at); wants.set(g.extra, l); g.extra.grow = Math.min(1, Math.max(0.05, l * (1 - 0.6 * ailing) + 0.3 * fed)) * (1 - 0.92 * gone); } }
      // (its hairs, vines and threads, where they answer to a reading of their own)
      if (out !== null) for (const x of tendrils) { const l = raised(x, out); wants.set(x, l); x.grow = Math.min(1, Math.max(0.05, l * (1 - 0.6 * ailing) + 0.3 * fed)) * (1 - 0.92 * gone); }
      if (soft?.kind === 'mantle') {
        if (levels.damp !== undefined) soft.hold = levels.damp;
        if (levels.wind !== undefined) soft.pace = 0.5 + 1.8 * levels.wind;
      }
      // a core draws in more often the more of the moon is lit
      if (soft?.kind === 'core' && levels.moon !== undefined) soft.pace = 0.6 + 0.9 * levels.moon;
      // a ferrofluid stands taller the more of the moon is lit, and its spines travel faster in wind
      if (soft?.kind === 'ferro') {
        if (levels.moon !== undefined) soft.hold = 0.15 + 0.85 * levels.moon;
        if (levels.wind !== undefined) soft.pace = 0.6 + 2 * levels.wind;
      }
    },
    show(what) {
      part = what;
      seen();
    },
    dispose() {
      shell.geometry.dispose();
      embryo?.dispose();
      (bone.material as THREE.Material).dispose();
      bone.customDepthMaterial?.dispose();
      clear?.dispose();
      tissue?.dispose();
      strands?.dispose();
      soft?.dispose();
      flow.dispose();
      for (const x of extras) x.dispose();
      boils?.dispose();
    },
  };
  return self;
}

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  renderer: THREE.WebGLRenderer;
  bodies: Body[];
  /** true where the visitor has asked for less motion: nothing turns or is pressed on its own */
  calm: boolean;
  paused: boolean;
  /** how fast the room's time runs: 1 as it is, less to slow everything in it down so that it can be watched */
  pace: number;
  add(body: Body): void;
  remove(body: Body): void;
  /** stand back far enough to hold everything on the stage */
  fit(pad?: number): void;
  /** called every frame the stage is not paused */
  each(fn: (dt: number, secs: number) => void): void;
  /** called after every frame is drawn, paused or not: for labels that follow a body */
  drawn(fn: () => void): void;
  /** the body under a point of the page, if there is one */
  pick(clientX: number, clientY: number): Body | null;
  /** look from one side: `dir` is the way from the middle to the camera; `near` under 1 comes closer than a fit */
  face(dir: THREE.Vector3, near?: number, toward?: THREE.Vector3): void;
  /** put the camera back where the last fit or facing left it */
  home(): void;
  /** where a point of the room falls on the page, in pixels from the canvas's corner */
  onPage(p: THREE.Vector3): { x: number; y: number; shown: boolean };
  /** the picture as it stands, as a PNG */
  still(): string;
  /** turn the lights: the room's own lamps, a black light, or the X-ray. They go down, change in the dark, and come up */
  light(mode: Mode): void;
  /** the light that is on, or being turned to */
  lighting: Mode;
  /** how bright the room is: 1.05 is the gallery by day */
  exposure: number;
  /** a place in the room the lens is kept focused on, wherever it goes. Null, as it is unless set: the middle of what is looked at */
  focus: THREE.Vector3 | null;
  /**
   * How shallow the lens is. 1 as the room is made: what is looked at is sharp, its far side goes soft, and what hangs in
   * the water before and behind it is thrown out of focus into pale discs. 0: everything is sharp from front to back.
   * More than 1 (to 2): a closer lens, with less of the room in focus.
   */
  soft: number;
  /** how much further back than it is made the room can be seen into, in the room's own size: 0 as made. For a body that may go a long way back */
  deep: number;
  dispose(): void;
}

export function createStage(canvas: HTMLCanvasElement, o: { turn?: boolean; ground?: number; motes?: boolean } = {}): Stage {
  // (the picture is drawn aside and smoothed there, so the canvas itself need not be)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  // how fine it is drawn: as fine as the screen, up to twice; brought down a step at a time if the machine cannot keep up (see below)
  const finest = Math.min(LITE ? 1.5 : 2, window.devicePixelRatio);
  let fine = finest;
  renderer.setPixelRatio(fine);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const ground = o.ground ?? 0x0c0c0e;
  const scene = new THREE.Scene();
  // The room is a black void. Behind everything there is only depth: black below and at the
  // edges, the least lift behind the middle of the picture, and far overhead something that
  // moves slowly, as smoke does or the underside of water.
  // (the room's own light is no colour at all: a black void, with only as much moving in it as smoke has)
  const WATER: Record<Mode, [number, number, number]> = {
    room: [0x000000, o.ground === undefined ? 0x050506 : ground, 0x2b2d33], black: [0x010103, 0x05030f, 0x3a2590], xray: [0x000103, 0x020812, 0x1c5488],
  };
  const water = {
    uTime: LIGHT.uTime, uLow: { value: new THREE.Color(WATER.room[0]) }, uMid: { value: new THREE.Color(WATER.room[1]) },
    uHigh: { value: new THREE.Color(WATER.room[2]) }, uAspect: { value: 1 }, uTouch: { value: new THREE.Vector3(0, 0, 0) },
  };
  const backdrop = new THREE.ShaderMaterial({
    uniforms: water, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform float uTime, uAspect; uniform vec3 uLow, uMid, uHigh, uTouch; varying vec2 vUv;
      // light gathered into a moving net, as on the floor of a pool
      float net(vec2 p, float t) {
        vec2 i = p; float c = 1.0;
        for (int n = 0; n < 4; n++) {
          float tt = t * (1.0 - 3.5 / float(n + 1));
          i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
          c += 1.0 / length(vec2(p.x / (sin(i.x + tt) * 200.0), p.y / (cos(i.y + tt) * 200.0)));
        }
        c = 1.17 - pow(c / 4.0, 1.4);
        return pow(abs(c), 8.0);
      }
      void main() {
        vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
        // dark below, and lifted behind the middle of the picture, so a body is seen against depth
        float lift = exp(-dot(p * vec2(0.62, 0.95) - vec2(0.0, 0.06), p * vec2(0.62, 0.95) - vec2(0.0, 0.06)) / 0.2);
        vec3 c = mix(uLow, uMid, smoothstep(-0.6, 0.45, p.y) * 0.7 + 0.75 * lift);
        // the surface, far overhead and seen from under it: nearer at the top of the picture, lost in distance further down
        float h = p.y + 0.22;
        if (h > 0.0) {
          vec2 q = vec2(p.x, 1.0) * (0.55 / h);
          float far = smoothstep(0.0, 0.5, h);
          c += uHigh * (0.035 * far + (0.2 * net(q * 2.2 + 250.0, uTime * 0.22) + 0.07 * net(q * 0.9 + 80.0, uTime * 0.13)) * far * far * far);
        }
        // shafts of it come down from one place above, fanning out, and fade with depth
        float a = (p.x - 0.16) / (1.35 - p.y);
        float s = 0.5 * sin(a * 9.0 + uTime * 0.05) + 0.3 * sin(a * 23.0 - uTime * 0.035 + 1.3) + 0.2 * sin(a * 47.0 + uTime * 0.06);
        float shaft = smoothstep(0.05, 0.95, s * 0.5 + 0.5);
        c += uHigh * 0.085 * shaft * shaft * smoothstep(-0.55, 0.5, p.y) * (0.6 + 0.4 * lift);
        // a little light goes with the pointer
        c += uHigh * 0.07 * uTouch.z * exp(-dot(p - uTouch.xy, p - uTouch.xy) / 0.06);
        // (a grain finer than the eye, so the dark does not fall into bands)
        // (a grain, so the dark does not fall into bands)
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.004;
        gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
      }`,
  });
  // (it is all soft, and slow: so it is worked out at half the picture's size, every other frame, and laid behind the picture enlarged)
  const far = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const sheet = new FullScreenQuad(backdrop);
  scene.background = far.texture;
  const behind = () => { const was = renderer.getRenderTarget(); renderer.setRenderTarget(far); sheet.render(renderer); renderer.setRenderTarget(was); };
  // a reflection map of a dark gallery: soft, directional fill, and highlights that read as a room
  scene.environment = studioEnvironment(renderer);
  // the far side of a body sinks into the dark, so the near ribs read against it
  const dark = new THREE.Fog(WATER.room[1], 1, 10);
  scene.fog = dark;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 60);
  camera.position.set(2.6, 1.1, 3.6);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.autoRotate = (o.turn ?? true) && !calm;
  controls.autoRotateSpeed = 0.5;

  // (lit as a specimen is photographed: little fill, a key from in front, and two lamps behind it for its edges)
  const SKY = 0.22, KEY = 1.8, RIM = 0.9, BACK = 0.55;
  const sky = new THREE.HemisphereLight(0xdfe6ff, 0x2a211a, SKY);
  const key = new THREE.DirectionalLight(0xfff4e6, KEY);
  // the lattice shades itself: ribs cast onto the ribs and the tissue behind them
  key.castShadow = true;
  key.shadow.mapSize.setScalar(LITE ? 1024 : 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.006;
  // (soft at its edge: close to, a hard one shows the grid it is worked out on)
  key.shadow.radius = 2.5;
  const rim = new THREE.DirectionalLight(0x9db4ff, RIM);
  const back = new THREE.DirectionalLight(0xffe6cc, BACK);
  scene.add(sky, key, key.target, rim, rim.target, back, back.target);

  // the shade a rib throws on what lies close behind and beside it
  // (on a fine screen two samples to a point smooth an edge as well as four do on a coarse one)
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { samples: finest > 1.5 ? 2 : 4, type: THREE.HalfFloatType }));
  composer.addPass(new RenderPass(scene, camera));
  const close = new GTAOPass(scene, camera, 1, 1);
  close.updateGtaoMaterial({ radius: 0.14, thickness: 1.2, scale: 1.1, distanceExponent: 1.4 });
  close.blendIntensity = 0.75;
  close.enabled = !LITE;
  composer.addPass(close);
  // the lens it is all seen through: the far side of a body goes soft, the corners fall off, and there is a grain (see lens.ts)
  const lens = new LensPass();
  lens.uniforms.tDepth.value = close.depthTexture;
  composer.addPass(lens);
  // Whatever gives light of its own glows a little into the water round it, and so does a point of light on something wet.
  // A white skeleton in the key's light does not: lit, it is far brighter than paper, and a glow let in so low stands round
  // the whole body as a haze, with nothing of its structure to be seen through it.
  const glow = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.7, 1.7);
  glow.enabled = !LITE;
  composer.addPass(glow);
  if (import.meta.env.DEV) Object.assign(window, { __fx: { glow, close, composer, lens } });
  composer.addPass(new OutputPass());

  // what hangs in the liquid: a few pale specks that rise slowly and sway
  // (uFocus: how far off the lens is focused, and how deep a slab of the room about that is sharp; uBokeh: how many pixels across a speck is thrown, for each part of that distance it is off by)
  const drift = { uTime: { value: 0 }, uSize: { value: 1 }, uFocus: { value: new THREE.Vector2(4, 0.3) }, uBokeh: { value: 0 } };
  let motes: THREE.Points | null = null;
  if (o.motes) {
    const N = LITE ? 90 : 190, at = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      at[i * 3] = (Math.random() * 2 - 1) * 2.4;
      at[i * 3 + 1] = (Math.random() * 2 - 1) * 1.3;
      at[i * 3 + 2] = (Math.random() * 2 - 1) * 2.4;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    motes = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: drift, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aSeed; uniform float uTime; uniform float uSize; uniform vec2 uFocus; uniform float uBokeh; varying float vA; varying float vSoft;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * 0.012 * (0.4 + aSeed) + 1.3, 2.6) - 1.3;
          p += 0.07 * vec3(sin(uTime * 0.21 + aSeed * 31.0), sin(uTime * 0.13 + aSeed * 17.0), cos(uTime * 0.17 + aSeed * 23.0));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float sharp = max(1.0, uSize * (0.4 + aSeed) * (1.0 + 2.2 * step(0.86, fract(aSeed * 3.7))) / -mv.z);
          // A speck where the lens is focused is a point. Before or behind that it is thrown out into a disc, wider the
          // further off it is, and fainter as it is wider: the same light, spread.
          float thrown = min(uBokeh * max(0.0, abs(-mv.z - uFocus.x) - uFocus.y) / max(0.05, -mv.z), 70.0);
          gl_PointSize = sharp + thrown;
          vSoft = thrown / (sharp + thrown);
          // faint at the top and bottom of their rise, so none is seen to appear
          vA = (0.3 + 0.7 * fract(aSeed * 7.3)) * smoothstep(1.3, 0.9, abs(p.y)) * pow(sharp / (sharp + thrown), 1.0);
        }`,
      fragmentShader: `
        varying float vA; varying float vSoft;
        void main() {
          float r = length(gl_PointCoord - 0.5) * 2.0, dot = smoothstep(1.0, 0.0, r);
          // (out of focus it is a flat disc with a soft edge, a little brighter toward its rim, as a lens throws one)
          float disc = smoothstep(1.0, 0.6, r) * (0.85 + 0.15 * smoothstep(0.3, 0.9, r));
          gl_FragColor = vec4(vec3(0.86, 0.9, 1.0), mix(dot * dot, disc, vSoft) * vA * 0.2);
        }`,
    }));
    motes.frustumCulled = false;
    scene.add(motes);
  }

  const bodies: Body[] = [];
  const fns: ((dt: number, secs: number) => void)[] = [];
  const after: (() => void)[] = [];
  const middle = new THREE.Vector3(), v = new THREE.Vector3(), from = new THREE.Vector3(), held = new THREE.Vector3();
  const ray = new THREE.Raycaster(), ball = new THREE.Sphere(), ndc = new THREE.Vector2();
  let reach = 1, fitted = 1;
  const specks = () => { drift.uSize.value = (0.009 * reach * renderer.domElement.height) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))); };

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    // the close shade is soft, and is worked out at half the fineness of the rest
    const px = renderer.getPixelRatio();
    if (px > 1.2) close.setSize(Math.round((w * px) / 2), Math.round((h * px) / 2));
    // the glow is softer still: a quarter of the picture's fineness is all it needs
    glow.setSize(Math.round((w * px) / 2), Math.round((h * px) / 2));
    far.setSize(Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(h / 2)));
    behind();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    water.uAspect.value = w / h;
    specks();
  };
  const watch = new ResizeObserver(size);
  watch.observe(canvas);
  size();

  const sharp = new THREE.Vector3();
  const stage: Stage = {
    scene, camera, controls, renderer, bodies, calm, paused: false, pace: 1,
    add(body) {
      bodies.push(body);
      scene.add(body.group);
      rehearsed = false;
    },
    remove(body) {
      const i = bodies.indexOf(body);
      if (i >= 0) bodies.splice(i, 1);
      scene.remove(body.group);
    },
    fit(pad = 1.12) {
      if (bodies.length === 0) return;
      middle.set(0, 0, 0);
      for (const b of bodies) middle.add(b.group.localToWorld(v.copy(b.centre)));
      middle.divideScalar(bodies.length);
      reach = 0;
      for (const b of bodies) reach = Math.max(reach, b.group.localToWorld(v.copy(b.centre)).distanceTo(middle) + b.span);
      // a wide stage is fitted by its width, a tall one by its height
      const half = THREE.MathUtils.degToRad(camera.fov / 2);
      const narrow = Math.min(half, Math.atan(Math.tan(half) * camera.aspect));
      const away = (reach * pad) / Math.sin(narrow);
      camera.position.sub(controls.target).setLength(away).add(middle);
      controls.target.copy(middle);
      controls.minDistance = away * 0.35;
      controls.maxDistance = away * 2.2;
      key.target.position.copy(middle);
      const sc = key.shadow.camera;
      sc.left = sc.bottom = -reach * 1.1;
      sc.right = sc.top = reach * 1.1;
      sc.near = reach * 0.5;
      sc.far = reach * 9;
      sc.updateProjectionMatrix();
      from.copy(camera.position);
      held.copy(middle);
      fitted = away;
      if (motes) { motes.position.copy(middle); motes.scale.setScalar(reach); }
      specks();
    },
    each(fn) { fns.push(fn); },
    drawn(fn) { after.push(fn); },
    pick(x, y) {
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
      let hit: Body | null = null, near = Infinity;
      for (const b of bodies) {
        ball.set(b.group.localToWorld(v.copy(b.centre)), b.radius * 0.92);
        const at = ray.ray.intersectSphere(ball, v);
        if (at && at.distanceTo(camera.position) < near) { near = at.distanceTo(camera.position); hit = b; }
      }
      return hit;
    },
    face(dir, near = 1, toward) {
      const away = fitted * near;
      controls.target.copy(toward ?? middle);
      camera.position.copy(controls.target).addScaledVector(v.copy(dir).normalize(), away);
      controls.minDistance = Math.min(controls.minDistance, away * 0.5);
      held.copy(controls.target);
      from.copy(camera.position);
    },
    home() {
      camera.position.copy(from);
      controls.target.copy(held);
    },
    onPage(p) {
      v.copy(p).project(camera);
      return { x: (v.x * 0.5 + 0.5) * canvas.clientWidth, y: (-v.y * 0.5 + 0.5) * canvas.clientHeight, shown: v.z < 1 };
    },
    still() {
      composer.render();
      return canvas.toDataURL('image/png');
    },
    lighting: LIGHT.mode,
    exposure: 1.05,
    focus: null,
    soft: 1,
    deep: 0,
    light(mode) { stage.lighting = mode; },
    dispose() {
      renderer.setAnimationLoop(null);
      watch.disconnect();
      for (const b of bodies) b.dispose();
      composer.dispose();
      lens.dispose();
      spores?.dispose();
      far.dispose(); sheet.dispose(); backdrop.dispose();
      renderer.dispose();
    },
  };

  // what each light does to the room
  const violet = new THREE.HemisphereLight(0x7a48ff, 0x0c0420, 0);
  scene.add(violet);
  const lamps = (mode: Mode) => {
    const black = mode === 'black' ? 1 : 0;
    LIGHT.uBlack.value = black;
    key.intensity = KEY * (1 - 0.95 * black);
    rim.intensity = RIM * (1 - 0.85 * black);
    back.intensity = BACK * (1 - 0.95 * black);
    sky.intensity = SKY * (1 - 0.88 * black);
    violet.intensity = 0.55 * black;
    room = 1 - 0.75 * black;
    water.uLow.value.setHex(WATER[mode][0]); water.uMid.value.setHex(WATER[mode][1]); water.uHigh.value.setHex(WATER[mode][2]);
    dark.color.setHex(WATER[mode][1]);
    // (under the black light, and in the X-ray, what glows glows more)
    glow.strength = mode === 'room' ? 0.3 : mode === 'black' ? 0.4 : 0.45;
    glow.threshold = mode === 'room' ? 1.7 : mode === 'black' ? 0.9 : 0.45;
  };
  let dusk = 0, room = 1;
  // Turning to the X-ray must cost nothing at the moment it is turned: so whatever the X-ray alone needs made (the shaders
  // of what is seen only in it, and of anything drawn another way under it) is made beforehand. The lights are turned to
  // the X-ray and back within the one frame, with nothing drawn between: only made ready. It is done when a body is
  // added, while it is still a speck and the page is busy anyway, and once more when the last is grown, for whatever
  // came with the growing. The second time there is seldom anything left to make.
  let rehearsed = false, wasGrowing = false;
  interface Made { isReady(): boolean; getUniforms(): unknown }
  let unasked: Made[] = [];
  // one shader that has never been drawn is finished in a frame, and only once the machine has done building it aside:
  // those already in use cost nothing to ask, and are passed over
  const finish = () => {
    const from = performance.now(), live = renderer.info.programs as unknown as Made[] | null;
    // (one whose material has since been thrown away is no longer there to finish)
    unasked = unasked.filter((p) => live?.includes(p));
    while (unasked.length > 0 && performance.now() - from < 3) {
      const i = unasked.findIndex((p) => p.isReady());
      if (i < 0) return;
      unasked.splice(i, 1)[0].getUniforms();
    }
  };
  const rehearse = () => {
    rehearsed = true;
    if (LIGHT.mode === 'xray') return;
    const was = LIGHT.mode;
    setMode('xray');
    // (made as they will be used: drawn into the picture the room is drawn into, not straight to the screen, which wants other shaders)
    const to = renderer.getRenderTarget();
    renderer.setRenderTarget(composer.readBuffer);
    renderer.compile(scene, camera);
    renderer.setRenderTarget(to);
    setMode(was);
    // (a shader is not finished until it is first asked for, and the asking is what stood the room still: a tenth of a
    // second for each one never yet drawn. So each is asked for beforehand, but not all in the one frame: see `finish`)
    unasked = [...(renderer.info.programs ?? [])] as unknown as Made[];
  };
  // the visitor's pointer is felt in the water: a soft light goes with it over whatever body it is on, and hairs lean from it
  const lamp = new THREE.PointLight(0xffe6cc, 0, 2.4, 1.6);
  scene.add(lamp);
  const at = new THREE.Vector2(9, 9), feel = new THREE.Vector3();
  let over = false, power = 0, on: Body | null = null, pressed = false;
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); over = e.pointerType !== 'touch' || e.buttons !== 0; });
  canvas.addEventListener('pointerdown', (e) => { const r = canvas.getBoundingClientRect(); at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); over = pressed = true; });
  canvas.addEventListener('pointerleave', () => (over = false));
  const touch = (dt: number) => {
    let hit = false, which: Body | null = null;
    if (over && !calm) {
      ray.setFromCamera(at, camera);
      let near = Infinity;
      for (const b of bodies) {
        ball.set(b.group.localToWorld(v.copy(b.centre)), b.radius * 0.9 * b.group.scale.x);
        const p = ray.ray.intersectSphere(ball, v);
        if (p && p.distanceTo(camera.position) < near) { near = p.distanceTo(camera.position); feel.copy(p); hit = true; which = b; }
      }
    }
    // a body feels the pointer come onto it, and feels it pressed: that is a touch, and it answers (see `Body.stir`)
    if (which && (which !== on || pressed)) which.stir(which.group.worldToLocal(v.copy(feel)), pressed ? 1 : 0.8);
    on = which; pressed = false;
    power += ((hit ? 1 : 0) - power) * (1 - Math.exp(-dt / (hit ? 0.25 : 0.7)));
    if (hit) TOUCH.at.lerp(feel, 1 - Math.exp(-dt / 0.08));
    TOUCH.power = power;
    lamp.position.copy(TOUCH.at).addScaledVector(v.copy(camera.position).sub(TOUCH.at).normalize(), 0.25);
    lamp.intensity = 1.6 * power * (LIGHT.mode === 'room' ? 1 : 0.35);
    water.uTouch.value.set(at.x * 0.5 * water.uAspect.value, at.y * 0.5, over ? 1 : 0);
  };
  if (LIGHT.mode !== 'room') lamps(LIGHT.mode);

  let last = performance.now(), secs = 0, frame = 0, shade = 1;
  // How fast each body is going, and what its fungi let go of as it goes (see spores.ts).
  const was = new Map<Body, { at: THREE.Vector3; due: number }>(), now = new THREE.Vector3(), leaves = new THREE.Vector3(), way = new THREE.Vector3();
  let spores: Spores | null = null, under = 0;
  const shedding = (dt: number, secs: number) => {
    under = Math.max(0, under - dt);
    for (const b of bodies) {
      let w = was.get(b);
      b.group.getWorldPosition(now);
      if (!w) { was.set(b, w = { at: now.clone(), due: 0 }); continue; }
      const speed = dt > 0 ? w.at.distanceTo(now) / dt : 0;
      w.at.copy(now);
      if (speed > 0.012) under = 0.3;
      if (calm || b.sprouting) continue;
      // a few as it stands; many as it goes
      w.due += dt * (LITE ? 0.5 : 1) * (1.6 + 110 * Math.min(0.6, speed));
      for (; w.due >= 1; w.due--) {
        const colour = b.spore(leaves);
        if (!colour) continue;
        spores ??= growSpores(scene, LITE ? 320 : 700);
        leaves.applyMatrix4(b.group.matrixWorld);
        // out from the body, a little, and then it is left where it was let go
        way.copy(leaves).sub(now).normalize().multiplyScalar(0.03 + 0.05 * Math.random());
        way.x += (Math.random() - 0.5) * 0.04; way.y += (Math.random() - 0.5) * 0.04; way.z += (Math.random() - 0.5) * 0.04;
        spores.shed(leaves, way, colour);
      }
    }
    if (was.size > bodies.length) for (const k of was.keys()) if (!bodies.includes(k)) was.delete(k);
    spores?.step(dt, secs, renderer.domElement.height, camera.fov);
  };
  // keeping up: the time frames are taking is watched, and where it is too long the picture is
  // drawn a step coarser. It is never made finer again than it has once failed at.
  let took = 0, counted = 0, settled = 0;
  renderer.shadowMap.autoUpdate = false;
  renderer.setAnimationLoop(() => {
    const now = performance.now(), real = (now - last) / 1000, dt = Math.min(0.05, real) * stage.pace;
    last = now;
    frame++;
    // (shadows are thrown afresh every other frame, and every frame while a body is growing or under way: a shadow
    // a frame behind the body that throws it shivers)
    if (frame % 2 === 0 || under > 0 || bodies.some((b) => b.sprouting)) renderer.shadowMap.needsUpdate = true;
    if (real < 0.25 && !document.hidden) {
      took += real; counted++;
      if (counted >= 45) {
        const each = took / counted;
        took = counted = 0;
        settled++;
        // (the first second or two after anything is made is spent compiling, and is not counted)
        if (settled > 2 && each > 1 / 42 && fine > 1 && !bodies.some((b) => b.sprouting)) {
          fine = Math.max(1, fine - 0.25);
          renderer.setPixelRatio(fine);
          size();
          settled = 0;
        }
      }
    }
    if (!stage.paused) {
      secs += dt;
      drift.uTime.value = secs;
      for (const b of bodies) {
        b.pulse.step(dt);
        if (b.tissue?.mesh.visible) b.tissue.step(dt, secs);
        if (b.strands?.mesh.visible) b.strands.step(dt, secs);
        if (b.soft?.mesh.visible) b.soft.step(dt, secs);
        for (const x of b.extras) if (x.mesh.visible) x.step(dt, secs);
        b.tick(dt, secs);
        b.flow.step(dt, secs);
      }
      shedding(dt, secs);
      for (const fn of fns) fn(dt, secs);
    }
    LIGHT.uTime.value = secs;
    touch(dt);
    { const growing = bodies.some((b) => b.sprouting); if (wasGrowing && !growing) rehearsed = false; wasGrowing = growing; }
    if (!rehearsed && frame > 8 && bodies.length > 0 && stage.lighting === LIGHT.mode) rehearse();
    else if (unasked.length > 0) finish();
    // the lights are turned in the dark: down, changed, and up again
    if (stage.lighting !== LIGHT.mode) {
      dusk = Math.min(1, dusk + Math.min(0.05, real) / 0.2);
      if (dusk >= 1) { setMode(stage.lighting); lamps(stage.lighting); }
    } else if (dusk > 0) dusk = Math.max(0, dusk - Math.min(0.05, real) / 0.5);
    renderer.toneMappingExposure = stage.exposure * (1 - dusk) * (1 - dusk);
    // (the close shade is worked out from whole bodies: it is left off while one is still growing, and under the
    // X-ray; and once the last is grown it comes up slowly, so nothing darkens all at once)
    shade = bodies.some((b) => b.sprouting) ? 0 : Math.min(1, shade + dt / 2.2);
    close.blendIntensity = 0.75 * shade * shade * (3 - 2 * shade);
    close.enabled = !LITE && LIGHT.mode !== 'xray' && shade > 0;
    // (the lens is focused a little in front of the middle of what is looked at: so the near side of a body is sharp, its
    // middle is sharp, and its far side goes soft. It knows how far off things are only from the close shade's picture)
    { const away = stage.focus ? Math.max(camera.near * 4, -sharp.copy(stage.focus).applyMatrix4(camera.matrixWorldInverse).z) : camera.position.distanceTo(controls.target), px = renderer.getPixelRatio();
      const soft = Math.min(2, Math.max(0, stage.soft));
      lens.uniforms.uSoft.value = close.enabled ? shade * shade * (3 - 2 * shade) * Math.min(1, soft * 2) : 0;
      lens.uniforms.uCam.value.set(camera.near, camera.far);
      lens.uniforms.uFocus.value.set(Math.max(camera.near * 4, away - reach * 0.6), (reach * 0.5) / Math.max(0.6, soft), (reach * 1.25) / Math.max(0.6, soft));
      lens.uniforms.uReach.value = 9 * px * Math.min(1.5, Math.max(0.5, soft));
      drift.uFocus.value.set(lens.uniforms.uFocus.value.x, reach * 0.4);
      drift.uBokeh.value = 36 * px * soft;
      lens.uniforms.uTime.value = calm ? 0 : secs; }
    controls.update();
    // the key stands over the viewer's left shoulder and the rim behind the body, wherever the viewer goes
    const round = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
    key.position.set(Math.sin(round - 0.75) * 2.6, 3, Math.cos(round - 0.75) * 2.6).multiplyScalar(reach).add(middle);
    rim.position.set(Math.sin(round + 2.5) * 2, 0.4, Math.cos(round + 2.5) * 2).add(middle);
    rim.target.position.copy(middle);
    back.position.set(Math.sin(round - 2.4) * 2, 1.5, Math.cos(round - 2.4) * 2).add(middle);
    back.target.position.copy(middle);
    // The room that is reflected turns with the viewer, as the lamps do: its bright strips stay behind what is looked at.
    // And it is never quite still: it sways a little and its light comes and goes a little, as light does through water,
    // so that the points of light on a wet surface travel over it.
    { const sway = calm ? 0 : 1;
      scene.environmentRotation.set(0.1 * sway * Math.sin(secs * 0.19), round + 0.3 * sway * Math.sin(secs * 0.11), 0.1 * sway * Math.sin(secs * 0.14 + 1));
      scene.environmentIntensity = room * (1 + 0.07 * sway * Math.sin(secs * 0.27 + 2)); }
    const d = camera.position.distanceTo(controls.target);
    dark.near = d - reach * 0.5;
    dark.far = d + reach * (3 + Math.max(0, stage.deep));
    if (frame % 2 === 0) behind();
    composer.render();
    for (const fn of after) fn();
  });

  return stage;
}
