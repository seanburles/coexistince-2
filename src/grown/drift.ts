// What some bodies share with the water, where others have threads.
//
// Nothing is squirted out, and nothing is aimed. What lives in a body is dissolved in it, and a little of that goes through its wall by
// itself, as things go through the skin of a cell: from where there is much of it to where there is little. It comes out by the pores,
// here and there, more on the side of the other one. It hangs in the water between the two, and some of it goes in at the pores of that
// one. So they share it by the water they are in.
//
// It is hardly there, and there is nothing in it that one could name. It is seen as what is alive is seen under a microscope in the dark: soft,
// without an edge, and shining a little by itself. It has the colour that its body has at the place where it came out, whatever that has taken
// in, or lost, by then. It is a few wisps, finer than a hair, that are gone before they have come far, and a few motes in the water about
// them. Which body it comes from is seen only by how it behaves:
//
//   brine   what comes from under a glacier is heavy: its wisps hang down and curl, and there is next to nothing else
//   cells   a river that floods its forest is full of life: a mote draws in about its middle, and there are two
//   salt    a lake that dries leaves salt: its wisps are short, and the motes in them catch the light now and then as they turn
//   gas     an acid pool boils over from below: its wisps rise, and motes that come near to each other run together
//
// The card is told of each only where and when it came out, which way out is there, and where it goes in, if it does: where it is by now it
// finds out for itself. All of it is laid over the finished picture as the specks of the room are (air.ts), and the bone hides what is behind it.

import * as THREE from 'three';
import { DEEP, readied, type Through } from './air';
import type { Sort } from './kinds';
import type { Being } from './live';
import type { Colours } from './palette';
import { clamp, mix } from './sim';

/** Of each sort: how many pores seep at a time; how many motes there are in the water, and how long each lasts, in seconds. And of its wisps: which way they go by themselves, how closely they curl, and how far */
const SORTS: Record<Sort, { wisps: number; many: number; life: number; on: string; turns: number; wide: number }> = {
  brine: { wisps: 3, many: 6, life: 15, on: '.002, -.022, 0.', turns: 5.2, wide: 0.42 }, cells: { wisps: 2, many: 9, life: 18, on: '.002, .001, .001', turns: 4.2, wide: 0.38 },
  salt: { wisps: 2, many: 10, life: 15, on: '.001, -.004, 0.', turns: 6.5, wide: 0.28 }, gas: { wisps: 2, many: 8, life: 15, on: '.001, .030, 0.', turns: 3.6, wide: 0.30 },
};
/** A wisp is a few threads that come out of one pore together, and part. How many, from and to; how long each part of them is seen; every how often another piece is put to them; and for how long a pore seeps, from and to: all in seconds */
const THREADS = [2, 4], SEEN = 13, PIECE = 0.12, SEEPS = [11, 22];
/** the most there ever is of it, against what is usual */
const MOST = 4;
/** how many numbers an opening has: where it is, the way out, the day it is there from, and how likely something leaves by it (out.ts); and how many the card is told of each thing */
export const VENT = 8;
const EACH = 16;

