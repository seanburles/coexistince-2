// How a grown body is seen: as through a macro lens, in a dark room, with soft lamps mostly behind it.
//
// One picture is the average of many exposures. For each of them the lens looks from another point of its opening, one
// lamp is lit at another point of its face, and matter that lets light by is there or not there by chance. No exposure is
// more than a plain hard drawing; together they have what a photograph has: a depth that is in focus and one that is
// not, shadows as soft as the lamp is large, and threads that can be seen through.
//
// That takes a moment, and nothing may move meanwhile. So as long as something moves another picture is shown, which
// is made in one go (live.ts), and the photograph is laid over that when it is done.

import * as THREE from 'three';
import { Air, readied } from './air';
import { Drifts } from './drift';
import type { Matter, Still } from './body';
import type { Closer } from './closer';
import { even } from './even';
import { Live, patched, type Being } from './live';
import type { Out } from './out';
import { SAC_STUFF, SAC_V } from './sacs';
import { since } from './raw';
import type { Soft } from './soft';
import { clouds, HEAD, HELD, LAMPS, LETS, ROOM, SHADE_F, STUFF, THROUGH, tuning } from './stuff';
import { THREAD_STUFF, THREAD_V } from './threads';
import { WEB_STUFF, WEB_V } from './webs';

/** which lamp is lit at each exposure of sixteen: 4 is the room. Each has as many as the grain asks for that it leaves in the picture: the two behind the body leave most by far, and the room hardly any */
const ROUND = [0, 1, 2, 0, 1, 3, 0, 1, 0, 2, 1, 0, 4, 1, 2, 0];

/** How chance is dealt over the exposures of a lamp: whether a thread that can be seen through is there; a point on the lamp (two), on the lens (two) and within the pixel (two). It was found by a search, as the set whose picture is clean soonest: with some that are copies of one another it never is */
const DEAL = [0.5868104, 0.3116902, 0.6408905, 0.194042, 0.2869425, 0.3898142, 0.7464339];

/** Over the pixels it is dealt in an order without lines (even.ts), and that is moved on after so many turns of a lamp: so no pixel is left with a run of bad luck */
const MOVES = 20;

const COMMON = HEAD + /* glsl */ `
uniform mat4 uView, uLens, uShade; uniform vec3 uEye, uLampAt, uLampAim, uLampTint; uniform float uLampPower, uLampWet, uRoom, uNear, uFar, uSeed, uTurn, uShare, uPoint;`;

const VERTEX = COMMON + HELD + /* glsl */ `
in vec3 position; in vec3 normal; in vec4 kind; out vec3 vP, vN; out vec4 vK;
void main() { vP = position; vN = normal; vK = kind; heldOf(kind.z, vK.z); gl_Position = uLens * uView * vec4(position, 1.); }`;
/** (of bone the third number says more than how warm it is there, and is left as it is) */
const BONE_V = VERTEX.replace(' heldOf(kind.z, vK.z);', '');
const SHADE_V = /* glsl */ `precision highp float; uniform mat4 uShade; in vec3 position; in vec4 kind; out float vFilm, vSince; void main() { gl_Position = uShade * vec4(position, 1.); vFilm = ${LETS}; vSince = ${since('kind.y')}; }`;

const LIGHT = COMMON + THROUGH + STUFF + /* glsl */ `
in vec3 vP, vN; in vec4 vK; out vec4 colour; void sized() { point_ = distance(uEye, vP) * uPoint; }
uniform sampler2D uBoneShade, uFleshShade, uEven; uniform float uTexel; uniform vec2 uShift;
float scattered(int x, int y) { return texelFetch(uEven, (ivec2(gl_FragCoord.xy + uShift) + ivec2(x, y)) & 63, 0).r; }
float lottery(float layer) { return fract(scattered(int(layer) * 19, int(layer) * 43) + uTurn * ${DEAL[0]} + uSeed * .125 + layer * .31); } // evenly dealt among neighbouring points, and for each lamp from one of its turns to the next
void cover(float a, float layer) { if (a < lottery(layer)) discard; }
float far(float z) { return uNear * uFar / (uFar - z * (uFar - uNear)); }
// how much of the lamp's light comes this far, and through how much flesh it has come
void way(vec3 P, vec3 N, out float bone, out float flesh) {
  vec4 q = uShade * vec4(P + N * .0022, 1.); vec3 s = q.xyz / q.w * .5 + .5; float here = far(s.z);
  vec2 j = (fract(vec2(scattered(29, 7), scattered(11, 37)) + uTurn * vec2(.41421356, .73205081)) - .5) * uTexel * 2.4;                       // (in an order that is not the lens's: else the two go in step, and a weave is left that never averages out)
  float b = far(texture(uBoneShade, s.xy + j).r), f = far(texture(uFleshShade, s.xy + j * 1.6).r);
  bone = smoothstep(.0016, .0065, here - b); flesh = max(here - f - .004, 0.);
}
vec3 lamp(vec3 P, out vec3 L) {
  if (uRoom > 0.) { L = uLampAim; return uLampTint * uLampPower * uShare; }
  L = uLampAt - P; float d = dot(L, L); L /= sqrt(d); return uLampTint * uLampPower * max(dot(-L, uLampAim), 0.) / (PI * d) * uShare;
}`;

