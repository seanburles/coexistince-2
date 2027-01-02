// What there is in the room besides the bodies: a few pale specks, as in any water that something lives in, and the least haze
// of light behind the middle of the picture. They have no colour. The only colour in the room is that of what lives in it.
//
// The specks rise slowly and sway. A body that glides through them pushes them aside, and one that draws together drives those
// behind it away: so one sees in them what the bodies do to the water. Where the lens is sharp a speck is a point, and before or
// behind that a soft disc, as large as anything else would be spread there. The bone hides those that are behind it.
//
// All of it is laid over the picture when that is finished, over the moving one as over the photograph. So it goes on when a body
// has come to rest and its photograph has been taken.

import * as THREE from 'three';
import { chance, clamp } from './sim';

/** Of each kind there are so many, in a box so wide from its middle to its side, so large (from, to), and so bright. The box has its middle between the eye (0) and what is looked at (1). The largest are far apart and always there; the small ones are seen only from near; and a few hang close before the lens */
const KINDS = [
  { many: 260, half: 3.6, size: [0.0024, 0.0072], bright: 1, where: 1 },
  { many: 90, half: 1.1, size: [0.0006, 0.0017], bright: 0.9, where: 1 },
  { many: 26, half: 2.0, size: [0.0030, 0.0062], bright: 0.62, where: 0.52 },
];
const ALL = KINDS.reduce((n, k) => n + k.many, 0);
/** how fast they rise, how fast they sway, and how soon they go along with the water (in seconds) */
const RISE = 0.011, SWAY = 0.010, SOON = 0.45;

/** a body that moves among them: where it is, how large, how fast it goes; and which way it is driving the water, how hard */
export interface Stirs { at: THREE.Vector3; reach: number; speed: THREE.Vector3; drives?: THREE.Vector3 }
/** where the picture is seen from; how deep the last one was, and between what (see live.ts) */
export interface Through { camera: THREE.PerspectiveCamera; target: THREE.Vector3; focus: number; open: number; depth: THREE.Texture | null; near: number; far: number }

/** how deep the picture is at a place of it */
export const DEEP = /* glsl */ `
precision highp float; precision highp sampler2D; uniform sampler2D uDepth; uniform vec2 uRange;
float deep(vec2 q) { float z = textureLod(uDepth, q, 0.).r; return z >= 1. ? 1e4 : uRange.x * uRange.y / (uRange.y - z * (uRange.y - uRange.x)); }`;
const SPECK_V = /* glsl */ `precision highp float;
in vec2 corner; in vec3 at; in vec3 of; uniform mat4 uView; uniform vec2 uWide, uSize; uniform vec3 uLens;   // (uLens: where it is sharp; by how many points something is spread that is twice as far; how many points there are to a unit that is one unit away)
out vec2 vAt; out float vSoft, vSeen, vFar;
void main() {
  vec3 p = (uView * vec4(at, 1.)).xyz; float z = -p.z; vAt = corner; vSoft = vSeen = vFar = 0.; if (z < .15 || of.y <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  // (one that is smaller than a point of the picture is as large as that, and fainter: else it would come and go as it moves)
  float own = of.x * uLens.z / z, sharp = max(own, 1.1), spread = min(1.25 * uLens.y * abs(z - uLens.x) / z, .055 * uSize.y), all = sharp + spread;
  vSoft = spread / all; vSeen = of.y * min(1., own * own / (sharp * sharp)) * pow(sharp / all, .78); vFar = z;
  gl_Position = vec4(p.xy / (z * uWide) + corner * (all + .5) * 2. / uSize, 0., 1.);
}`;
const SPECK_F = DEEP + /* glsl */ `
uniform vec2 uSize; uniform vec3 uTone; in vec2 vAt; in float vSoft, vSeen, vFar; out vec4 colour;
void main() {
  float r = length(vAt); if (r > 1. || deep(gl_FragCoord.xy / uSize) < vFar) discard;
  float point = smoothstep(1., 0., r), disc = smoothstep(1., .62, r) * (.84 + .16 * smoothstep(.3, .9, r));    // (as a lens throws it: a flat disc with a soft edge, a little brighter toward its rim)
  colour = vec4(uTone * vSeen * mix(point * point, disc, vSoft), 1.);
}`;
const HAZE_V = /* glsl */ `precision highp float; in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }`;
const HAZE_F = DEEP + /* glsl */ `
precision highp sampler3D; uniform sampler3D uCloud; uniform vec2 uSize, uMid; uniform vec3 uTone; uniform float uTime, uHaze; out vec4 colour;
float smoke(vec3 p) { return texture(uCloud, p).r * .5 + texture(uCloud, p * 2.03 + .37).r * .3 + texture(uCloud, p * 4.1 + .71).r * .2; }
float chance(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 q = gl_FragCoord.xy / uSize, p = (q - uMid) * vec2(uSize.x / uSize.y, 1.); float lift = exp(-dot(p * vec2(.72, 1.), p * vec2(.72, 1.)) / .16);
  vec2 e = smoothstep(vec2(0.), vec2(.16), q) * smoothstep(vec2(0.), vec2(.16), 1. - q);                       // (at the edges of the picture there is none: it lies on a black page)
  float s = smoke(vec3(p * .055 + vec2(uTime * .0004, -uTime * .0009), uTime * .0011)), near = deep(q) < 9e3 ? .3 : 1.;
  vec3 c = uTone * uHaze * lift * e.x * e.y * (.35 + 1.5 * smoothstep(.36, .66, s)) * near;
  colour = vec4(max(c + (chance(gl_FragCoord.xy) + chance(gl_FragCoord.xy + 71.) - 1.) / 255. * step(1e-4, c.g), 0.), 1.);   // (and a grain finer than the eye, so that it does not fall into bands)
}`;

