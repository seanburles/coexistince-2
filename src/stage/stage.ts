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
import { growShellAside } from '../body/grow';
import { growTissue, type Tissue } from '../body/tissue';
import { growStrands, type Strands } from '../body/strands';
import { growCilia, growFungus, growMist, growNuclei, growSuckers, growVines, weave, type Extra, type FungusForm } from '../body/elements';
import { SKINS, type Dress, type SkinName } from '../body/skin';
import { LIGHT, TOUCH, setMode, type Mode } from '../body/light';
import { growFlow, type Flow } from '../body/flow';
import { growCore, growFerro, growMantle, type Soft } from '../body/soft';
import { noise3, rng } from '../body/rng';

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
  /** what its tissue is made of (see SKINS in src/body/skin.ts); left out, its kind of inner body has one of its own */
  skin?: SkinName;
  /** the colour of what is marked on its tissue: its vessels, the rings of its spots, the specks in it. They glow in it under black light */
  marks?: string;
  elements?: Element[];
}

/** What in the world a thing grows by. Each is a level from 0 to 1, made from a reading. */
export type By = 'wet' | 'damp' | 'moon' | 'tide' | 'warm' | 'light' | 'wind' | 'mist' | 'swell' | 'haze' | 'flow';
export type Levels = Partial<Record<By, number>>;
export type Inner = 'chambers' | 'strands' | 'mantle' | 'core' | 'ferro' | 'none';

export interface Element {
  kind: 'nuclei' | 'cilia' | 'fungus' | 'vines' | 'drape' | 'mist' | 'suckers';
  /** what it is rooted in: a part of the inner body, the bone itself, or under the wall */
  on: 'creases' | 'crowns' | 'nodes' | 'core' | 'edge' | 'sheet' | 'shell' | 'wall' | 'air';
  colour: string;
  /** a second colour, for the tips of hairs and vines */
  tip?: string;
  count: number;
  /** a nucleus's or a cap's width, a hair's length, or a vine's thickness, as a part of the body's size */
  size: number;
  /** how fat a hair is, as a part of its length */
  thick?: number;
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
import { boneMaterial, seeThrough, shadowOf, type FinishName } from '../body/bone';
import { growSpores, type Spores } from './spores';
import { growEmbryo, type Embryo, type Growing } from '../body/embryo';
import { studioEnvironment } from '../body/studio';
import { former, type Recipe, type Shell } from '../body/shell';

/** A small or touch-first screen is given a coarser shell and a plainer room, so it can keep up. */
export const LITE = typeof window !== 'undefined' && window.matchMedia('(max-width: 720px), (pointer: coarse)').matches;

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
  /** a place on it a spore is leaving from just now, in its own space, and the spore's colour; null where nothing on it is fruiting */
  spore(out: THREE.Vector3): THREE.Color | null;
  /** called each frame by the stage */
  tick(dt: number, secs: number): void;
  /** tell it how the world stands: whatever grows by a reading grows toward its level */
  feed(levels: Levels): void;
  /** the middle of the body and how far it reaches, in its own space */
  centre: THREE.Vector3;
  radius: number;
  /** the place on it a label should point to: its leading port, or where it reaches furthest */
  mark: THREE.Vector3;
  show(part: Part): void;
  dispose(): void;
}