const place = ({ on, turns, wide }: (typeof SORTS)[Sort]) => /* glsl */ `precision highp float; precision highp sampler3D;
in vec2 corner; in vec4 born, way, goal, tint; uniform sampler3D uCloud; uniform mat4 uView, uOther; uniform vec2 uWide, uSize; uniform vec3 uLens; uniform float uNow, uLife;
out vec2 vAt; out float vSoft, vSeen, vFar, vAge, vPoint; flat out float vOdd, vWisp; flat out vec3 vTint; flat out mat3 vTurn; out vec3 vPlace;
float odd(float k) { return fract(way.w * (k * 61.803 + 7.1) + k * .37); }
vec3 odds(float k) { return vec3(odd(k), odd(k + .31), odd(k + .73)) * 2. - 1.; }
// (it goes over from one place to the next without a corner: else a wisp would be bent like a wire)
vec3 waves(vec3 p) { vec3 i = floor(p - .5), f = p - .5 - i; p = (i + .5 + f * f * (3. - 2. * f)) / 32.; return vec3(textureLod(uCloud, p, 0.).r, textureLod(uCloud, p + .37, 0.).r, textureLod(uCloud, p + .71, 0.).r) - .5; }
mat3 turned(vec3 k, float a) { k = normalize(k); float c = cos(a), s = sin(a), d = 1. - c; return mat3(c + k.x * k.x * d, k.y * k.x * d + k.z * s, k.z * k.x * d - k.y * s, k.x * k.y * d - k.z * s, c + k.y * k.y * d, k.z * k.y * d + k.x * s, k.x * k.z * d + k.y * s, k.y * k.z * d - k.x * s, c + k.z * k.z * d); }
// (it comes out so slowly at first that one hardly sees it leave, and the further it is the slower it gets on, as the root of the time, but it never stops. The water carries all that is in one place alike; and each mote is moved about by nothing but chance besides)
vec3 apart = vec3(0.);
vec3 went(float a, float u, float far, vec3 on, float turns, float wide, float aside) {
  float own = tint.w; vec3 p = born.xyz + own * (way.xyz * far * .40 * sqrt(a) * smoothstep(0., 2.6, a) + on * a), q = p * turns / own + vec3(.03, -.09, .05) * uNow + apart; p += own * wide * smoothstep(0., 4., a) * (waves(q) + .55 * waves(q * 2.3 + 4.) + .16 * waves(q * 4.6 + 9.));
  if (aside > 0.) p += own * aside * sqrt(a) * waves(odds(3.) * 15. + vec3(.17, .12, -.14) * a);
  if (goal.w > 0.) { float s = smoothstep(.16, .94, u); p = mix(p, (uOther * vec4(goal.xyz, 1.)).xyz, s * s * (3. - 2. * s)); } return p;
}
// a thing so large, at a place: how many points of the picture that is, and how far the lens spreads it
void lies(vec3 p, float size, float seen, vec3 off) {
  vec3 v = (uView * vec4(p, 1.)).xyz; float z = -v.z; if (z < .15) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float own = size * uLens.z / z, sharp = max(own, 1.1), spread = min(1.1 * uLens.y * abs(z - uLens.x) / z, .05 * uSize.y), all = sharp + spread; vSoft = spread / all; vSeen = seen * min(1., own * own / (sharp * sharp)) * pow(sharp / all, .8); vFar = z; vPoint = 1. / all; vPlace = v;
  vec3 w = v + off; gl_Position = vec4(dot(off, off) > 0. ? w.xy / (-w.z * uWide) : v.xy / (z * uWide) + corner * (all + .5) * 2. / uSize, 0., 1.);
}
// A piece of a thread, from one place to another. (What the lens spreads is as much light as before, over more of the picture: so there is hardly any of it)
void lies(vec3 p, vec3 from, vec3 to, float size, float seen) {
  vec3 v = (uView * vec4(p, 1.)).xyz, v0 = (uView * vec4(from, 1.)).xyz, v1 = (uView * vec4(to, 1.)).xyz; float z = -v.z; if (max(v.z, max(v0.z, v1.z)) > -.15) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float own = size * uLens.z / z, sharp = max(own, 1.), spread = min(1.1 * uLens.y * abs(z - uLens.x) / z, .05 * uSize.y), all = sharp + spread; vSoft = spread / all; vSeen = seen * sqrt(min(1., own / sharp)) * sharp / all; vFar = z; vPoint = 1. / all; vPlace = v;
  vec2 a = v0.xy / (-v0.z * uWide), b = v1.xy / (-v1.z * uWide), d = (b - a) * uSize; float l = length(d); d = l > .01 ? d / l : vec2(1., 0.); gl_Position = vec4(mix(a, b, corner.x * .5 + .5) + vec2(-d.y, d.x) * corner.y * (all + .5) * 2. / uSize, 0., 1.);
}
void main() {
  float own = tint.w, wisp = goal.w < -.5 ? 1. : 0., life = (wisp > 0. ? ${SEEN.toFixed(1)} : uLife) * mix(.72, 1.1, odd(1.)), a = uNow - born.w, u = a / life; vAt = corner; vOdd = way.w; vAge = u; vWisp = wisp; vTint = tint.rgb; vSoft = vSeen = vFar = vPoint = 0.; vPlace = vec3(0.); vTurn = mat3(1.); if (a < 0. || u >= 1. || own <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  // (a wisp: each thread of it goes much as the others do, and yet not quite; it gets broader and fainter, and is gone)
  if (wisp > 0.) { apart = odds(5.) * .055; float far = .42 * mix(.92, 1.08, odd(9.)), h = ${(PIECE * 2).toFixed(2)}, thick = .0052 + .0036 * a * mix(.7, 1.3, odd(2.)); vec3 on = vec3(${on});
    lies(went(a, u, far, on, ${turns.toFixed(1)}, ${wide.toFixed(2)}, 0.), went(max(a - h, 0.), u, far, on, ${turns.toFixed(1)}, ${wide.toFixed(2)}, 0.), went(a + h, u, far, on, ${turns.toFixed(1)}, ${wide.toFixed(2)}, 0.), own * thick, .37 * goal.x * smoothstep(0., 2.6, a) * pow(1. - u, 1.4) * sqrt(.0052 / thick)); return; }
  float there = smoothstep(0., 1.8, a) * (1. - smoothstep(goal.w > 0. ? .88 : .62, 1., u));
  `;
