// How the outer body is finished: bone, as it was arrived at in the first project.
//
// It is not one flat white. It is a pale ivory that mottles, stains warm and dark down
// in its pores, and has a fine pitted grain that is drawn and not modelled. It is a
// mineral, never a metal: what shine it has is a thin worn glaze.
//
// And it is the skeleton of a living thing, seen alive, not a cleaned one in a drawer. So it
// is not one colour from end to end: it is deepest where it began and palest at the edge it
// grew last, it was laid down a band at a time as a shell is, it is damp in patches, and light
// from behind gets through its thin places. Not every skeleton is bone-like at all: some are
// slimed, some milky as opal, some never harden past cartilage, some are clear as spawn.

import * as THREE from 'three';
import { LIGHT, lit, patch, watch } from './light';
import { SWELL } from './embryo';

/** how many of the grain's units there are to the body's own size */
const GRAIN = 28;

// How a rib grows, for whatever draws the bone: its colour, its shadow, or only its depth.
// While it grows, each rib is a thread along its own middle line until the growing reaches it,
// and thickens behind the tip. It rises soft and fat, and thins as it hardens; and it swells
// with the skin it is under, each rib whole.
const GROW_PARS = 'attribute vec3 aAxis;\nattribute float aBorn;\nuniform float uGrow;\nuniform vec4 uSoft;\nuniform vec4 uMid;\nuniform float uBnTime;\nvarying float vGrown;' + SWELL;
const GROW_VERT = 'float bnG = smoothstep(aBorn, aBorn + 0.17, uGrow); vGrown = bnG;\n' +
  '  float bnH = smoothstep(aBorn + 0.45, aBorn + 1.0, uGrow);\n' +
  '  transformed = mix(aAxis, transformed, bnG * (2.0 - bnG) * (1.0 + uSoft.z * (1.0 - bnH)));\n' +
  '  if (uSoft.x < 1.0) transformed = uMid.xyz + (transformed - uMid.xyz) * bnSwell(normalize(aAxis - uMid.xyz), uSoft.x, uMid.w);\n' +
  '  transformed += normal * uSoft.y * (1.0 - bnH) * sin(uBnTime * 1.6 + position.x * 9.0 + position.y * 7.0 + position.z * 8.0);';

