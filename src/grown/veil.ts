// A clear skin that closes round what two bodies do between them.
//
// Where they become one it grows round the place where they touch, as the skin of two drops does that run together. And where they make a
// new one it is the cocoon of that: closed as long as what is in it is small, thinner and thinner as it grows, and in the end it tears open
// and is gone. It has the colour of the one at its one side and that of the other at the other.
//
// It is hardly more than a breath: cloudy, seen best a little way in from where it ends, and gone at the very edge. No lamp is mirrored
// in it, and it has no colours but theirs: else it would be a soap bubble.
//
// It is laid over the finished picture as all that is sent out is (drift.ts): what stands before it hides it, and what is in it is seen through it.

import * as THREE from 'three';
import { DEEP } from './air';
import type { Drifts } from './drift';

const SKIN_V = /* glsl */ `precision highp float; precision highp sampler3D;
in vec3 position; uniform sampler3D uCloud; uniform mat4 uView; uniform vec2 uWide; uniform vec3 uAt, uAxis; uniform vec4 uLarge; uniform float uNow;   // (uLarge: how far it goes along the line between the two, how far across that, how uneven it is, and how far drawn in at its middle)
out vec3 vN, vP, vOwn; out float vFar;
// (it goes over from one place to the next without a corner: else its outline would have some)
float waves(vec3 p) { vec3 i = floor(p - .5), f = p - .5 - i; return textureLod(uCloud, (i + .5 + f * f * (3. - 2. * f)) / 32., 0.).r - .5; }
vec3 skin(vec3 n) { float wild = 1. + uLarge.z * (waves(n * 2.1 + vec3(0., uNow * .09, 3.)) + .4 * waves(n * 4.3 + vec3(uNow * .12, 0., 9.))), along = dot(n, uAxis); vec3 across = n - uAxis * along; return (uAxis * along * uLarge.x + across * uLarge.y * (1. - uLarge.w * (1. - along * along) * (1. - along * along))) * wild; }
void main() {
  vec3 n = normalize(position), s = normalize(abs(n.y) < .9 ? cross(n, vec3(0., 1., 0.)) : cross(n, vec3(1., 0., 0.))), t = cross(n, s), p = skin(n), a = skin(normalize(n + s * .02)) - p, b = skin(normalize(n + t * .02)) - p; vec3 m = normalize(cross(a, b)); if (dot(m, p) < 0.) m = -m;
  vOwn = n; vec3 v = (uView * vec4(uAt + p, 1.)).xyz; vN = mat3(uView) * m; vP = v; vFar = -v.z; gl_Position = v.z > -.15 ? vec4(2., 2., 2., 1.) : vec4(v.xy / (-v.z * uWide), 0., 1.);
}`;
const SKIN_F = DEEP + /* glsl */ `
precision highp sampler3D; uniform sampler3D uCloud; uniform vec2 uSize; uniform vec3 uAxis, uOne, uOther, uAlive; uniform float uThere, uTorn, uBlack, uXray, uFace, uNow; in vec3 vN, vP, vOwn; in float vFar; out vec4 colour;
float cloud(vec3 p) { p /= 32.; return texture(uCloud, p).r * .55 + texture(uCloud, p * 2.03 + .37).r * .3 + texture(uCloud, p * 4.1 + .71).r * .15; }
void main() {
  float d = deep(gl_FragCoord.xy / uSize) - vFar; if (d < 0.) discard; vec3 v = normalize(-vP), n = normalize(vN); if (dot(n, v) < 0.) n = -n;
  // (it tears where it is thinnest)
  float c = cloud(vOwn * 5.5 + 3.), hole = c - mix(-.1, .95, uTorn); if (hole < 0.) discard; float rim = smoothstep(.060, .0, hole) * step(.001, uTorn), nv = max(dot(n, v), 0.), f = pow(1. - nv, 1.9) * smoothstep(0., .34, nv), fog = mix(.35, 1.35, smoothstep(.30, .66, cloud(vOwn * 3.1 + vec3(0., uNow * .02, 7.)))), veins = smoothstep(.10, .0, abs(cloud(vOwn * 7. + vec3(0., uNow * .02, 0.)) - .5));
  vec3 own = mix(uOne, uOther, smoothstep(-.8, .8, dot(vOwn, uAxis))); float a = .006 + .16 * f * fog + .05 * veins * f + .05 * rim; vec3 col = mix(own, vec3(.93, .96, 1.), .22) * a * mix(.9, 1.15, f); a *= mix(.45, .8, uFace); col *= mix(.45, 1., uFace);
  col = mix(col, uAlive * a * .7, uBlack); col = mix(col, vec3(.35, .47, .62) * a * .5, uXray); float k = uThere * smoothstep(0., .05, d); colour = vec4(col * k, a * k);
}`;

export class Veil {
  /** where it is, which way the line goes from the one to the other, how large it is along that and across, how far it has closed (nothing: it is not there), and how far it has torn open again */
  readonly at = new THREE.Vector3(); readonly axis = new THREE.Vector3(1, 0, 0); long = 0.2; wide = 0.2; there = 0; torn = 0; /** how far it is drawn in about its middle */ waist = 0; uneven = 0.16;
  private meshes: THREE.Mesh[]; private u: Record<string, { value: any }>; private all: Drifts;
  constructor(all: Drifts) {
    this.all = all; const v = () => new THREE.Vector3(1, 1, 1); this.u = { ...all.u, uAt: { value: this.at }, uAxis: { value: this.axis }, uLarge: { value: new THREE.Vector4() }, uOne: { value: v() }, uOther: { value: v() }, uAlive: { value: v() }, uThere: { value: 0 }, uTorn: { value: 0 } };
    const g = new THREE.IcosahedronGeometry(1, 30), over = { glslVersion: THREE.GLSL3, vertexShader: SKIN_V, fragmentShader: SKIN_F, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
    this.meshes = [THREE.BackSide, THREE.FrontSide].map((side, i) => { const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ ...over, side, uniforms: { ...this.u, uFace: { value: i } } as never })); m.frustumCulled = false; m.renderOrder = i ? 8 : -8; m.visible = false; all.add(m); return m; });
  }
  /** the colours of the two that it is between, as light */ between(one: readonly number[], other: readonly number[], alive: readonly number[]) { const s = (c: readonly number[]) => c.map((x) => Math.min(1, Math.max(0, x)) ** (1 / 2.2)) as [number, number, number]; this.u.uOne.value.set(...s(one)); this.u.uOther.value.set(...s(other)); this.u.uAlive.value.set(...(alive as [number, number, number])); }
  /** as it is now is how it is seen */
  put() { const on = this.there > 0.003 && this.torn < 1; for (const m of this.meshes) m.visible = on; if (!on) return; this.u.uLarge.value.set(this.long, this.wide, this.uneven, this.waist); this.u.uThere.value = this.there * this.all.much; this.u.uTorn.value = this.torn; }
  leave() { for (const m of this.meshes) { this.all.remove(m); (m.material as THREE.Material).dispose(); } this.meshes[0].geometry.dispose(); }
}