const WAYS: Record<Sort, string> = {
  brine: `lies(went(a, u, .20, vec3(.001, -.008, 0.), 4.6, .24, .16), own * mix(.0070, .0130, odd(2.)), there, vec3(0.)); }`,
  cells: `lies(went(a, u, .20, vec3(.001, .003 * odd(4.), 0.), 2.4, .22, .20), own * mix(.0125, .0205, odd(2.)) * 2.8, there, vec3(0.)); }`,
  salt: `vec3 p = went(a, u, .19, vec3(.001, -.007 - .006 * odd(4.), 0.), 2.4, .20, .18); vTurn = mat3(uView) * turned(odds(2.), 6.28 * odd(6.) + a * mix(.35, .95, odd(7.))); lies(p, own * mix(.0100, .0170, odd(2.)) * 2., there, vec3(0.)); }`,
  gas: `lies(went(a, u, .19, vec3(.001, .013 + .009 * odd(4.), 0.), 2.4, .20, .18), own * mix(.0110, .0180, odd(2.)) * 3., there, vec3(0.)); }`,
};
const SHOW = DEEP + /* glsl */ `
precision highp sampler3D; uniform sampler3D uCloud; uniform vec2 uSize; uniform vec3 uAlive; uniform float uBlack, uXray, uThere, uNow; in vec2 vAt; in float vSoft, vSeen, vFar, vAge, vPoint; flat in float vOdd, vWisp; flat in vec3 vTint; flat in mat3 vTurn; in vec3 vPlace; out vec4 colour;
// (what is just before a wall, or goes into it, fades there: it has no edge)
float before(float soft) { return smoothstep(-.1 * soft, soft, deep(gl_FragCoord.xy / uSize) - vFar); }
// (by the black light what is alive glows of itself, and the X-ray sees little of all this. It is light over light, and hides what is behind it by as much as \`a\`)
void out4(vec3 c, float a, float glow) { c = mix(c, uAlive * glow * a, uBlack); c = mix(c, vec3(.30, .40, .55) * a * .35, uXray); a *= uThere; colour = vec4(c * uThere, a * mix(1., .4, uXray)); }
vec3 paler(float k) { return mix(vTint, vec3(.95, .97, 1.), k); }
// (yellow is far brighter than red or blue: there is so much less of it, that no body gives more light than another)
float even() { return min(1., .44 / dot(vTint, vec3(.30, .55, .15))); }
void wisp() { float along = cos(1.5708 * vAt.x), a = (exp(-3.2 * vAt.y * vAt.y) - .0408) * along * along * vSeen * even() * before(.02); if (a < .0006) discard; out4(paler(.10) * a, a, .5); }
// A soft body: \`d\` is how thick it is at a place. It is cloudy, and that shifts in it, slowly. (It has no ring, and no middle that stands out: it would look like an eye.) Where the lens does not reach there is nothing of it but a disc of its colour
void mote(float d, float much) { float soft = smoothstep(.30, .80, vSoft), disc = smoothstep(1., .30, length(vAt)) * .22, stirs = textureLod(uCloud, (vec3(vAt * 7., uNow * .16) + vOdd * vec3(37., 53., 91.)) / 32., 0.).r; d *= .74 + .52 * stirs; float a = mix(d * much, disc * much, soft) * vSeen * even() * before(.01); if (a < .0015) discard; out4(paler(.10 + .26 * d) * a, a * .8, .9); }
float ball(vec2 p, float r) { return exp(-dot(p, p) / (r * r * .46)); }
`;
const SHOWS: Record<Sort, string> = {
  brine: `void main() { if (vWisp > .5) { wisp(); return; } float r = length(vAt); if (r > 1.) discard; mote(ball(vAt, .62) * smoothstep(1., .7, r), .55); }`,
  // most of them draw in about the middle, and are two, that are never of one size; and some of those do it again
  cells: `void main() { if (vWisp > .5) { wisp(); return; } float r = length(vAt); if (r > 1.) discard; vec2 p = vAt * 2.8; float o = vOdd, parts = step(.20, fract(o * 17.3)), s = parts * smoothstep(.16, .56, vAge), s2 = parts * step(.55, fract(o * 29.7)) * smoothstep(.52, .88, vAge), t = 6.2832 * fract(o * 53.1) + (fract(o * 7.7) - .5) * 1.8 * vAge; vec2 e = vec2(cos(t), sin(t)), f = vec2(-e.y, e.x); p += .10 * vec2(sin(p.y * 2.1 + o * 41. + uNow * .31), sin(p.x * 2.4 + o * 67. - uNow * .27));
    float ra = mix(1., .82, s), rb = mix(1., mix(.54, .70, fract(o * 11.9)), s); vec2 A = -e * s * .66, B = e * s * .92, fa = f * s2 * ra * .66; float d = max(1. - (1. - ball(p - A - fa, ra * mix(1., .80, s2))) * (1. - ball(p - A + fa, ra * mix(1., .64, s2))), 0.); d = max(d, ball(p - B, rb)) + .5 * min(d, ball(p - B, rb)) * (1. - s); mote(min(d, 1.) * smoothstep(1., .8, r), .52); }`,
  // a sliver, that is seen best when the light falls on it
  salt: `void main() { if (vWisp > .5) { wisp(); return; } float r = length(vAt); if (r > 1.) discard; vec2 e = vTurn[0].xy; float l = length(e); e /= max(l, 1e-3); vec2 p = vec2(dot(vAt, e), dot(vAt, vec2(-e.y, e.x))) * 2.; float d = exp(-(p.x * p.x / (.16 + .60 * l * l) + p.y * p.y / .13)), lit = pow(max(dot(normalize(vTurn[2]), normalize(vec3(-.40, .62, .68))), 0.), 7.); mote(d * smoothstep(1., .7, r), .26 + .74 * lit); }`,
  // two of them, that come near to one another, and are one
  gas: `void main() { if (vWisp > .5) { wisp(); return; } float r = length(vAt); if (r > 1.) discard; vec2 p = vAt * 3.; float o = vOdd, two = step(.25, fract(o * 17.3)), t = 6.2832 * fract(o * 53.1) + (fract(o * 7.7) - .5) * 1.6 * vAge, at = mix(.34, .58, fract(o * 3.3)), near = smoothstep(0., at, vAge), one = smoothstep(at - .06, at + .10, vAge), rb = mix(.52, .74, fract(o * 11.9)); vec2 e = vec2(cos(t), sin(t));
    float ra = mix(1., sqrt(1. + rb * rb), one * two), a = ball(p + e * two * .3 * (1. - one), ra), b = two * (1. - one * .6) * ball(p - e * mix(mix(1.75, .95, near), 0., one), rb); mote(min(1., max(a, b) + .5 * min(a, b)) * smoothstep(1., .8, r), .46); }`,
};