/** Makes ready what is drawn with in there. What the card has to tell of it is asked for at once as well: the first time that is asked the page has to wait for the answer, and nobody should see it wait, in the midst of a movement, when the first wisp comes */
export const readied = (r: THREE.WebGLRenderer, scene: THREE.Scene, eye: THREE.Camera): Promise<unknown> => r.compileAsync(scene, eye).then(() => scene.traverse((o) => { for (const m of [(o as THREE.Mesh).material ?? []].flat()) (r.properties.get(m) as { currentProgram?: { getUniforms?: () => unknown } }).currentProgram?.getUniforms?.(); }));

export class Air {
  /** how much of it is seen: nothing, or all, or in between; and by what light */ much = 0; readonly tone = new THREE.Vector3(1, 1, 1);
  /** how bright the specks are, and the haze */ specks = 0.85; haze = 0.050;
  private r: THREE.WebGLRenderer; private at = new Float32Array(ALL * 3); private go = new Float32Array(ALL * 3); private of = new Float32Array(ALL * 3); private light = new Float32Array(ALL); private odd = new Float32Array(ALL);
  private specksAre: THREE.Mesh; private hazeIs: THREE.Mesh; private scene = new THREE.Scene(); private none = new THREE.Camera(); private time = 40; private laid = false; private u: Record<string, { value: any }>;

  constructor(r: THREE.WebGLRenderer, cloud: THREE.Data3DTexture) {
    this.r = r; const next = chance(20261229), { at, of, light, odd } = this; let i = 0;
    for (const k of KINDS) for (let n = 0; n < k.many; n++, i++) { for (let c = 0; c < 3; c++) at[i * 3 + c] = (next() * 2 - 1) * k.half; const big = next(); of[i * 3] = k.size[0] + (k.size[1] - k.size[0]) * big * big; light[i] = k.bright * (0.25 + 0.75 * next() ** 1.6); odd[i] = next(); }
    this.u = { uDepth: { value: null }, uRange: { value: new THREE.Vector2(1, 9) }, uView: { value: new THREE.Matrix4() }, uWide: { value: new THREE.Vector2(1, 1) }, uSize: { value: new THREE.Vector2(1, 1) }, uLens: { value: new THREE.Vector3() }, uTone: { value: new THREE.Vector3() }, uCloud: { value: cloud }, uMid: { value: new THREE.Vector2(0.5, 0.5) }, uTime: { value: 0 }, uHaze: { value: 0 } };
    // (laid over the picture as light is over light: what is bright already gets hardly brighter)
    const over = { glslVersion: THREE.GLSL3, uniforms: this.u as never, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor } as const;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('corner', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = ALL; for (const [name, a] of [['at', at], ['of', of]] as const) { const b = new THREE.InstancedBufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, b); }
    const plane = new THREE.BufferGeometry(); plane.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.specksAre = new THREE.Mesh(g, new THREE.RawShaderMaterial({ ...over, vertexShader: SPECK_V, fragmentShader: SPECK_F })); this.hazeIs = new THREE.Mesh(plane, new THREE.RawShaderMaterial({ ...over, vertexShader: HAZE_V, fragmentShader: HAZE_F })); this.hazeIs.renderOrder = -1; for (const m of [this.specksAre, this.hazeIs]) { m.frustumCulled = false; this.scene.add(m); }
  }
  /** by how much of the black light it is seen, and of the X-ray: they show what lives, and this does not */ by(black: number, xray: number) { this.tone.set(1, 1, 1).lerp(DIM[0], black).lerp(DIM[1], xray); }
  /** makes ready what it draws with */ warm(): Promise<unknown> { return readied(this.r, this.scene, this.none); }