const BONE_F = LIGHT + /* glsl */ `
void main() {
  if (${since('vK.y')} < 0.) discard; vec3 V = normalize(uEye - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;   // (that is still to come)
  sized(); Bone s = boneOf(vP, N, V, vec4(vK.x, max(vK.y, 0.), vK.zw)); cover(s.seen, 1.);
  vec3 L, E = lamp(vP, L); float b, m; way(vP, s.N, b, m); vec3 by = E * toBone(b, m, s.old, s.soft);
  colour = vec4((uRoom > 0. ? boneRoom(s, by * (.5 + .5 * dot(s.N, L))) : boneLit(s, V, L, by, 1. - .8 * b, 0.)) + s.own, 1.);
}`;
const FLESH_F = LIGHT + /* glsl */ `
void main() {
  vec3 V = normalize(uEye - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
  sized(); Flesh s = fleshOf(vP, N, V, vK); cover(s.seen, 3.);
  vec3 L, E = lamp(vP, L); float b, m; way(vP, s.N, b, m);
  colour = vec4((uRoom > 0. ? fleshRoom(s, E * toFlesh(b, m, .5) * (.42 + .42 * dot(s.N, L))) : fleshLit(s, V, L, E * toFlesh(b, m, .9), E * toFlesh(b, m, .75), E * toWet(b, m) * uLampWet, 0.)) + s.own, 1.);
}`;
const FILM_F = LIGHT + /* glsl */ `
void main() {
  vec3 V = normalize(uEye - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N; float a = filmOf(N, V, vK.x);
  vec3 L, E = lamp(vP, L); float b, m; way(vP, N, b, m);
  colour = vec4(filmLit(N, V, L, E * (1. - .7 * b) * exp(-m * uThick), uRoom > 0. ? 0. : 1., a, vK.x, 0.), a);
}`;

/** The sacs. They are laid over what is behind them, and not left to chance; and so that they pass for those of the moving picture, a lamp is to their wet skin what it is there: one soft face */
const SACK_V = COMMON + SAC_V + /* glsl */ `
out vec3 vP, vN; out vec4 vK; out vec2 vFoot;
void main() { vP = vN = vec3(1.); vK = vec4(0.); vFoot = vec2(0.); if (!laid() || (sacOf(int(at.w + .5)).there > 2.5 && dot(gOut, uEye - gC) < 0.)) { gl_Position = vec4(2., 2., 2., 1.); return; } vP = gP; vN = gN; vK = gK; vFoot = gFoot; gl_Position = uLens * uView * vec4(gP, 1.); }`;
const SACK_F = LIGHT + SAC_STUFF + /* glsl */ `
uniform vec3 uLampMid; uniform float uLampWide; in vec2 vFoot;
void main() {
  sized(); vec3 V = normalize(uEye - vP); Sack s = sackOf(vP, normalize(vN), V, vK); vec3 L, E = lamp(vP, L), sum; float b, m; way(vP, s.N, b, m);
  if (uRoom > 0.) sum = s.c / PI * E * toFlesh(b, m, .5) * (.42 + .42 * dot(s.N, L)) * (s.wall + .5 * s.full * mix(.72, .20, s.clear)) * uDay;
  else {
    vec3 at = uLampMid - vP; float d = dot(at, at), wet = toWet(b, m), size = uLampWide * uLampWide; at /= sqrt(d); E = uLampTint * uLampPower * uShare * max(dot(-at, uLampAim), 0.) / (PI * d);
    sum = sackLit(s, V, at, E * toFlesh(b, m, .82), E * wet * uLampWet, uLampTint * uLampPower * uShare / (PI * PI * size) * pane(vP, reflect(-V, s.N), uLampMid, uLampAim, uLampWide) * wet, size / (9. * d));
  }
  colour = vec4(s.own + sum, sackSeen(s)) * footOf(vK.x, vFoot);
}`;