/** how things stand with a body that shares something with the water */
export interface Sending {
  being: Being; day: number; /** where its openings are, as it lies in itself (VENT numbers to each); and its living end, for as long as there are none */ vents: Float32Array; front: ArrayLike<number>;
  /** how large it is by now, against a grown one: what comes out of a small body is small */ size: number; /** how much of it there is: usually one */ much: number; /** what colour it has at a place, as it lies in itself, as light; and a number by chance for what is never quite the same there */ colour: (x: number, y: number, z: number, lot: number) => ArrayLike<number>;
  /** the other one: how much it is drawn to that (less than nothing: it keeps from it), and the openings of that one */ feels: number; other?: { being: Being; vents: Float32Array; day: number } | null;
}
/** one thread of a wisp: a number of its own, and how far beside the others it comes out, and which way */
interface Thread { odd: number; beside: number[]; way: number[] }
const V = () => new THREE.Vector3();
/** a colour of light as it is on a screen */
const shown = (c: ArrayLike<number>) => { const s = [0, 1, 2].map((i) => clamp(c[i]) ** (1 / 2.2)), grey = 0.3 * s[0] + 0.55 * s[1] + 0.15 * s[2]; return s.map((v) => clamp(grey + (v - grey) * 1.25)); };
/** The colour that a body has of its own, as long as no other has given it any: no two places of it are quite alike. (What is alive has most of its colour from the light that has gone through it) */
export const ownColour = (c: Pick<Colours, 'uHigh' | 'uAmber' | 'uInk'>, lot: number): number[] => c.uHigh.map((v, i) => mix(v, c.uAmber[i], 0.10 + 0.55 * lot) * mix(1, c.uInk[i], 0.6));