  /** Time goes by for them: `target` is what is looked at, and `eye` from where; `stirs` are the bodies that move among them */
  step(dt: number, target: THREE.Vector3, eye: THREE.Vector3, stirs: Stirs[] = []) {
    const { at, go, of, light, odd } = this, t = (this.time += dt), k = 1 - Math.exp(-dt / SOON); let i = 0;
    for (const kind of KINDS) {
      const { half, where } = kind, m = [eye.x + (target.x - eye.x) * where, eye.y + (target.y - eye.y) * where, eye.z + (target.z - eye.z) * where], slow = half / 3.6 * 0.7 + 0.3;
      for (let n = 0; n < kind.many; n++, i++) {
        const q = i * 3, o = odd[i], a = o * 97; let x = at[q], y = at[q + 1], z = at[q + 2];
        let u = SWAY * slow * Math.sin(t * 0.21 + a), v = RISE * slow * (0.4 + o) + SWAY * slow * 0.6 * Math.sin(t * 0.13 + a * 1.7), w = SWAY * slow * Math.cos(t * 0.17 + a * 2.3);
        for (const s of stirs) {
          const dx = x - s.at.x, dy = y - s.at.y, dz = z - s.at.z, r = Math.hypot(dx, dy, dz) || 1e-3, R = s.reach * 0.62; if (r > R * 6 + 1) continue;
          // (the water goes round a body that moves in it, as it does round a ball)
          const S = s.speed, nx = dx / r, ny = dy / r, nz = dz / r, on = S.x * nx + S.y * ny + S.z * nz, f = r > R ? 0.5 * (R / r) ** 3 : 0.5; u += f * (3 * on * nx - S.x); v += f * (3 * on * ny - S.y); w += f * (3 * on * nz - S.z);
          // (and what it drives away goes off behind it, in a widening stream)
          if (s.drives) { const D = s.drives, d = Math.hypot(D.x, D.y, D.z); if (d > 1e-4) { const along = (dx * D.x + dy * D.y + dz * D.z) / d, off = Math.sqrt(Math.max(0, r * r - along * along)), wide = s.reach * 0.34 + 0.28 * Math.max(0, along), g = along < 0 ? 0 : clamp(along / (0.4 * s.reach)) * Math.exp(-((along / (2.4 * s.reach + 0.2)) ** 2) - (off / wide) ** 2); u += D.x * g; v += D.y * g; w += D.z * g; } }
        }
        if (dt > 0) { go[q] += (u - go[q]) * k; go[q + 1] += (v - go[q + 1]) * k; go[q + 2] += (w - go[q + 2]) * k; x += go[q] * dt; y += go[q + 1] * dt; z += go[q + 2] * dt; }
        // (it is the same room wherever one looks: one that is left behind on one side comes in on the other; and at the sides none can be seen)
        let edge = 1; const p = [x, y, z]; for (let c = 0; c < 3; c++) { let d = (p[c] - m[c] + half) / (2 * half); d -= Math.floor(d); p[c] = m[c] + (d * 2 - 1) * half; const e = 1 - Math.abs(d * 2 - 1); edge *= e > 0.22 ? 1 : e / 0.22; }
        at[q] = p[0]; at[q + 1] = p[1]; at[q + 2] = p[2]; of[q + 1] = light[i] * edge * (0.86 + 0.14 * Math.sin(t * 0.31 + a * 3.1));
      }
    }
    for (const name of ['at', 'of']) (this.specksAre.geometry.getAttribute(name) as THREE.InstancedBufferAttribute).needsUpdate = true; this.laid = true;
  }

  /** it is laid over what is in the canvas */
  draw(s: Through, w: number, h: number) {
    if (this.much <= 0 || !this.laid) return; const { u, r } = this, { camera: cam } = s, tan = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, mid = s.target.clone().project(cam);
    u.uDepth.value = s.depth; u.uRange.value.set(s.near, s.far); u.uView.value.copy(cam.matrixWorld).invert(); u.uWide.value.set(tan * w / h, tan); u.uSize.value.set(w, h); u.uLens.value.set(s.focus, s.open / s.focus / tan * h / 2, h / 2 / tan); u.uMid.value.set((mid.x + 1) / 2, (mid.y + 1) / 2 + 0.03); u.uTime.value = this.time; u.uTone.value.copy(this.tone).multiply(PALE).multiplyScalar(this.much); u.uHaze.value = this.haze / Math.max(this.specks, 1e-3); u.uTone.value.multiplyScalar(this.specks);
    r.setRenderTarget(null); r.render(this.scene, this.none);
  }
}
/** the white of bone, that all the site is written in; and what is left of it by the black light and the X-ray */ const PALE = new THREE.Vector3(1, 0.985, 0.955), DIM = [new THREE.Vector3(0.40, 0.37, 0.62), new THREE.Vector3(0.17, 0.19, 0.24)];