/** and the threads, that way too */
const FINE_V = COMMON + THREAD_V + /* glsl */ `
out vec3 vP, vN; out vec4 vK; out vec2 vTurn; flat out vec3 vLight;
void main() { int i = int(at.z + .5); vTurn = vec2(1., 0.); vP = vN = vec3(1.); vK = vec4(0.); vLight = vec3(0.); if (!laidAs(1.1 * distance(uEye, node(i, 10, 0).xyz) * uPoint)) { gl_Position = vec4(2., 2., 2., 1.); return; } vP = gP; vN = gN; vK = gK; vTurn = gTurn; vLight = vec3(gLong, node(i, 1, 2).zw); gl_Position = uLens * uView * vec4(gP, 1.); }`;
const FINE_F = LIGHT + THREAD_STUFF + /* glsl */ `
uniform vec3 uLampMid; uniform float uLampWide; in vec2 vTurn; flat in vec3 vLight;
void main() {
  vec3 V = normalize(uEye - vP), N = normalize(vN); sized(); Fine s = fineOf(vP, N, V, vK, vTurn, vLight.x, vLight.y, vLight.z, fwidth(vK.x) * vLight.x); vec3 L, E = lamp(vP, L), sum; float b, m; way(vP, N, b, m);
  if (uRoom > 0.) sum = s.c / PI * E * toFlesh(b, m, .5) * (.42 + .42 * dot(N, L)) * s.seen * uDay;
  else { vec3 at = uLampMid - vP; float d = dot(at, at); at /= sqrt(d); E = uLampTint * uLampPower * uShare * max(dot(-at, uLampAim), 0.) / (PI * d); sum = fineLit(s, V, at, E * toFlesh(b, m, .82), E * toWet(b, m) * uLampWet, uLampWide * uLampWide / (9. * d)); }
  colour = vec4(s.own + sum, s.seen);
}`;

/** The sheets. Of them that is there by chance which can be seen through: so they stand among the bone and before and behind one another as they do in the room */
const WEBS_V = COMMON + '\n#define PATCHED\n' + WEB_V + /* glsl */ `
out vec3 vP, vN, vRest; out vec4 vK, vWeb, vOn, vOut; out vec2 vEdge;
void main() { vP = vN = vRest = vec3(1.); vK = vWeb = vOn = vOut = vec4(0.); vEdge = vec2(0.); if (!laid()) { gl_Position = vec4(2., 2., 2., 1.); return; } vP = gP; vN = gN; vWeb = gWeb; vEdge = gEdge; vOn = gOn; vOut = gOut; vRest = gRest; gl_Position = uLens * uView * vec4(gP, 1.); }`;
const WEBS_F = LIGHT + WEB_STUFF + /* glsl */ `
in vec4 vWeb, vOn, vOut; in vec2 vEdge; in vec3 vRest;
void main() {
  vec3 V = normalize(uEye - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N; sized(); Web s = webOf(vP, vRest, N, V, vWeb, vEdge, vOn, vOut); cover(s.seen, 5. + 1.37 * vWeb.w);
  vec3 L, E = lamp(vP, L); float b, m; way(vP, N * sign(dot(N, L) + 1e-6), b, m);
  colour = vec4((uRoom > 0. ? webRoom(s, E * toFlesh(b, m, .5) * .5) : webLit(s, V, L, E * toFlesh(b, m, .82), E * toWet(b, m) * mix(1., uLampWet, .5), 0.)) + s.own, 1.);
}`;