/** how much of it a hand asks for (from -1 to 1): none, or as usual, or three times that */
export const asked = (v = 0): number => (v < 0 ? 1 + Math.max(-1, v) : 1 + 2 * Math.min(1, v));

/** what one body has in the water */
export class Drift {
  readonly mesh: THREE.Mesh; readonly sort: Sort; private all: Drifts; private a: Float32Array; private put: THREE.InstancedInterleavedBuffer; /** the first so many are for the pieces of its wisps, and the rest for its motes; and where in each of the two the next is told of */ private fine: number; private few: number; private next = [0, 0]; private owed = 0;
  /** the pores that seep just now: which, from when on and how long; the threads that come out of it, each a little beside the others; and when the next piece of them is due */ private seeps: { at: number; from: number; lasts: number; lot: number; next: number; threads: Thread[] }[] = []; private begun = false;
  /** when any of it was last taken in by the other one, and at which of its openings; and how much is on its way */ arrives: { at: THREE.Vector3; when: number }[] = [];
  readonly u: Record<string, { value: any }>;
  constructor(all: Drifts, sort: Sort, colours: Colours) {
    const { wisps, many, life } = SORTS[sort]; this.all = all; this.sort = sort; this.fine = Math.ceil(wisps * MOST * 1.1 * (THREADS[0] + THREADS[1]) / 2 * SEEN * 1.1 / PIECE); this.few = Math.ceil(many * MOST * 1.2); const most = this.fine + this.few; this.a = new Float32Array(most * EACH).fill(-1e3); this.put = new THREE.InstancedInterleavedBuffer(this.a, EACH).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('corner', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = most; ['born', 'way', 'goal', 'tint'].forEach((name, i) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.put, 4, i * 4)));
    this.u = { ...all.u, uOther: { value: new THREE.Matrix4() }, uLife: { value: life }, uThere: { value: 1 }, uAlive: { value: V().set(...colours.uAlive) } };
    this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: place(SORTS[sort]) + WAYS[sort], fragmentShader: SHOW + SHOWS[sort], uniforms: this.u as never, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false;
  }
  colour(colours: Colours) { this.u.uAlive.value.set(...colours.uAlive); }
  /** which of the openings are there on a day, the more likely the more they face a way */
  private open(v: Float32Array, day: number, way: THREE.Vector3 | null, much: number): [number, number][] { const all: [number, number][] = []; for (let i = 0; i < v.length; i += VENT) { if (v[i + 6] + 0.6 > day) continue; const f = way ? v[i + 3] * way.x + v[i + 4] * way.y + v[i + 5] * way.z : 0, w = (0.3 + v[i + 7]) * (way ? Math.exp(1.9 * much * f) : 1); if (w > 0.02) all.push([i, w]); } return all; }
  private one(all: [number, number][]): number { let sum = 0; for (const [, w] of all) sum += w; let at = Math.random() * sum; for (const [i, w] of all) { at -= w; if (at <= 0) return i; } return all.length ? all[all.length - 1][0] : -1; }

  /** time goes by: a little of it goes through the wall */
  step(dt: number, s: Sending) {
    const { wisps, many, life } = SORTS[this.sort], { being: B, other: O } = s, now = this.all.time; if (O) O.being.matrix(this.u.uOther.value); if (dt <= 0) return; this.arrives = this.arrives.filter((a) => a.when > now - 1);
    const much = clamp(s.much, 0, MOST), drawn = s.feels > 0.05 && !!O, way = O && Math.abs(s.feels) > 0.05 ? O.being.at.clone().sub(B.at).normalize().applyQuaternion(B.way.clone().invert()) : null, first = [...this.next]; let mine: [number, number][] | null = null; const pore = () => this.one((mine ??= this.open(s.vents, s.day, way, s.feels)));
    // (a pore seeps for a while, and then another does. In the beginning they are at it already, each as far as chance would have it)
    this.seeps = this.seeps.filter((p) => now < p.from + p.lasts); const want = much > 0.05 ? Math.max(1, Math.round(wisps * much)) : 0;
    while (this.seeps.length < want) { const at = pore(), lasts = SEEPS[0] + (SEEPS[1] - SEEPS[0]) * Math.random(), from = now - (this.begun ? 0 : Math.random() * lasts * 0.6), some = () => Math.random() - 0.5; this.seeps.push({ at, lasts, from, lot: Math.random(), next: from, threads: Array.from({ length: Math.round(mix(THREADS[0] - 0.4, THREADS[1] + 0.4, Math.random())) }, () => ({ odd: Math.random(), beside: [some(), some(), some()], way: [some(), some(), some()] })) }); } this.begun = true;
    for (const p of this.seeps) if (p.next <= now) { const tint = this.tint(s, p.at, p.lot); for (; p.next <= now; p.next += PIECE) { const t = p.next - p.from, much = Math.min(1, 1.6 * Math.sin(Math.PI * clamp(t / p.lasts))); for (const y of p.threads) this.leaves(p.at, tint, s, p.next, null, y, much * (0.55 + 0.45 * Math.sin(t * (0.7 + 0.8 * y.odd) + y.odd * 40))); } }
    // the motes: one now and then. Of those that come out on the side of the other one, when they are drawn to each other, a good half goes in there
    this.owed = Math.min(this.owed + many / life * much * dt, 3); if (this.owed >= 1) { const theirs = drawn ? this.open(O!.vents, O!.day, B.at.clone().sub(O!.being.at).normalize().applyQuaternion(O!.being.way.clone().invert()), 1) : [];
      for (; this.owed >= 1; this.owed--) { const at = pore(); this.leaves(at, this.tint(s, at, Math.random()), s, now, theirs.length && Math.random() < 0.62 * clamp(s.feels * 1.4) ? theirs : null); } }
    this.put.clearUpdateRanges(); let told = false; for (const i of [0, 1]) if (this.next[i] !== first[i]) { told = true; const from = i * this.fine; if (this.next[i] > first[i]) this.put.addUpdateRange((from + first[i]) * EACH, (this.next[i] - first[i]) * EACH); else { this.put.clearUpdateRanges(); this.put.addUpdateRange(0, this.a.length); break; } } if (told) this.put.needsUpdate = true;
  }
  /** the colour it has where a pore is: that of what lives just behind it */
  private tint(s: Sending, k: number, lot: number): number[] { const v = s.vents, n = 0.05 * s.size; return shown(k < 0 ? s.colour(s.front[0], s.front[1], s.front[2], lot) : s.colour(v[k] - n * v[k + 3], v[k + 1] - n * v[k + 4], v[k + 2] - n * v[k + 5], lot)); }
  /** one more has come out: a piece of a thread, and how much of it there is; or, without a thread, a mote */
  private p = V(); private q = V();
  private leaves(k: number, tint: number[], s: Sending, when: number, theirs: [number, number][] | null, thread?: Thread, much = 1) {
    const { p, q, a } = this, { being: B, other: O, vents: v } = s, as = thread ? 0 : 1, o = (as * this.fine + this.next[as]) * EACH, spread = thread ? 0.22 : 0.7, aside = (thread ? 0.016 : 0.010) * s.size;
    if (k >= 0) { p.set(v[k], v[k + 1], v[k + 2]); q.set(v[k + 3], v[k + 4], v[k + 5]); } else { p.set(s.front[0], s.front[1], s.front[2]); q.copy(p).sub(B.pivot).normalize(); if (q.lengthSq() < 0.5) q.set(0, 1, 0); }
    p.addScaledVector(q, -0.010 * s.size); (['x', 'y', 'z'] as const).forEach((c, i) => { q[c] += spread * (thread ? thread.way[i] : Math.random() - 0.5); p[c] += aside * (thread ? thread.beside[i] : Math.random() - 0.5); }); q.normalize().applyQuaternion(B.way); B.without(p);
    a[o] = p.x; a[o + 1] = p.y; a[o + 2] = p.z; a[o + 3] = when; a[o + 4] = q.x; a[o + 5] = q.y; a[o + 6] = q.z; a[o + 7] = thread ? thread.odd : Math.random(); a[o + 8] = much; a[o + 11] = as - 1; a[o + 12] = tint[0]; a[o + 13] = tint[1]; a[o + 14] = tint[2]; a[o + 15] = s.size;
    // (it goes in at a pore that is near: of a few that chance offers, the nearest)
    if (theirs) { let best = -1, least = Infinity; const at = this.q; for (let i = 0; i < 5; i++) { const m = this.one(theirs), d = O!.being.without(at.set(O!.vents[m], O!.vents[m + 1], O!.vents[m + 2])).distanceTo(p); if (d < least) { least = d; best = m; } } for (let c = 0; c < 3; c++) a[o + 8 + c] = O!.vents[best + c]; a[o + 11] = 1; this.arrives.push({ at: V().set(a[o + 8], a[o + 9], a[o + 10]), when: when + SORTS[this.sort].life * 0.82 }); }
    this.next[as] = (this.next[as] + 1) % (as ? this.few : this.fine);
  }
  /** none of it is there any more */ clear() { for (let i = 3; i < this.a.length; i += EACH) this.a[i] = -1e3; this.put.clearUpdateRanges(); this.put.needsUpdate = true; this.seeps = []; this.begun = false; this.arrives = []; this.owed = 0; }
  leave() { this.all.leave(this); }
}

