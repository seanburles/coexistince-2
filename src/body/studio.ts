// The room the specimens are lit by, baked once into a reflection map. Nothing in it is ever
// drawn; only its reflections are seen, and they are most of what makes a surface read as wet,
// glazed or clear rather than drawn.
//
// It is set up as a specimen is photographed, not as a gallery is lit. Overhead, a broad soft
// lamp, broken up as light is that comes down through moving water. Behind the specimen and to
// either side of it, two tall bright strips: they are what puts a line of light along every
// edge that turns away, as in a dark-field picture. A cool wall far behind. A handful of small
// hard lamps, which are the points of light a wet thing shows. And a little colour from below.
//
// The stage keeps the room turned to the viewer (the strips are always behind what is looked
// at) and lets it drift a little, so the lights on a wet surface are never quite still.

import * as THREE from 'three';

const FRAG = `
varying vec3 vP;
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
/* a round lamp: 1 inside r (an angle), fading out over soft */
float lamp(vec3 d, vec3 at, float r, float soft) { return 1.0 - smoothstep(r, r + soft, acos(clamp(dot(d, normalize(at)), -1.0, 1.0))); }
/* a tall strip standing at one bearing (0 is toward the viewer, 3.14 straight behind): how wide, and from how low to how high */
float strip(vec3 d, float bearing, float wide, float low, float high) {
  float a = atan(d.x, d.z) - bearing; a = abs(atan(sin(a), cos(a)));
  return (1.0 - smoothstep(wide, wide * 2.2, a)) * smoothstep(low - 0.12, low, d.y) * (1.0 - smoothstep(high, high + 0.15, d.y));
}
void main() {
  vec3 d = normalize(vP);
  // the walls: near black, a touch lighter overhead than underfoot
  vec3 c = mix(vec3(0.008, 0.008, 0.010), vec3(0.036, 0.040, 0.052), smoothstep(-0.4, 0.9, d.y));
  // the lamp overhead, a little toward the viewer: broad and warm, and broken up as light is under water
  float top = smoothstep(0.8, 0.97, dot(d, normalize(vec3(-0.2, 1.0, 0.32))));
  float n = noise(d * 5.0) * 0.6 + noise(d * 11.0 + 3.0) * 0.4;
  c += vec3(1.0, 0.92, 0.8) * top * (0.7 + 3.4 * smoothstep(0.38, 0.72, n));
  // the wall far behind: cool, uneven
  float wall = smoothstep(0.6, 0.97, dot(d, normalize(vec3(-0.1, 0.1, -1.0))));
  c += vec3(0.28, 0.48, 1.0) * wall * 0.8 * (0.6 + 0.8 * noise(d * 3.0 + 9.0));
  // two tall strips behind and to either side: a warm one and a cool one
  c += vec3(1.0, 0.88, 0.74) * 3.6 * strip(d, 2.25, 0.04, -0.4, 0.6);
  c += vec3(0.72, 0.84, 1.0) * 2.6 * strip(d, -2.4, 0.035, -0.3, 0.5);
  // and a faint one each side of the viewer, so that a glossy thing is not black where it faces out
  c += vec3(1.0, 0.9, 0.8) * 0.9 * strip(d, 1.05, 0.025, -0.2, 0.45);
  c += vec3(0.75, 0.85, 1.0) * 0.6 * strip(d, -1.2, 0.025, -0.25, 0.35);
  // small hard lamps: the points of light on anything wet
  c += vec3(1.0, 0.96, 0.9) * 16.0 * lamp(d, vec3(0.55, 0.7, 0.45), 0.024, 0.014);
  c += vec3(0.9, 0.95, 1.0) * 12.0 * lamp(d, vec3(-0.7, 0.45, 0.55), 0.02, 0.014);
  c += vec3(1.0, 0.9, 0.8) * 9.0 * lamp(d, vec3(0.1, 0.35, 0.93), 0.018, 0.012);
  c += vec3(0.85, 0.92, 1.0) * 14.0 * lamp(d, vec3(-0.35, 0.8, -0.5), 0.024, 0.014);
  c += vec3(1.0, 0.94, 0.86) * 12.0 * lamp(d, vec3(0.8, 0.2, -0.55), 0.02, 0.014);
  c += vec3(0.9, 1.0, 0.95) * 8.0 * lamp(d, vec3(-0.9, -0.1, -0.2), 0.02, 0.014);
  // what comes back up from below: a little living green, and a warmer patch beside it
  c += vec3(0.25, 0.7, 0.42) * 0.3 * smoothstep(0.55, 0.95, dot(d, normalize(vec3(0.2, -1.0, 0.25))));
  c += vec3(0.9, 0.45, 0.3) * 0.14 * smoothstep(0.65, 0.97, dot(d, normalize(vec3(-0.6, -0.75, -0.2))));
  gl_FragColor = vec4(c, 1.0);
}`;

export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const room = new THREE.Scene();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(50, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: FRAG,
    })
  );
  room.add(shell);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(room, 0.02).texture;
  pmrem.dispose();
  shell.geometry.dispose();
  (shell.material as THREE.Material).dispose();
  return tex;
}