const SHEET_V = /* glsl */ `precision highp float; in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }`;
const MEAN_F = /* glsl */ `precision highp float; precision highp sampler2D; out vec4 colour; uniform sampler2D uOne, uMean; uniform float uPart, uMost;
void main() { ivec2 q = ivec2(gl_FragCoord.xy); colour = vec4(mix(texelFetch(uMean, q, 0).rgb, min(texelFetch(uOne, q, 0).rgb, uMost), uPart), 1.); }`;
// the light of a picture is turned into the colours of a screen as film does it: bright colour goes pale and does not clip (Troy Sobotka's AgX, as three.js has it)
const FINISH_F = /* glsl */ `precision highp float; precision highp sampler2D; out vec4 colour; uniform sampler2D uMean, uLive, uShone; uniform vec2 uSize; uniform float uShine, uDone, uExpose, uGrain, uSeed, uPunch, uRich, uGain;
vec3 agx(vec3 c) {
  const mat3 IN = mat3(.856627153315983, .137318972929847, .11189821299995, .0951212405381588, .761241990602591, .0767994186031903, .0482516061458583, .101439036467562, .811302368396859);
  const mat3 OUT = mat3(1.1271005818144368, -.1413297634984383, -.14132976349843826, -.11060664309660323, 1.157823702216272, -.11060664309660294, -.016493938717834573, -.016493938717834257, 1.2519364065950405);
  const mat3 WIDE = mat3(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956), BACK = mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187);
  c = IN * (WIDE * c); c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0., 1.);
  vec3 x2 = c * c, x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232;
  c = pow(max(c * uGain, 0.), vec3(uPunch)); float y = dot(c, vec3(.2126, .7152, .0722)); c = y + (c - y) * uRich;      // more depth, and more colour
  c = OUT * c; c = BACK * pow(max(c, 0.), vec3(2.2)); return clamp(c, 0., 1.);
}
float chance(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec3 now = uDone < 1. ? textureLod(uLive, gl_FragCoord.xy / uSize, 0.).rgb : vec3(0.); if (uShine > 0.) now += uShine * textureLod(uShone, gl_FragCoord.xy / uSize, 0.).rgb; vec3 c = uDone > 0. ? mix(now, texelFetch(uMean, ivec2(gl_FragCoord.xy), 0).rgb, uDone) : now; c = agx(c * uExpose); c = mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c));
  c += (chance(gl_FragCoord.xy + uSeed) + chance(gl_FragCoord.xy + uSeed + 71.) - 1.) * uGrain * sqrt(dot(c, vec3(.3, .59, .11)));
  colour = vec4(c, 1.);
}`;

/** a surface that lies on the card at three times: see `lay` */
export interface Laid { mesh: THREE.Mesh; at: Partial<Record<'position' | 'normal' | 'kind' | 'raw', WebGLBuffer[]>>; fill(name: 'position' | 'normal' | 'kind' | 'raw', time: number, all: Float32Array, from: number, many: number): void; drop(): void }
export interface Seen { camera: THREE.PerspectiveCamera; target: THREE.Vector3; /** how far from the lens it is sharp, and how wide the lens is open */ focus: number; open: number }
const part = (n: number, i: number) => (n * DEAL[i] + 0.5) % 1;

export class LookAt {
  readonly renderer: THREE.WebGLRenderer;
  readonly bone = new THREE.Group(); readonly flesh = new THREE.Group(); readonly film = new THREE.Group(); private out = new THREE.Group();
  /** what every part of it answers to */
  readonly tune = tuning();
  /** and how the picture is developed: how deep its shadows are, how full its colour, and how bright */
  readonly film35 = { uPunch: { value: 1.82 }, uRich: { value: 1.24 }, uGain: { value: 1.15 } };
  expose = 1; count = 0; /** how many exposures it can add up: fewer where the machine keeps only half as many figures */ readonly most: number; private deep: boolean; private tick = 0; private w = 0; private h = 0;
  private u: Record<string, { value: unknown }>; private scene = new THREE.Scene(); private shade = new THREE.Scene(); private one!: THREE.WebGLRenderTarget; private mean!: THREE.WebGLRenderTarget[];
  private boneShade: THREE.WebGLRenderTarget; private fleshShade: THREE.WebGLRenderTarget; private shadeStuff: THREE.RawShaderMaterial; private stuffs: Record<'bone' | 'flesh' | 'film', THREE.RawShaderMaterial>;
  private sheet: THREE.Mesh; private sheets = new THREE.Scene(); private avg: THREE.RawShaderMaterial; private finish: THREE.RawShaderMaterial; private none = new THREE.Camera();
  /** the picture that is shown as long as something moves */ readonly live: Live;
  /** what there is in the room besides: it is laid over either picture. (Nothing of it, unless it is asked for) */ readonly air: Air; /** and what the bodies send out into it */ readonly drifts: Drifts; private seen: Seen | null = null;
  readonly centre = new THREE.Vector3(); get radius() { return this.live.first.radius; } set radius(r: number) { this.live.first.radius = r; }