/** Make something that draws only depth grow as the bone it belongs to grows: what is not grown yet throws no shadow and hides nothing. */
function grown<M extends THREE.Material>(depth: M, bone: THREE.Material): M {
  const u = bone.userData.grows as Record<string, THREE.IUniform>;
  patch(depth, 'grown', (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GROW_PARS).replace('#include <begin_vertex>', `#include <begin_vertex>\n{ ${GROW_VERT} }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGrown;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vGrown < 0.004) discard;');
  });
  return depth;
}

/** What a skeleton throws its shadow with: itself, as far as it is grown. Dispose of it with the bone. */
export const shadowOf = (bone: THREE.Material) => grown(new THREE.MeshDepthMaterial(), bone);

const NOISE = `
float bnHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bnNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(bnHash(i), bnHash(i + vec3(1,0,0)), f.x), mix(bnHash(i + vec3(0,1,0)), bnHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(bnHash(i + vec3(0,0,1)), bnHash(i + vec3(1,0,1)), f.x), mix(bnHash(i + vec3(0,1,1)), bnHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
/* height of the surface relief: shallow pits over a fine grain */
/* (from far off the grain is finer than a pixel, and would only glitter: it is let go, and then the pits) */
float bnFine = 1.0;
float bnPits = 1.0;
/* (each layer of it is turned its own way: laid square to one another, the pits stand in rows) */
const mat3 bnTurn = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);
float bnRelief(vec3 p) {
  vec3 q = bnTurn * p;
  float n = bnNoise(q * 1.7 + 0.9 * sin(p.zxy * 0.7)) * 0.6 + bnNoise(bnTurn * q * 3.9 + 7.1) * 0.4;
  float pits = smoothstep(0.58, 0.82, n);
  return -pits * 0.9 * bnPits + (bnNoise(p * 9.3) - 0.5) * 0.35 * bnFine;
}`;

/** distance to the nearest cell centre and to the next nearest: what a web or a scatter of dots is drawn from */
const CELLS = `
vec2 bnCells(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  float d1 = 8.0, d2 = 8.0;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) {
    vec3 g = vec3(float(a), float(b), float(c));
    vec3 o = fract(sin(vec3(dot(i + g, vec3(127.1, 311.7, 74.7)), dot(i + g, vec3(269.5, 183.3, 246.1)), dot(i + g, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
    vec3 r = g + o - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(sqrt(d1), sqrt(d2));
}
/* what is drawn through the bone (a web, dots, canes): it stays solid where the rest is clear, and stands a little proud */
float bnMark = 0.0;
/* gills: 0 down between two blades, 1 on a blade's edge */
float bnGill = 0.0;
/* how old it is here: 1 where it began, 0 at the edge it grew last */
float bnAge = 1.0;
/* slime standing on it in beads: how high, 0 to 1 */
float bnDew = 0.0;
/* how wet it is here, 0 to 1 */
float bnWet = 0.0;
/* how far this is a pearl standing on it, 0 to 1 */
float bnBead = 0.0;`;

/**
 * A finish: what the bone is made of. They are the first project's glazes, laid over the one
 * ivory. Some stay as the bone grew, some are fired glossy, some are pearl, some are glass
 * that can be seen into, some are built up in coils like thrown clay, some carry a colour.
 * Whatever the finish, bone is pale: it is never let down into a dark grey or brown.
 */
export interface Finish {
  label: string;
  family: 'bone' | 'carapace' | 'coral' | 'sea' | 'wet';
  /** how rough, how thick the glaze over it and how rough that is, and how much mother-of-pearl */
  rough: number; coat: number; coatRough: number; nacre: number;
  /** how deep the drawn pitting goes, against the plain bone's */
  detail: number;
  /** how far it can be seen through, where it faces the eye (0 solid) */
  clear: number;
  /** coil lines, as on a thrown pot */
  ridge: number;
  /** how far its pores stain warm and dark */
  pores: number;
  /** the colours it may take, and how far it takes one */
  tint?: string[]; stain: number;
  /** a web of fine lines through it (0..1), and how fine */
  net?: number; netScale?: number;
  /** dots: pits on a coral, specks under a glaze */
  dots?: number;
  /** thin lines running up the form, like the canes in blown glass */
  lines?: number;
  /** thin blades standing side by side, as under a mushroom's cap */
  gill?: number;
  /** the colour of the web, dots and canes */
  mark?: string;
  /**
   * the colour of the pearls that stand on it, where its skeleton has any (see `Recipe.pearls` in shell.ts). Left out,
   * they are the colour of its marks; and where it has no marks, pearl: its own colour, most of the way to white
   */
  bead?: string;
  /** how far light from behind gets through it, over what its clearness already lets through (0 for a mineral, 1 for a gel) */
  thin?: number;
  /** how far its colour runs from deep, where it began, to pale at the edge it grew last (left out, a little) */
  fade?: number;
  /** slime standing on it in beads */
  dew?: number;
  /** how wet it is: wet in patches that spread as it rises, glazed and darker where it is wet (no finish is, of itself: see `finished`) */
  wet?: number;
  /** past what its glaze gives (no finish has this of itself: see `finished`). Above 0 it is polished: it holds more of the room and is a little deeper in colour. Below 0 it is dulled: chalked over, with little of the room in it */
  shine?: number;
  /** a film of slime all over it, under its beads (no finish has this of itself: see `finished`): it glistens, its edges hold the light, and it is a little milky */
  film?: number;
  /** how far its pigment is gone (no finish has this of itself: see `finished`): at 1 it is colourless, as glass is */
  glass?: number;
}

/** What a finish may be moved by, each from -1 to 1 (see `Surface` in model/design.ts). At 0 it is left as it is. */
export interface Moved { polish?: number; clear?: number; glass?: number; slime?: number; wet?: number; colour?: number }

/**
 * A finish moved a part of the way by hand or by a reading: matte or polished, solid or clear, dense with pigment or
 * clear as glass, clean or slimed, dry or wet, ivory or coloured. Each is its own; at nothing it is the finish itself, by name.
 */
export function finished(finish: FinishName | Finish, by?: Moved | null): FinishName | Finish {
  if (!by || !Object.values(by).some((v) => Math.abs(v ?? 0) > 0.004)) return finish;
  const f: Finish = { ...(typeof finish === 'string' ? FINISHES[finish] : finish) };
  const to = (x: number, end: number, t: number) => x + (end - x) * Math.min(1, Math.max(0, t));
  const polish = by.polish ?? 0, clear = by.clear ?? 0, glass = by.glass ?? 0, slime = by.slime ?? 0, wet = by.wet ?? 0, colour = by.colour ?? 0;
  // polished: its glaze thickens and smooths, and its grain is filled. Matte: no glaze, a rough face, and no play of colour
  // (a glaze alone is not seen across a room on ribs this fine, and a mirror-smooth one least of all: the lamps in it are
  // narrower than the rib is drawn. So its glaze is left a little soft, for a broad highlight along each rib; it holds more
  // of the lamps and the room; and it deepens. Dulled, it is chalked. See `shine`)
  if (polish > 0) { f.rough = to(f.rough, 0.16, polish); f.coat = to(f.coat, 1, polish); f.coatRough = to(f.coatRough, 0.09, polish); f.detail = to(f.detail, f.detail * 0.25, polish); f.shine = polish; }
  else if (polish < 0) { f.rough = to(f.rough, 1, -polish); f.coat = to(f.coat, 0, -polish); f.coatRough = to(f.coatRough, 0.6, -polish); f.nacre = to(f.nacre, 0, -0.85 * polish); f.shine = polish; }
  // clear: seen into where it faces the eye, and light from behind gets through it. Solid: neither
  if (clear > 0) { f.clear = to(f.clear, 0.86, clear); f.thin = to(f.thin ?? 0, 0.8, clear); }
  else if (clear < 0) { f.clear = to(f.clear, 0, -clear); f.thin = to(f.thin ?? 0, 0, -clear); }
  // slimed: beads of slime stand on it, and it is smooth under them. Clean: whatever slime its finish has is gone
  // (the beads are too small to see across a room: so there is a film of it over everything as well: see `film`)
  if (slime > 0) { f.dew = to(f.dew ?? 0, 1, slime); f.coat = to(f.coat, 1, 0.8 * slime); f.coatRough = to(f.coatRough, 0.07, 0.8 * slime); f.film = slime; }
  else if (slime < 0) f.dew = to(f.dew ?? 0, 0, -slime);
  // wet: wet in patches, wettest at the edge it grew last. Dry: even from end to end, with no damp in it
  // (where it is wet it is glazed by the water on it: so it must have a glaze, however thin, for that to thicken)
  if (wet > 0) { f.wet = to(f.wet ?? 0, 1, wet); f.fade = to(f.fade ?? 0.45, 1, 0.25 * wet); f.coat = Math.max(f.coat, 0.02); }
  else if (wet < 0) { f.wet = to(f.wet ?? 0, 0, -wet); f.fade = to(f.fade ?? 0.45, 0, -wet); }
  // coloured: it takes more of its colour (the one it is given: see `tint`). Ivory: it takes none
  if (colour > 0) { f.stain = to(f.stain, 1, colour); if (!f.tint) f.tint = ['#ffffff']; }
  else if (colour < 0) f.stain = to(f.stain, 0, -colour);
  // clear as glass: its pigment goes. It takes none of its colour and its pores hold no stain; it is seen through where it
  // faces the eye, more than any finish is of itself; and since glass is seen by what it reflects and by its rim, it is
  // smooth and glazed to reflect in. (This comes last, so that a bone given colour and then cleared of pigment is clear.)
  // Dense with pigment: a finish that can be seen through is closed, no light gets through it, and it takes its colour more fully
  // (how far it is seen through comes on quickest at first: a bone half seen through still reads as solid on ribs this fine,
  // and at an even pace nearly all of the change would fall in the last part of the way)
  if (glass > 0) {
    const through = 1 - (1 - glass) ** 2;
    f.clear = to(f.clear, Math.max(f.clear, 0.95), through); f.thin = to(f.thin ?? 0, Math.max(f.thin ?? 0, 0.9), through);
    f.stain = to(f.stain, 0, glass); f.pores = to(f.pores, 0, glass); f.fade = to(f.fade ?? 0.45, 0.08, glass);
    f.rough = to(f.rough, Math.min(f.rough, 0.1), glass); f.coat = to(f.coat, 1, glass); f.coatRough = to(f.coatRough, Math.min(f.coatRough, 0.05), glass);
    f.detail = to(f.detail, f.detail * 0.2, glass); f.shine = to(f.shine ?? 0, Math.max(f.shine ?? 0, 0.6), glass); f.glass = glass;
  } else if (glass < 0) {
    // (a finish that is solid already holds all the pigment it can: there is nothing here for more of it to do, and its row says so)
    const through = f.clear > 0 || (f.thin ?? 0) > 0;
    f.clear = to(f.clear, 0, -glass); f.thin = to(f.thin ?? 0, 0, -glass); if (through && f.tint) f.stain = to(f.stain, 1, -0.6 * glass);
  }
  return f;
}

const IVORY = 0xf3efe6;
/** what a skeleton with no pigment in it is the colour of */
const GLASS = 0xf1f6f8;
/** the darkest a skeleton's own colour is ever allowed to be (lightness, 0..1) */
const LEAST = 0.7;

export const FINISHES = {
  // bone: mineral, opaque
  raw:       { label: 'As it grew',  family: 'bone', rough: 0.46, coat: 0.2, coatRough: 0.3, nacre: 0.1, detail: 1, clear: 0, ridge: 0, pores: 1, stain: 0 },
  porcelain: { label: 'Porcelain',   family: 'bone', rough: 0.12, coat: 1, coatRough: 0.05, nacre: 0, detail: 0.15, clear: 0, ridge: 0, pores: 0.6, tint: ['#ffffff'], stain: 0.5, thin: 0.3 },
  coiled:    { label: 'Coiled clay', family: 'bone', rough: 0.74, coat: 0, coatRough: 0.3, nacre: 0, detail: 0.6, clear: 0, ridge: 1, pores: 1, tint: ['#e9e6da', '#dcd3c2'], stain: 0.5 },
  // carapace: horn, shell and lacquer
  pearl:     { label: 'Pearl',       family: 'carapace', rough: 0.2, coat: 0.85, coatRough: 0.12, nacre: 0.9, detail: 0.3, clear: 0, ridge: 0, pores: 0.6, tint: ['#fff4ea'], stain: 0.3, thin: 0.25 },
  chitin:    { label: 'Chitin',      family: 'carapace', rough: 0.28, coat: 0.9, coatRough: 0.15, nacre: 0.7, detail: 0.5, clear: 0, ridge: 0.35, pores: 0.8, tint: ['#e3c078', '#e8cfa0', '#d4b97e', '#e6b99a', '#dcd096'], stain: 0.85 },
  glazed:    { label: 'Glazed',      family: 'carapace', rough: 0.15, coat: 1, coatRough: 0.07, nacre: 0, detail: 0.35, clear: 0, ridge: 0, pores: 0.7, tint: ['#a9c9b4', '#8aa6d6', '#e6b8bd', '#e9dca6', '#9fc4c9'], stain: 0.78 },
  // coral: matte, coloured, pitted or speckled
  gilled:    { label: 'Gilled',      family: 'coral', rough: 0.55, coat: 0.1, coatRough: 0.3, nacre: 0, detail: 0.3, clear: 0, ridge: 0, pores: 1, gill: 1, tint: ['#f4efe4', '#f0b680', '#f3c9bb', '#e9dca6', '#dfe6ee'], stain: 0.72 },
  reef:      { label: 'Reef coral',  family: 'coral', rough: 0.78, coat: 0, coatRough: 0.3, nacre: 0, detail: 1.5, clear: 0, ridge: 0, pores: 1, dots: 0.55, mark: '#6a3a36', tint: ['#f2a58e', '#f6c7a0', '#f0ead8', '#e8909a', '#f3d48a'], stain: 0.75 },
  dotted:    { label: 'Speckled',    family: 'coral', rough: 0.3, coat: 0.6, coatRough: 0.1, nacre: 0, detail: 0.25, clear: 0, ridge: 0, pores: 0.7, dots: 1, mark: '#2e4a5c', tint: ['#f4efe6', '#eef2ea', '#f6ece6'], stain: 0.5 },
  // sea life: more or less clear, some with a web or canes inside
  glass:     { label: 'Glass',       family: 'sea', rough: 0.1, coat: 1, coatRough: 0.04, nacre: 0.15, detail: 0.1, clear: 0.6, ridge: 0, pores: 0.3, tint: ['#a9ddd3', '#b7cbf0', '#e3e8bd'], stain: 0.75 },
  lace:      { label: 'Lace',        family: 'sea', rough: 0.4, coat: 0.3, coatRough: 0.3, nacre: 0.1, detail: 0.08, clear: 0.6, ridge: 0, pores: 0.3, net: 1, netScale: 0.38, mark: '#f4f8ff', tint: ['#b4cdf0', '#cfdcf2', '#b9e2de'], stain: 0.75 },
  web:       { label: 'Web',         family: 'sea', rough: 0.15, coat: 0.8, coatRough: 0.06, nacre: 0.1, detail: 0.05, clear: 0.82, ridge: 0, pores: 0.2, net: 1, netScale: 0.32, mark: '#ffffff', tint: ['#e6f0f4', '#eaf2e6', '#f2ecf4'], stain: 0.6 },
  blown:     { label: 'Blown glass', family: 'sea', rough: 0.05, coat: 1, coatRough: 0.03, nacre: 0.2, detail: 0.25, clear: 0.78, ridge: 0, pores: 0.2, lines: 1, mark: '#f6fbff', tint: ['#a8dbe6', '#aee0c4', '#bcc6f0'], stain: 0.75 },
  foam:      { label: 'Sea foam',    family: 'sea', rough: 0.3, coat: 0.6, coatRough: 0.1, nacre: 0.25, detail: 0.15, clear: 0, ridge: 0, pores: 0.5, tint: ['#bfe6df', '#c6ddef', '#cdeedb', '#d9d0f2'], stain: 0.7, thin: 0.2 },
  // wet: as a living thing is before it is cleaned for a drawer. Slimed, milky, never hardened, or clear as spawn
  slime:     { label: 'Slimed',      family: 'wet', rough: 0.07, coat: 1, coatRough: 0.02, nacre: 0.3, detail: 0.12, clear: 0.4, ridge: 0, pores: 0.5, thin: 0.7, fade: 0.7, dew: 1, tint: ['#d6e6a0', '#f0cfb4', '#bfe3cf', '#e9dca6'], stain: 0.85 },
  opal:      { label: 'Opal',        family: 'wet', rough: 0.2, coat: 1, coatRough: 0.07, nacre: 0.8, detail: 0.1, clear: 0.45, ridge: 0, pores: 0.3, thin: 0.8, fade: 0.8, tint: ['#f3eef6', '#e6f1f4', '#f6efe6'], stain: 0.55 },
  gristle:   { label: 'Cartilage',   family: 'wet', rough: 0.26, coat: 0.8, coatRough: 0.12, nacre: 0.12, detail: 0.15, clear: 0.5, ridge: 0, pores: 0.4, thin: 0.9, fade: 1, tint: ['#f2bdb8', '#bfd2f0', '#f0cfae', '#c6e6d2'], stain: 0.9 },
  roe:       { label: 'Spawn',       family: 'wet', rough: 0.08, coat: 1, coatRough: 0.03, nacre: 0.15, detail: 0.08, clear: 0.66, ridge: 0, pores: 0.2, thin: 0.7, fade: 0.5, dots: 0.85, mark: '#e8743a', tint: ['#f4e3c8', '#e3ecd6', '#f2dcd6'], stain: 0.6 },
  // (two for a skeleton with pearls on it: drops of ink on white, and pearls on milk glass)
  ink:       { label: 'Inked',       family: 'bone', rough: 0.16, coat: 1, coatRough: 0.06, nacre: 0, detail: 0.15, clear: 0, ridge: 0, pores: 0.5, tint: ['#ffffff', '#fbf7f0'], stain: 0.5, thin: 0.3, bead: '#15161b' },
  milk:      { label: 'Milk glass',  family: 'sea', rough: 0.2, coat: 0.9, coatRough: 0.08, nacre: 0.35, detail: 0.08, clear: 0.32, ridge: 0, pores: 0.2, thin: 0.85, fade: 0.5, tint: ['#dfe9f6', '#e6eef8', '#dbe6f1'], stain: 0.8 },
} satisfies Record<string, Finish>;
export type FinishName = keyof typeof FINISHES;
export const FAMILIES: Record<Finish['family'], string> = { bone: 'Bone', carapace: 'Carapace', coral: 'Coral', sea: 'Sea life', wet: 'Wet' };

/** what a pale skeleton is flushed with, faintly, where it is oldest and in patches: as a shell or an urchin's test is */
const BLUSHES = ['#eab6c6', '#b8c8ec', '#bfe2ca', '#ecdca6', '#d8bfe8', '#f0c4a4'];

/** what the marks in a skeleton glow under black light */
const MARK_GLOWS = [0x5dffc8, 0xff7a5c, 0xffc64a, 0x4fe6ff, 0xc8ff4a, 0xff6ad5];

/** the plain bone's own drawn pitting, which each finish deepens or smooths */
const DETAIL = 0.09;

/**
 * The material of a skeleton in one finish. `tint` gives the colour it takes (a finish that
 * takes none ignores it); left out, it is drawn from the finish's own by `pick`. A finish that
 * can be seen through is drawn after everything inside it: see `seeThrough`.
 */
export function boneMaterial(finish: FinishName | Finish = 'raw', o: { tint?: string; pick?: number; /** its wall is closed over (plates, scales, bands) and not a net */ closed?: boolean } = {}): THREE.MeshPhysicalMaterial {
  const f: Finish = typeof finish === 'string' ? FINISHES[finish] : finish;
  const colour = new THREE.Color(IVORY);
  if (f.tint && f.stain > 0) colour.lerp(new THREE.Color(o.tint ?? f.tint[Math.abs(Math.floor(o.pick ?? 0)) % f.tint.length]), f.stain);
  { const hsl = { h: 0, s: 0, l: 0 }; colour.getHSL(hsl); if (hsl.l < LEAST) colour.setHSL(hsl.h, Math.min(hsl.s, 0.55), LEAST); }
  // (with its pigment gone it is not ivory either: what is left is the faint cool white of clear glass)
  if (f.glass && f.glass > 0) colour.lerp(new THREE.Color(GLASS), Math.min(1, f.glass));
  const mat = new THREE.MeshPhysicalMaterial({
    color: colour,
    roughness: f.rough,
    metalness: 0,
    clearcoat: f.coat,
    clearcoatRoughness: f.coatRough,
    sheen: 0.4,
    sheenRoughness: 0.6,
    sheenColor: 0xfff2e0,
    iridescence: f.nacre,
    iridescenceIOR: f.nacre > 0.3 ? 1.45 : 1.3,
    iridescenceThicknessMinimum: f.nacre > 0.3 ? 220 : 100,
    iridescenceThicknessMaximum: f.nacre > 0.3 ? 560 : 400,
    // (a glossy or a clear one has more of the room in it)
    envMapIntensity: 0.8 + 0.6 * f.coat * (1 - f.rough),
  });
  const u = {
    // (none is quite smooth: the smoothest glaze has something of the grain under it)
    uDetail: { value: DETAIL * (0.22 + 0.85 * f.detail) }, uStain: { value: f.pores }, uRidge: { value: f.ridge },
    uPat: { value: new THREE.Vector4(f.net ?? 0, f.netScale ?? 1, f.dots ?? 0, f.lines ?? 0) },
    uPatCol: { value: new THREE.Color(f.mark ?? '#ffffff') }, uGill: { value: f.gill ?? 0 }, uCore: { value: 1 - f.clear },
    uFade: { value: f.fade ?? 0.45 }, uDew: { value: f.dew ?? 0 }, uWet: { value: f.wet ?? 0 }, uShine: { value: f.shine ?? 0 }, uFilm: { value: f.film ?? 0 },
    uBlush: { value: new THREE.Color(BLUSHES[Math.abs(Math.floor((o.pick ?? 0) * 7 + 3)) % BLUSHES.length]) },
    // its pearls: their colour, and how much mother-of-pearl is in them (a dark one is a drop of ink, and has little)
    uBead: { value: (() => { const c = f.bead || f.mark ? new THREE.Color(f.bead ?? f.mark) : colour.clone().lerp(new THREE.Color(0xffffff), 0.7), hsl = { h: 0, s: 0, l: 0 }; c.getHSL(hsl); return new THREE.Vector4(c.r, c.g, c.b, hsl.l < 0.4 ? 0.2 : 0.9); })() },
    // how far it is grown: 0 nothing, 1.2 all of it (see `growth` in shell.ts)
    uGrow: { value: 2 },
    // while it grows it is soft (see embryo.ts): how far swelled, how much it quivers, how much fatter a soft rib is; its middle; and the colour of its skin
    uSoft: { value: new THREE.Vector4(1, 0, 0.7, 0) }, uMid: { value: new THREE.Vector4(0, 0, 0, 0) }, uSoftCol: { value: new THREE.Color(0xf0a898) }, uBnTime: LIGHT.uTime,
  };
  mat.userData.grow = u.uGrow;
  mat.userData.grows = { uGrow: u.uGrow, uSoft: u.uSoft, uMid: u.uMid, uBnTime: u.uBnTime };
  mat.userData.growing = { grow: u.uGrow, soft: u.uSoft, mid: u.uMid, colour: u.uSoftCol };
  // (plain bone is matte and stays so: only a finish that is nacre shows other colours as it turns)
  mat.userData.pearl = Math.max(0, f.nacre - 0.12);
  mat.userData.detail = u.uDetail;
  mat.userData.stain = u.uStain;
  mat.userData.clear = f.clear;
  // (how far the lamps behind it get through: see `lit`)
  mat.userData.thin = Math.min(1, 0.14 + 0.4 * f.clear + (f.thin ?? 0));
  if (f.clear > 0) { mat.transparent = true; mat.depthWrite = false; }
  patch(mat, 'bone', (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aAO;\nattribute float aBead;\nvarying float vBead;\nvarying float vAO;\nvarying float vHard;\nvarying float vFresh;\nvarying float vUnder;\nvarying float vBorn;\nvarying vec3 vObj;\n' + GROW_PARS)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvAO = aAO;\nvBead = aBead;\nvBorn = aBorn;\nvUnder = -normal.y;\nvObj = position * ${GRAIN.toFixed(1)};\n{ ${GROW_VERT} vHard = bnH; vFresh = 1.0 - smoothstep(aBorn + 0.1, aBorn + 0.6, uGrow); }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uDetail;\nuniform float uStain;\nuniform float uRidge;\nuniform vec4 uPat;\nuniform vec3 uPatCol;\nuniform float uGill;\nuniform float uCore;\nuniform float uFade;\nuniform float uDew;\nuniform float uWet;\nuniform float uShine;\nuniform float uFilm;\nuniform vec3 uBlush;\nuniform vec4 uBead;\nuniform vec3 uSoftCol;\nvarying float vBead;\nvarying float vBorn;\nvarying float vAO;\nvarying float vGrown;\nvarying float vHard;\nvarying float vFresh;\nvarying float vUnder;\nvarying vec3 vObj;' + NOISE + CELLS)
      // (what the growing has not reached is not there at all)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vGrown < 0.004) discard;')
      // it mottles, and it stains warm and dark down in its pores
      .replace('#include <color_fragment>', '#include <color_fragment>\n' +
        '{ float bnPx = length(fwidth(vObj)); bnFine = 1.0 - smoothstep(0.05, 0.14, bnPx); bnPits = 1.0 - smoothstep(0.14, 0.4, bnPx); }\n' +
        'diffuseColor.rgb *= mix(0.87, 1.05, bnNoise(vObj * 0.45));\n' +
        // Where it began it is deepest in colour; the edge it grew last is palest. The line between wanders. And it was
        // laid down a band at a time, as a shell is: faint lines run across it the way it grew.
        '{ bnAge = 1.0 - smoothstep(0.05, 0.9, vBorn + 0.3 * (bnNoise(vObj * 0.11) - 0.5));\n' +
        '  vec3 bnDeep = pow(diffuseColor.rgb, vec3(1.0 + 1.5 * uFade)) * mix(vec3(1.0), vec3(1.03, 0.97, 0.9), uFade);\n' +
        '  diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(1.0), 0.22 * uFade), bnDeep, bnAge);\n' +
        // (and it is flushed, faintly, with one other colour: where it is oldest, and here and there besides)
        '  diffuseColor.rgb *= mix(vec3(1.0), uBlush, min(1.0, uFade * (0.9 * bnAge * bnAge + 0.85 * smoothstep(0.45, 0.8, bnNoise(vObj * 0.085 + 7.0)))));\n' +
        '  diffuseColor.rgb *= mix(vec3(1.03, 1.0, 0.95), vec3(0.96, 1.0, 1.04), bnNoise(vObj * 0.16 + 3.0));\n' +
        '  diffuseColor.rgb *= 1.0 - 0.08 * (0.3 + uFade) * smoothstep(0.2, 0.9, sin(vBorn * 140.0 + bnNoise(vObj * 0.2) * 5.0)) * bnPits; }\n' +
        'diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.62, 0.52, 0.44), vec3(1.0), smoothstep(0.22, 0.92, vAO)), uStain);\n' +
        // a web through it: the walls between cells, fine as lace or wide as a spider's
        // (veins broad enough to be read across the room. A line is never drawn thinner than the eye can part; where the
        // cells themselves would be too small to see, the web is an even milk and not a glitter; and close to, a finer
        // web shows between the veins)
        'if (uPat.x > 0.0) { vec3 q = vObj * uPat.y + bnNoise(vObj * 0.25) * 0.8; float fw = length(fwidth(q));\n' +
        '  vec2 c = bnCells(q);\n' +
        '  float ln = mix(1.0 - smoothstep(0.05, 0.17 + fw * 1.5, c.y - c.x), 0.3, smoothstep(0.3, 0.75, fw));\n' +
        '  if (fw < 0.04) { vec2 c2 = bnCells(q * 3.0 + 9.1); ln = max(ln, (1.0 - smoothstep(0.03, 0.12 + fw * 4.5, c2.y - c2.x)) * 0.5 * (1.0 - smoothstep(0.015, 0.04, fw))); }\n' +
        '  ln *= uPat.x; diffuseColor.rgb = mix(diffuseColor.rgb, uPatCol, ln); bnMark = max(bnMark, ln); }\n' +
        // dots: one to a cell, and an even tone where they would be too small to see
        'if (uPat.z > 0.0) { vec3 q = vObj * 0.75 + 4.2; float fw = length(fwidth(q)); vec2 c = bnCells(q);\n' +
        '  float dt = mix(1.0 - smoothstep(0.16, 0.25 + fw, c.x), 0.12, smoothstep(0.3, 0.75, fw)) * uPat.z;\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, uPatCol, dt * 0.85); bnMark = max(bnMark, dt * 0.8); }\n' +
        // gills: blades side by side running up the form, the grooves between them in shadow
        // (only on the underside of each rib, as they are under a cap: its top is plain. They are broad, no two the same
        // width, and they wander; and where they would be finer than the eye can part, they are not drawn at all)
        'if (uGill > 0.0) { float gu = atan(vObj.z, vObj.x) / 6.2832 * 58.0 + bnNoise(vObj * 0.07) * 2.2 + vObj.y * 0.02;\n' +
        '  float gw = 0.55 + 0.45 * fract(sin(floor(gu) * 91.7) * 43758.5);\n' +
        '  float gr = 1.0 - smoothstep(0.0, gw, abs(fract(gu) - 0.5) * 2.0);\n' +
        '  float gm = smoothstep(0.05, 0.6, vUnder) * smoothstep(3.0, 9.0, length(vObj.xz)) * (1.0 - smoothstep(0.2, 0.5, fwidth(gu)));\n' +
        '  bnGill = gr * gm;\n' +
        '  diffuseColor.rgb *= mix(1.0, mix(0.86, 1.03, gr), gm * uGill); }\n' +
        // canes: thin lines running up the form, wandering a little
        'if (uPat.w > 0.0) { float cu = atan(vObj.z, vObj.x) / 6.2832 * 46.0 + vObj.y * 0.16 + bnNoise(vObj * 0.1) * 0.5;\n' +
        '  float cw = fwidth(cu) * 1.5;\n' +
        '  float cn = (1.0 - smoothstep(0.05, 0.05 + max(cw, 0.06), abs(fract(cu) - 0.5))) * uPat.w * smoothstep(2.0, 6.0, length(vObj.xz));\n' +
        // (the canes are not all one weight)
        '  cn *= 0.55 + 0.45 * step(0.66, fract(floor(cu) / 3.0 + 0.1));\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, uPatCol, cn); bnMark = max(bnMark, cn); }\n' +
        // pearls standing on it: each all of the one colour, whatever is drawn through the bone under it; and solid, where the rest is clear
        'bnBead = smoothstep(0.3, 0.75, vBead);\n' +
        'if (bnBead > 0.0) { diffuseColor.rgb = mix(diffuseColor.rgb, uBead.rgb, bnBead); bnMark = max(bnMark * (1.0 - bnBead), bnBead); }\n' +
        // slime stands on it in beads, no two one size; each is a little lens, and brighter than what it lies on
        'if (uDew > 0.0) { vec3 q = vObj * 0.5 + 11.3; float fw = length(fwidth(q)); vec2 c = bnCells(q);\n' +
        '  float r = 0.14 + 0.34 * bnNoise(q * 0.6 + 2.0);\n' +
        '  bnDew = smoothstep(0.0, 1.0, 1.0 - c.x / r) * uDew * (1.0 - smoothstep(0.2, 0.5, fw));\n' +
        '  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.1 + 0.03, bnDew); }\n' +
        // wet: in patches that spread as it gets wetter, and first at the edge it grew last. Where it is wet it is darker and deeper in colour, as wet bone is
        'if (uWet > 0.0) { bnWet = smoothstep(0.74 - 0.56 * uWet, 0.9 - 0.56 * uWet, bnNoise(vObj * 0.1 + 21.0) + 0.3 * (1.0 - bnAge)) * min(1.0, uWet * 3.0);\n' +
        '  diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.0 + 0.6 * bnWet)) * (1.0 - 0.14 * bnWet); }\n' +
        // a film of slime over all of it: a little milky, with a little of the slime's own colour in it
        'if (uFilm > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.88, 1.0, 0.74) + vec3(0.04, 0.07, 0.0), 0.85 * uFilm);\n' +
        // polished, it is a little deeper in colour, as a stone is when it is wetted; dulled, it is chalked over
        'if (uShine > 0.0) diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.0 + 0.3 * uShine)); else if (uShine < 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.96, 0.93), -0.55 * uShine);\n' +
        // soft, it is not the colour of its skin but that colour gone milky, as gristle is: whitest where it has only just
        // risen, a little of the skin's colour coming into it behind the tip. Nothing is drawn through it yet
        'if (vHard < 1.0) { diffuseColor.rgb = mix(mix(uSoftCol, vec3(0.93, 0.9, 0.87), 0.55 + 0.37 * vFresh), diffuseColor.rgb, vHard); bnMark *= vHard; }')
      // (it is damp in patches, and wettest at the edge it grew last; a bead of slime is as smooth as water)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' +
        'roughnessFactor *= mix(0.6, 1.22, bnNoise(vObj * 0.3 + 5.0)) * mix(1.0, 0.72, uFade * (1.0 - bnAge));\n' +
        'roughnessFactor = mix(0.24, clamp(mix(mix(mix(roughnessFactor, 0.14, 0.85 * uFilm), 0.12, 0.92 * bnWet), 0.03, bnDew), 0.03, 1.0), vHard);\n' +
        // (a pearl is smooth as a drop)
        'roughnessFactor = mix(roughnessFactor, 0.07, bnBead * vHard);')
      // (where it is wet the water on it is a glaze, whatever its own: but nothing dead is wet. See `lit` for `ltDead`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n' +
        '#ifdef USE_CLEARCOAT\n{ float bnGl = bnWet * (1.0 - ltDead); material.clearcoat = max(material.clearcoat, bnGl); material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.1, bnGl);\n' +
        // (and a pearl is glazed, whatever it stands on; where the finish has any mother-of-pearl in it at all, a pale pearl has much)
        '  material.clearcoat = max(material.clearcoat, bnBead); material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.05, bnBead); }\n#endif\n' +
        '#ifdef USE_IRIDESCENCE\nmaterial.iridescence = max(material.iridescence, bnBead * uBead.a);\n#endif')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += mix(uSoftCol, vec3(1.0, 0.97, 0.93), 0.6) * (0.03 + 0.09 * vFresh) * (1.0 - vHard);')
      // the pits and grain tilt the surface (measured a pixel to either side); so do coils, gills, and whatever is drawn through it
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' +
        // (glazed by what it took, its grain is filled: see `lit`)
        '{ float bnD = uDetail * vHard * (1.0 - 0.85 * ltGloss); float h0 = bnRelief(vObj) * bnD;\n' +
        '  float hh = uRidge * 0.07 * sin(vObj.y * 5.4 + bnNoise(vObj * 0.3) * 3.0) + bnMark * 0.16 + bnGill * uGill * 0.24 + bnDew * 0.22;\n' +
        '  vec2 dH = vec2(dFdx(hh), dFdy(hh)) + vec2(bnRelief(vObj + dFdx(vObj)) * bnD - h0, bnRelief(vObj + dFdy(vObj)) * bnD - h0);\n' +
        `  vec3 sx = dFdx(-vViewPosition) * ${GRAIN.toFixed(1)}, sy = dFdy(-vViewPosition) * ${GRAIN.toFixed(1)};\n` +
        '  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);\n' +
        '  float det = dot(sx, r1) * faceDirection;\n' +
        '  normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }\nltMark = bnMark;')
      // what the pores and hollows hide from the room stays in shadow
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' +
        'reflectedLight.indirectDiffuse *= vAO; reflectedLight.indirectSpecular *= vAO * vAO;\n' +
        'reflectedLight.directDiffuse *= mix(1.0, vAO, 0.55); reflectedLight.directSpecular *= mix(1.0, vAO, 0.7);\n' +
        // (polished, it holds more of the lamps and the room, in its glaze and under it; dulled, less; slimed, it glistens)
        // (of the lamps themselves, less than of the room: a lamp doubled in a glaze burns out to white)
        // (polished and slimed at once, it holds what the more of the two gives and a little of the other besides: one gain
        // multiplied by the other burned the whole body out to white, with a halo round it)
        '{ float bnPol = max(uShine, 0.0), bnDull = 1.0 + 0.8 * min(uShine, 0.0);\n' +
        '  float bnRoom = bnDull * (1.0 + max(1.8 * bnPol, 1.4 * uFilm) + 0.3 * min(1.8 * bnPol, 1.4 * uFilm)), bnLamp = bnDull * (1.0 + max(1.2 * bnPol, uFilm) + 0.3 * min(1.2 * bnPol, uFilm));\n' +
        '  reflectedLight.indirectSpecular *= bnRoom; reflectedLight.directSpecular *= bnLamp;\n' +
        '#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect *= bnRoom; clearcoatSpecularDirect *= bnLamp;\n#endif\n}')
      // glass: clear where it faces the eye, solid where it turns edge-on, and whatever is drawn through it stays solid
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' +
        '{ float edge = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        // (and where another body's spores have eaten it clear, it is clear whatever its finish: see `lit`)
        // (a skeleton that is seen into at all is seen into most at the edge it grew last)
        '  float core = uCore * (1.0 - 0.92 * ltClear) * (1.0 - 0.3 * uFade * (1.0 - bnAge) * step(uCore, 0.99));\n' +
        '  float solid = max(max(mix(core, 1.0, edge * edge), bnMark * (1.0 - ltClear)), 1.0 - vHard);\n' +
        // glass is seen by what it reflects: a highlight on it is as solid as on anything, and its rim holds a little light
        '  float lum = dot(gl_FragColor.rgb, vec3(0.3, 0.6, 0.1));\n' +
        // (a highlight, not merely a lit face: lit, a pale skeleton is brighter than paper all over, and a clear one would never be seen into)
        '  solid = max(solid, smoothstep(1.1, 2.6, lum));\n' +
        '  gl_FragColor.rgb += (diffuseColor.rgb * (0.07 + pow(edge, 2.5) * 0.3) * (1.0 - uCore) + vec3(0.85, 0.93, 1.0) * pow(edge, 2.5) * 0.4 * ltClear) * (1.0 - uXray);\n' +
        // (a film of slime is thickest to the eye where the bone turns away: its edges hold what light is on them)
        // (on a bone that is polished as well, its edges are bright already, and hold less more)
        '  gl_FragColor.rgb *= 1.0 + 1.7 * uFilm * (1.0 - 0.6 * max(uShine, 0.0)) * pow(edge, 1.6) * (1.0 - uXray);\n' +
        '  gl_FragColor.a *= mix(solid, 1.0, uXray); }');
  });
  // (what is drawn through it glows under black light, in a colour that sets off the violet of the bone)
  lit(mat, 'bone', MARK_GLOWS[Math.abs(Math.floor(o.pick ?? 0)) % MARK_GLOWS.length]);
  // (a closed wall is all surface where a net is mostly air: so much more of it is marked that each mark glows less, or it would light the room)
  if (o.closed) mat.userData.light.uFl.value.w *= 0.22;
  return mat;
}

/**
 * A skeleton that can be seen through is drawn in two steps, after everything inside it: first
 * only its depth, then its colour where that depth is. So what is inside shows through the
 * nearest bone, and the bone's far side never shows through its near side out of turn.
 * Call it on the mesh once it wears a clear finish. Gives back what to dispose of, or null.
 */
export function seeThrough(mesh: THREE.Mesh): THREE.Material | null {
  const mat = mesh.material as THREE.MeshPhysicalMaterial;
  if (!(mat.userData.clear > 0)) return null;
  // (it grows as the bone grows, so it is there from the first; and it stands a hair behind the bone, so the bone is never lost against it)
  const depth = grown(new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), mat);
  const first = new THREE.Mesh(mesh.geometry, depth);
  first.renderOrder = 10;
  first.frustumCulled = false;
  mesh.renderOrder = 11;
  mat.depthFunc = THREE.LessEqualDepth;
  mesh.add(first);
  // (in the X-ray nothing hides anything)
  first.visible = LIGHT.mode !== 'xray';
  depth.addEventListener('dispose', watch((mode) => { first.visible = mode !== 'xray'; }));
  return depth;
}