/** and all that is in the water of a room */
export class Drifts {
  time = 0; readonly u: Record<string, { value: any }>; private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private none = new THREE.Camera(); readonly list: Drift[] = []; /** how much of it is seen */ much = 1;
  constructor(r: THREE.WebGLRenderer, cloud: THREE.Data3DTexture) { this.r = r; this.u = { uCloud: { value: cloud }, uDepth: { value: null }, uRange: { value: new THREE.Vector2(1, 9) }, uView: { value: new THREE.Matrix4() }, uWide: { value: new THREE.Vector2(1, 1) }, uSize: { value: new THREE.Vector2(1, 1) }, uLens: { value: V() }, uNow: { value: 0 }, uBlack: { value: 0 }, uXray: { value: 0 } }; }
  make(sort: Sort, colours: Colours): Drift { const d = new Drift(this, sort, colours); d.mesh.visible = false; this.scene.add(d.mesh); this.list.push(d); void this.warm().then(() => { d.mesh.visible = true; }, () => { d.mesh.visible = true; }); return d; }
  /** makes ready what is in it by now */ warm(): Promise<unknown> { return readied(this.r, this.scene, this.none); }
  leave(d: Drift) { const i = this.list.indexOf(d); if (i >= 0) this.list.splice(i, 1); this.scene.remove(d.mesh); d.mesh.geometry.dispose(); (d.mesh.material as THREE.Material).dispose(); }
  /** something else that is laid over the picture with them (veil.ts) */ add(m: THREE.Mesh) { this.scene.add(m); } remove(m: THREE.Mesh) { this.scene.remove(m); }
  by(black: number, xray: number) { this.u.uBlack.value = black; this.u.uXray.value = xray; }
  step(dt: number) { this.time += dt; }
  /** it is laid over what is in the canvas */
  draw(s: Through, w: number, h: number) {
    if (this.much <= 0 || !this.scene.children.length) return; const { u, r } = this, { camera: cam } = s, tan = Math.tan(cam.fov * Math.PI / 360) / cam.zoom; u.uNow.value = this.time;
    u.uDepth.value = s.depth; u.uRange.value.set(s.near, s.far); u.uView.value.copy(cam.matrixWorld).invert(); u.uWide.value.set(tan * w / h, tan); u.uSize.value.set(w, h); u.uLens.value.set(s.focus, s.open / s.focus / tan * h / 2, h / 2 / tan); for (const d of this.list) d.u.uThere.value = this.much;
    r.setRenderTarget(null); r.render(this.scene, this.none);
  }
}