  constructor(canvas: HTMLCanvasElement, shadeSize = 2048) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }));
    r.autoClear = false; r.info.autoReset = false;
    this.deep = !!r.getContext().getExtension('EXT_color_buffer_float'); if (!this.deep) r.getContext().getExtension('EXT_color_buffer_half_float'); this.most = this.deep ? 4000 : 160;
    const map = () => { const t = new THREE.WebGLRenderTarget(shadeSize, shadeSize, { depthTexture: new THREE.DepthTexture(shadeSize, shadeSize, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); return t; };
    this.boneShade = map(); this.fleshShade = map();
    this.u = {
      uView: { value: new THREE.Matrix4() }, uLens: { value: new THREE.Matrix4() }, uShade: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uLampAt: { value: new THREE.Vector3() }, uLampAim: { value: new THREE.Vector3() }, uLampMid: { value: new THREE.Vector3() }, uLampWide: { value: 1 }, uPoint: { value: 1e-3 }, uLampTint: { value: new THREE.Vector3() },
      uLampPower: { value: 1 }, uLampWet: { value: 1 }, uRoom: { value: 0 }, uNear: { value: 1 }, uFar: { value: 9 }, uSeed: { value: 0 }, uShare: { value: 1 }, uTurn: { value: 0 }, uBoneShade: { value: this.boneShade.depthTexture }, uFleshShade: { value: this.fleshShade.depthTexture }, uCloud: { value: clouds() }, uEven: { value: null }, uShift: { value: new THREE.Vector2() }, uTexel: { value: 1 / shadeSize }, ...this.tune,
    };
    const make = (fragmentShader: string, more: object = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader, uniforms: this.u as never, side: THREE.DoubleSide, ...more });
    this.stuffs = { bone: make(BONE_F, { vertexShader: BONE_V }), flesh: make(FLESH_F), film: make(FILM_F, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }) };
    this.shadeStuff = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SHADE_V, fragmentShader: SHADE_F, uniforms: { uShade: this.u.uShade } as never, side: THREE.DoubleSide, colorWrite: false });
    this.scene.add(this.flesh, this.bone, this.film, this.out);
    const plane = new THREE.BufferGeometry(); plane.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const flat = { glslVersion: THREE.GLSL3, vertexShader: SHEET_V, depthTest: false, depthWrite: false };
    this.avg = new THREE.RawShaderMaterial({ ...flat, fragmentShader: MEAN_F, uniforms: { uOne: { value: null }, uMean: { value: null }, uPart: { value: 1 }, uMost: { value: 9 } } });
    this.finish = new THREE.RawShaderMaterial({ ...flat, fragmentShader: FINISH_F, uniforms: { uMean: { value: null }, uLive: { value: null }, uShone: { value: null }, uShine: { value: 0 }, uDone: { value: 1 }, uSize: { value: new THREE.Vector2(1, 1) }, uExpose: { value: 1 }, uGrain: { value: 0.016 }, uSeed: { value: 0 }, ...this.film35 } });
    this.sheet = new THREE.Mesh(plane, this.avg); this.sheet.frustumCulled = false; this.sheets.add(this.sheet);
    this.air = new Air(r, this.u.uCloud.value as THREE.Data3DTexture); this.drifts = new Drifts(r, this.u.uCloud.value as THREE.Data3DTexture); this.live = new Live(r, this.tune, [this.boneShade, this.fleshShade], shadeSize); { const b = this.live.first; b.centre = b.pivot = b.at = this.centre; } // (the one that a photograph can be taken of lies in the room as it does in itself)
  }

  /** put a surface into it, as bone, flesh or film */
  add(m: Matter & Partial<Still>, as: 'bone' | 'flesh' | 'film'): THREE.Mesh {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3)); g.setAttribute('kind', new THREE.BufferAttribute(m.kind, 4)); g.setIndex(new THREE.BufferAttribute(m.index, 1)); if (m.raw) g.setAttribute('raw', new THREE.BufferAttribute(m.raw, 3));
    const mesh = new THREE.Mesh(g, this.stuffs[as]); mesh.frustumCulled = false; mesh.renderOrder = as === 'film' ? 2 : as === 'bone' ? 1 : 0; this[as].add(mesh); this.live.add(mesh, as, m.few, m.plain, m.round); this.begin();
    return mesh;
  }
  /** what the sacs of a body are drawn with, their far walls and then their near ones; and its threads */
  private outs(soft: { list: THREE.Texture | null; ropes: THREE.Texture | null }) { const uniforms = { ...this.u, uSacs: { value: soft.list }, uThreads: { value: soft.ropes } }; return ([[SACK_V, SACK_F, THREE.BackSide], [SACK_V, SACK_F, THREE.FrontSide], [FINE_V, FINE_F, THREE.FrontSide]] as const).map(([vertexShader, fragmentShader, side]) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: uniforms as never, side, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); }
  /** what its sheets are drawn with */
  private webs(soft: { sheets: Soft['sheets'] | null }) { return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: WEBS_V, fragmentShader: WEBS_F, uniforms: { ...this.u, ...Object.fromEntries(Object.entries(soft.sheets ?? { uLay: null, uLaws: null, uOwns: null, uHoles: null, uBreath: new THREE.Vector4(), uEnds: new Array(48).fill(0) }).map(([k, value]) => [k, { value }])) } as never, side: THREE.DoubleSide }); }
  /** what comes out of the body, its sacs and its threads: how they are is said in `soft`. (Whenever that goes on, the photograph has to be begun again) */
  comes(o: Out, soft: Soft): THREE.Mesh[] {
    const all = this.live.comes(o, soft), [sacs, threads, webs] = all, [far, near, fine] = this.outs(soft), m = new THREE.Mesh(sacs.geometry, near); sacs.material = far; sacs.renderOrder = 3; m.renderOrder = 4; m.frustumCulled = false; sacs.add(m); threads.material = fine; threads.renderOrder = 5; if (webs) { const w = new THREE.Mesh(patched(o.webs!.patches), this.webs(soft)); w.frustumCulled = false; webs.geometry.addEventListener('dispose', () => w.geometry.dispose()); webs.material = new THREE.Material(); webs.material.visible = false; webs.add(w); } this.out.add(...all); this.begin(); return all;
  }
  /** room on the card for one surface of a body, as it stands at three times; `fill` puts a part of one of them there */
  lay(as: 'bone' | 'flesh' | 'film', corners: number, index: Uint32Array, being: Being, round?: Still['round']): Laid {
    const gl = this.renderer.getContext() as WebGL2RenderingContext, g = new THREE.BufferGeometry(), at = {} as Laid['at']; for (const [name, wide] of [['position', 3], ['normal', 3], ['kind', 4], ...(as === 'bone' ? [['raw', 3]] : [])] as [keyof Laid['at'], number][]) {
      at[name] = [0, 1, 2].map((i) => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, corners * wide * 4, gl.DYNAMIC_DRAW); g.setAttribute(name + i, new THREE.GLBufferAttribute(b, gl.FLOAT, wide, 4, corners) as unknown as THREE.BufferAttribute); return b; });
    }
    g.setIndex(new THREE.BufferAttribute(index, 1)); const mesh = new THREE.Mesh(g, this.stuffs[as]); mesh.frustumCulled = false; this.live.add(mesh, as, corners, undefined, round, being);
    return { mesh, at, fill: (name, i, a, from, many) => { gl.bindBuffer(gl.ARRAY_BUFFER, at[name]![i]); gl.bufferSubData(gl.ARRAY_BUFFER, from * 4, a, from, many); }, drop: () => { this.live.drop(mesh); g.dispose(); for (const row of Object.values(at)) for (const b of row!) gl.deleteBuffer(b); } };
  }
  /** makes ready all that it draws with, before there is anything to draw: what one body takes that can be photographed, or what those in a room take */
  warm(times = false): Promise<unknown> {
    const r = this.renderer, g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['kind', 4]] as const) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), n)); const all = new THREE.Scene(), last = new THREE.Scene(); for (const m of times ? [this.avg] : [...Object.values(this.stuffs), ...this.outs({ list: null, ropes: null }), this.webs({ sheets: null }), this.shadeStuff, this.avg]) all.add(new THREE.Mesh(g, m)); last.add(new THREE.Mesh(g, this.finish));
    const live = this.live.warm(times); r.setRenderTarget(this.one); const a = readied(r, all, this.none); r.setRenderTarget(null); return Promise.all([live, a, readied(r, last, this.none), this.air.warm(), this.drifts.warm()]);
  }
  /** a surface that is in it already stands otherwise: these take the place of what it had. `used` is how many of its corners count, and `many` how much of its index */
  renew(mesh: THREE.Mesh, m: Partial<Matter> & { raw?: Float32Array; used?: number; many?: number; faces?: number }) {
    const g = mesh.geometry, put = (b: THREE.BufferAttribute, a: THREE.TypedArray | undefined, n?: number) => { if (!a) return; b.array = a; b.clearUpdateRanges(); if (n) b.addUpdateRange(0, n * b.itemSize); b.needsUpdate = true; };
    for (const [name, a] of [['position', m.pos], ['normal', m.nor], ['kind', m.kind], ['raw', m.raw]] as const) put(g.getAttribute(name) as THREE.BufferAttribute, a, m.used); put(g.index!, m.index, m.many); if (m.many !== undefined) g.setDrawRange(0, m.many); this.live.touch(mesh, m.faces);
  }
  /** in the photograph a part of a surface is drawn more finely than the rest of it, and that rest by an index of its own; or, with nothing given, all of it as it was */
  closer(mesh: THREE.Mesh, near: Closer | null) {
    const g = mesh.geometry, i = g.index!, had = mesh.children[0] as THREE.Mesh | undefined; mesh.userData.all ??= i.array; if (had) { had.removeFromParent(); had.geometry.dispose(); }
    const all = near?.rest ?? (mesh.userData.all as Uint32Array); if (i.array !== all) { i.array = all; i.needsUpdate = true; } g.setDrawRange(0, near ? near.many : Infinity);
    if (near) { const part = new THREE.BufferGeometry(); for (const [name, a, n] of [['position', near.part.pos, 3], ['normal', near.part.nor, 3], ['kind', near.part.kind, 4]] as const) part.setAttribute(name, new THREE.BufferAttribute(a, n)); part.setIndex(new THREE.BufferAttribute(near.part.index, 1)); const m = new THREE.Mesh(part, mesh.material); m.frustumCulled = false; m.renderOrder = mesh.renderOrder; mesh.add(m); }
    this.begin();
  }
  /** and one that is done with */
  drop(mesh: THREE.Mesh) { this.live.drop(mesh); (mesh.children[0] as THREE.Mesh | undefined)?.geometry.dispose(); mesh.removeFromParent(); mesh.geometry.dispose(); }
  size(w: number, h: number) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false);
    this.one?.dispose(); this.mean?.forEach((t) => t.dispose());
    const o = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false };
    this.one = new THREE.WebGLRenderTarget(w, h, { ...o, type: THREE.HalfFloatType }); this.mean = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { ...o, type: this.deep ? THREE.FloatType : THREE.HalfFloatType, depthBuffer: false })); this.live.size(w, h); this.begin();
  }
  /** Whether the exposures that were sent off last are still being made. No more are sent before they are done: else a hand that starts to turn it would have to wait for all of them */
  get busy(): boolean { const gl = this.renderer.getContext() as WebGL2RenderingContext; if (this.sent && gl.getSyncParameter(this.sent, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost()) return true; if (this.sent) gl.deleteSync(this.sent); this.sent = null; return false; }
  private sent: WebGLSync | null = null;
  /** something has changed: the picture is begun again. Where it changes slowly, a few of the exposures before can be kept, as film keeps what moves */
  begin(keep = 0) { this.count = Math.min(this.count, keep); if (!this.count) this.tick = 0; } // (and always with the same exposures: else a lamp is missing from one frame and there in the next, and it flickers)

  /** take so many exposures, and add them to the picture. `turned` gives the way round for a body that stands still while the camera moves */
  shoot(times: number, s: Seen) {
    const r = this.renderer, u = this.u as Record<string, { value: any }>, cam = s.camera; cam.updateMatrixWorld();
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), back = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2), eye = new THREE.Vector3(), v = new THREE.Vector3(), aim = new THREE.Vector3(), look = new THREE.Matrix4(), box = new THREE.Matrix4();
    const near = Math.max(0.05, s.focus - this.radius * 2.2), far = s.focus + this.radius * 3, top = near * Math.tan(cam.fov * Math.PI / 360) / cam.zoom, wide = top * this.w / this.h;
    if (!u.uEven.value) { u.uEven.value = new THREE.DataTexture(even(), 64, 64, THREE.RedFormat, THREE.FloatType); u.uEven.value.needsUpdate = true; }
    u.uPoint.value = 2 * top / near / this.h; for (let n = 0; n < times; n++) {
      const k = this.tick++, i = k % ROUND.length, which = ROUND[i], set = Math.floor(k / ROUND.length), of = ROUND.filter((q) => q === which).length, turn = set * of + ROUND.slice(0, i).filter((q) => q === which).length;
      // one point of the lens's opening, one within the pixel, and one on the lamp: each lamp goes through all of them evenly
      const deal = turn + which * 11, [o0, o1, l0, l1, p0, p1] = [1, 2, 3, 4, 5, 6].map((i) => part(deal, i)), a = l0 * 2 * Math.PI, q = Math.sqrt(l1) * s.open, lx = Math.cos(a) * q, ly = Math.sin(a) * q, px = (p0 + p1 - 1) * 2 / this.w * wide, py = (p0 - p1) * 2 / this.h * top;
      eye.copy(cam.position).addScaledVector(right, lx).addScaledVector(up, ly);
      look.makeBasis(right, up, back).setPosition(eye); u.uView.value.copy(look).invert(); u.uEye.value.copy(eye);
      const sx = -lx * near / s.focus + px, sy = -ly * near / s.focus + py; u.uLens.value.makePerspective(-wide + sx, wide + sx, top + sy, -top + sy, near, far);
      // one lamp, at one point of its face
      const at = u.uLampAt.value as THREE.Vector3; u.uSeed.value = which; u.uTurn.value = deal % 4096; { const e = Math.floor(turn / MOVES); u.uShift.value.set(Math.floor(((e * 0.7548777) % 1) * 64), Math.floor(((e * 0.5698403) % 1) * 64)); } u.uShare.value = ROUND.length / of;
      if (which < 4) {
        const l = LAMPS[which], b = o0 * 2 * Math.PI, d = Math.sqrt(o1) * l.size; at.copy(this.centre).addScaledVector(right, l.at[0]).addScaledVector(up, l.at[1]).addScaledVector(back, l.at[2]); u.uLampMid.value.copy(at); u.uLampWide.value = l.size;
        aim.copy(this.centre).sub(at).normalize(); v.set(Math.abs(aim.y) < 0.9 ? 0 : 1, Math.abs(aim.y) < 0.9 ? 1 : 0, 0).cross(aim).normalize(); at.addScaledVector(v, Math.cos(b) * d); v.cross(aim).normalize(); at.addScaledVector(v, Math.sin(b) * d);
        u.uLampAim.value.copy(aim); u.uLampTint.value.set(...l.tint); u.uLampPower.value = l.power; u.uLampWet.value = l.wet; u.uRoom.value = 0;
      } else {
        const z = 1 - 2 * o0, b = o1 * 2 * Math.PI, d = Math.sqrt(1 - z * z); aim.set(d * Math.cos(b), z, d * Math.sin(b)); at.copy(this.centre).addScaledVector(aim, 9);
        u.uLampAim.value.copy(aim); u.uLampTint.value.set(...ROOM.tint); u.uLampPower.value = ROOM.power * Math.PI * (1 + 0.75 * z); u.uRoom.value = 1;
      }
      { const d = at.distanceTo(this.centre), n0 = Math.max(0.2, d - this.radius), f0 = d + this.radius, t0 = n0 * this.radius / Math.sqrt(Math.max(1e-3, d * d - this.radius * this.radius)); v.set(0, 1, 0); if (Math.abs(at.y - this.centre.y) > d * 0.94) v.set(1, 0, 0); look.lookAt(at, this.centre, v).setPosition(at).invert(); box.makePerspective(-t0, t0, t0, -t0, n0, f0); u.uShade.value.multiplyMatrices(box, look); u.uNear.value = n0; u.uFar.value = f0; }
      for (const [group, target] of [[this.bone, this.boneShade], [this.flesh, this.fleshShade]] as const) { r.setRenderTarget(target); r.clear(true, true, false); this.shade.overrideMaterial = this.shadeStuff; this.shade.children = [group]; r.render(this.shade, this.none); }
      r.setRenderTarget(this.one); r.setClearColor(0, 1); r.clear(true, true, false); r.render(this.scene, this.none);
      const m = this.avg.uniforms; this.sheet.material = this.avg; m.uOne.value = this.one.texture; m.uMean.value = this.mean[0].texture; m.uPart.value = 1 / ++this.count; r.setRenderTarget(this.mean[1]); r.render(this.sheets, this.none); this.mean.reverse();
    }
    this.shade.children = []; const gl = r.getContext() as WebGL2RenderingContext; if (this.sent) gl.deleteSync(this.sent); this.sent = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  }
  /** the moving picture, as it stands */
  draw(s: Seen) { this.live.draw(s); this.seen = s; }
  /** `done` says how far the photograph has come over the moving picture: all the way, or not at all, or in between */
  show(done = 1) { const f = this.finish.uniforms, r = this.renderer; this.sheet.material = this.finish; f.uMean.value = this.mean[0].texture; f.uLive.value = this.live.picture; f.uShine.value = done < 1 ? this.live.shine : 0; f.uShone.value = this.live.shone; f.uDone.value = done; f.uSize.value.set(this.w, this.h); f.uExpose.value = this.expose; f.uSeed.value = done > 0 ? this.tick % 997 : 0; r.setRenderTarget(null); r.render(this.sheets, this.none);
    if (this.seen) { const { depth, range } = this.live, s = { ...this.seen, depth, near: range[0], far: range[1] }; this.drifts.draw(s, this.w, this.h); this.air.draw(s, this.w, this.h); }
  }
}