/** A whole body from a recipe: the shell is grown aside, the inner body once the shell is back. */
export async function growBody(recipe: Recipe, inner: boolean | Inner, look: Look = {}): Promise<Body> {
  if (LITE && recipe.res > 176) recipe = { ...recipe, res: 176 };
  const shell = await growShellAside(recipe);
  const group = new THREE.Group();
  const bone = new THREE.Mesh(shell.geometry, boneMaterial(look.bone ?? 'raw', { tint: look.boneTint, pick: recipe.seed }));
  // (a skeleton that can be seen through is drawn last, over what is inside it)
  const clear = seeThrough(bone);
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
  const tissue = kind === 'chambers' ? growTissue(recipe, shell.wall, look.tints?.map(hex), dress) : null;
  const strands = inner === 'strands' ? growStrands(recipe, shell.wall, look.core ? hex(look.core) : undefined, look.gel ? hex(look.gel) : undefined, dress) : null;
  if (tissue) {
    tissue.mesh.frustumCulled = false;
    group.add(tissue.mesh);
  }
  if (strands) group.add(strands.mesh);
  const tints = look.tints?.map(hex);
  const soft = inner === 'mantle' ? growMantle(recipe, shell.wall, tints && tints.length >= 4 ? tints : [0x7a4fc0, 0x5a3aa8, 0x4fc4b8, 0xf08a4b], new THREE.Vector3(...(look.seam ?? [0.45, 0, 1])), dress)
    : inner === 'core' ? growCore(recipe, shell.wall, tints && tints.length >= 2 ? tints : [0x3d2f8f, 0xbfe6e2], dress)
    : inner === 'ferro' ? growFerro(recipe, shell.wall, tints && tints.length >= 2 ? tints : [0x4a5a8c, 0x9fd0ff]) : null;
  if (soft) group.add(soft.mesh);
  const form = former(recipe.form, recipe.seed);
  const b = shell.geometry.boundingSphere!;
  const extras: Extra[] = [], grows: { extra: Extra; by: By }[] = [], onBone = new Set<Extra>();
  // how far each small thing would be grown were the body neither fed nor ailing
  const wants = new Map<Extra, number>();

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
  // cells a vine must keep out of: the ports and the open end belong to the inner body
  const size = new Map<number, number>();
  shell.wall.group.forEach((g) => size.set(g, (size.get(g) ?? 0) + 1));
  const barred = (i: number) => (size.get(shell.wall.group[i]) ?? 1) > 1;

  const toMark = new THREE.Vector3(0, 0, 1);
  // the fungi on its bone, as places spores leave from
  const fruiting: { spots: number[]; colour: THREE.Color; extra: Extra | null }[] = [];
  const plant = (e: Element, i: number, near = false): Extra | null => {
    const seed = recipe.seed * 31 + i * 7 + 5;
    let extra: Extra | null = null;
    if (e.kind === 'mist') {
      extra = growMist((d, s, out) => form.place(d, s, 0, out), e.size, hex(e.colour), LITE ? Math.round(e.count / 2) : e.count, seed);
    } else if (e.kind === 'drape') {
      const spots = boneSpots(e.count, seed, e.size * 0.12, true);
      if (spots.length > 0) extra = growCilia({ pos: bonePos, normals: () => boneNor }, spots, hex(e.colour), e.size, seed, { tip: e.tip ? hex(e.tip) : undefined, thick: e.thick ?? 0.03, hang: 1 });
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
      if (routes.length > 0) extra = growVines(routes, hex(e.colour), hex(e.tip ?? e.colour), e.size, seed);
    } else {
      let skin = null, spots: number[] = [], wave: number[] | undefined;
      if (e.on === 'shell') {
        skin = { pos: bonePos, normals: () => boneNor };
        spots = boneSpots(e.count, seed, e.size * 0.7, false, near);
        if (e.kind === 'fungus') fruiting.push({ spots, colour: new THREE.Color(e.colour), extra: null });
      } else if (tissue && (e.on === 'creases' || e.on === 'crowns')) {
        tissue.step(0, 0);
        skin = tissue.skin;
        spots = tissue.spots(e.on, e.count, seed, e.kind === 'nuclei' || e.kind === 'suckers' ? e.size * 2.4 : e.kind === 'fungus' ? e.size * 0.8 : e.size * (e.bead ? 0.5 : 0.22));
      } else if (strands && (e.on === 'nodes' || e.on === 'core')) {
        skin = strands.skin;
        spots = strands.spots(e.on, e.count, seed);
      } else if (soft && (e.on === 'edge' || e.on === 'sheet' || e.on === 'core')) {
        skin = soft.skin;
        spots = soft.spots(e.on, e.count, seed);
        if (e.on === 'edge') wave = spots.map((v) => soft.phase(v));
      }
      if (!skin || spots.length === 0) return null;
      extra = e.kind === 'nuclei' ? growNuclei(skin, spots, hex(e.colour), e.size, seed)
        : e.kind === 'fungus' ? growFungus(skin, spots, hex(e.colour), e.size, seed, e.form)
        : e.kind === 'suckers' ? growSuckers(skin, spots, hex(e.colour), e.size, seed, e.tip ? hex(e.tip) : undefined)
        : growCilia(skin, spots, hex(e.colour), e.size, seed, { tip: e.tip ? hex(e.tip) : undefined, thick: e.thick, wave, band: e.band ? hex(e.band) : undefined, bead: e.bead, ringed: e.ringed });
    }
    if (!extra) return null;
    if (e.kind === 'fungus' && e.on === 'shell') fruiting[fruiting.length - 1].extra = extra;
    wants.set(extra, e.kind === 'mist' ? extra.grow : 1);
    if (e.by) grows.push({ extra, by: e.by });
    if (e.on === 'shell' || e.on === 'air') onBone.add(extra);
    // what hangs in the air about a clear skeleton is drawn after it, so the skeleton still stands in front of what is behind it
    if (clear && e.on === 'air') extra.mesh.renderOrder = 12;
    extras.push(extra);
    group.add(extra.mesh);
    return extra;
  };
  (look.elements ?? []).forEach((e, i) => plant(e, i));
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
  const sized = (s = full) => {
    full = s;
    const small = age >= 0 && age <= SMALL;
    for (const m of inners) put(m, Math.max(1e-3, s * breath));
    for (const x of extras) put(x.mesh, small ? 1e-3 : onBone.has(x) ? 1 : Math.max(1e-3, s * breath));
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
    kind, flow, tint: growing.colour.value, sprouting: false, growth: null, vigour: 0, ail: 0,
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
      if (x) { x.from(0); x.grow = 0; x.step(0, 0); sized(); seen(); }
      return x;
    },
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
      if (a !== ailing || v !== fed) {
        ailing += (a - ailing) * (1 - Math.exp(-dt / 2.5));
        fed += (v - fed) * (1 - Math.exp(-dt / 2.5));
        if (Math.abs(a - ailing) < 0.002) ailing = a;
        if (Math.abs(v - fed) < 0.002) fed = v;
        for (const u of lamps()) { u.uAil.value.set(mark.x, mark.y, mark.z, ailing * b.radius * 2.4); u.uVig.value = fed; }
        // what grows on it grows by how it is: back when it ails or is drained, on when it is fed
        for (const x of extras) x.grow = Math.min(1, Math.max(0.05, (wants.get(x) ?? 1) * (1 - 0.6 * ailing) + 0.3 * fed));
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
    feed(levels) {
      for (const g of grows) { const l = levels[g.by]; if (l !== undefined) { wants.set(g.extra, l); g.extra.grow = Math.min(1, Math.max(0.05, l * (1 - 0.6 * ailing) + 0.3 * fed)); } }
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

  const sky = new THREE.HemisphereLight(0xdfe6ff, 0x2a211a, 0.35);
  const key = new THREE.DirectionalLight(0xfff4e6, 1.9);
  // the lattice shades itself: ribs cast onto the ribs and the tissue behind them
  key.castShadow = true;
  key.shadow.mapSize.setScalar(LITE ? 1024 : 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.006;
  const rim = new THREE.DirectionalLight(0x9db4ff, 0.8);
  scene.add(sky, key, key.target, rim, rim.target);

  // the shade a rib throws on what lies close behind and beside it
  // (on a fine screen two samples to a point smooth an edge as well as four do on a coarse one)
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { samples: finest > 1.5 ? 2 : 4, type: THREE.HalfFloatType }));
  composer.addPass(new RenderPass(scene, camera));
  const close = new GTAOPass(scene, camera, 1, 1);
  close.updateGtaoMaterial({ radius: 0.14, thickness: 1.2, scale: 1.1, distanceExponent: 1.4 });
  close.blendIntensity = 0.75;
  close.enabled = !LITE;
  composer.addPass(close);
  // whatever gives light of its own, and whatever the key catches hardest, glows a little into the water round it
  const glow = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.9, 0.8);
  glow.enabled = !LITE;
  composer.addPass(glow);
  if (import.meta.env.DEV) Object.assign(window, { __fx: { glow, close, composer } });
  composer.addPass(new OutputPass());

  // what hangs in the liquid: a few pale specks that rise slowly and sway
  const drift = { uTime: { value: 0 }, uSize: { value: 1 } };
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
        attribute float aSeed; uniform float uTime; uniform float uSize; varying float vA;
        void main() {
          vec3 p = position;
          p.y = mod(p.y + uTime * 0.012 * (0.4 + aSeed) + 1.3, 2.6) - 1.3;
          p += 0.07 * vec3(sin(uTime * 0.21 + aSeed * 31.0), sin(uTime * 0.13 + aSeed * 17.0), cos(uTime * 0.17 + aSeed * 23.0));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = max(1.0, uSize * (0.4 + aSeed) * (1.0 + 2.2 * step(0.86, fract(aSeed * 3.7))) / -mv.z);
          // faint at the top and bottom of their rise, so none is seen to appear
          vA = (0.3 + 0.7 * fract(aSeed * 7.3)) * smoothstep(1.3, 0.9, abs(p.y));
        }`,
      fragmentShader: `
        varying float vA;
        void main() {
          float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(vec3(0.86, 0.9, 1.0), a * a * vA * 0.2);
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

  const stage: Stage = {
    scene, camera, controls, renderer, bodies, calm, paused: false,
    add(body) {
      bodies.push(body);
      scene.add(body.group);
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
      for (const b of bodies) reach = Math.max(reach, b.group.localToWorld(v.copy(b.centre)).distanceTo(middle) + b.radius);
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
    light(mode) { stage.lighting = mode; },
    dispose() {
      renderer.setAnimationLoop(null);
      watch.disconnect();
      for (const b of bodies) b.dispose();
      composer.dispose();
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
    key.intensity = 1.9 * (1 - 0.95 * black);
    rim.intensity = 0.8 * (1 - 0.7 * black);
    sky.intensity = 0.35 * (1 - 0.92 * black);
    violet.intensity = 0.55 * black;
    scene.environmentIntensity = 1 - 0.75 * black;
    water.uLow.value.setHex(WATER[mode][0]); water.uMid.value.setHex(WATER[mode][1]); water.uHigh.value.setHex(WATER[mode][2]);
    dark.color.setHex(WATER[mode][1]);
    // (under the black light, and in the X-ray, what glows glows more)
    glow.strength = mode === 'room' ? 0.4 : mode === 'black' ? 0.8 : 0.55;
    glow.threshold = mode === 'room' ? 0.8 : 0.35;
  };
  let dusk = 0;
  // the visitor's pointer is felt in the water: a soft light goes with it over whatever body it is on, and hairs lean from it
  const lamp = new THREE.PointLight(0xffe6cc, 0, 2.4, 1.6);
  scene.add(lamp);
  const at = new THREE.Vector2(9, 9), feel = new THREE.Vector3();
  let over = false, power = 0;
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); over = e.pointerType !== 'touch' || e.buttons !== 0; });
  canvas.addEventListener('pointerleave', () => (over = false));
  const touch = (dt: number) => {
    let hit = false;
    if (over && !calm) {
      ray.setFromCamera(at, camera);
      let near = Infinity;
      for (const b of bodies) {
        ball.set(b.group.localToWorld(v.copy(b.centre)), b.radius * 0.9 * b.group.scale.x);
        const p = ray.ray.intersectSphere(ball, v);
        if (p && p.distanceTo(camera.position) < near) { near = p.distanceTo(camera.position); feel.copy(p); hit = true; }
      }
    }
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
    const now = performance.now(), real = (now - last) / 1000, dt = Math.min(0.05, real);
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
    // the lights are turned in the dark: down, changed, and up again
    if (stage.lighting !== LIGHT.mode) {
      dusk = Math.min(1, dusk + dt / 0.2);
      if (dusk >= 1) { setMode(stage.lighting); lamps(stage.lighting); }
    } else if (dusk > 0) dusk = Math.max(0, dusk - dt / 0.5);
    renderer.toneMappingExposure = stage.exposure * (1 - dusk) * (1 - dusk);
    // (the close shade is worked out from whole bodies: it is left off while one is still growing, and under the
    // X-ray; and once the last is grown it comes up slowly, so nothing darkens all at once)
    shade = bodies.some((b) => b.sprouting) ? 0 : Math.min(1, shade + dt / 2.2);
    close.blendIntensity = 0.75 * shade * shade * (3 - 2 * shade);
    close.enabled = !LITE && LIGHT.mode !== 'xray' && shade > 0;
    controls.update();
    // the key stands over the viewer's left shoulder and the rim behind the body, wherever the viewer goes
    const round = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
    key.position.set(Math.sin(round - 0.75) * 2.6, 3, Math.cos(round - 0.75) * 2.6).multiplyScalar(reach).add(middle);
    rim.position.set(Math.sin(round + 2.5) * 2, 0.4, Math.cos(round + 2.5) * 2).add(middle);
    rim.target.position.copy(middle);
    const d = camera.position.distanceTo(controls.target);
    dark.near = d - reach * 0.5;
    dark.far = d + reach * 3;
    if (frame % 2 === 0) behind();
    composer.render();
    for (const fn of after) fn();
  });

  return stage;
}
