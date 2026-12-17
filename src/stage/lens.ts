// The lens the room is seen through.
//
// A drawing is sharp from front to back, even to its corners, and perfectly clean. A photograph
// of something small is none of those. So what is drawn is passed through a lens last of all:
// what lies well behind (or well in front of) the part looked at goes soft; the corners of the
// picture fall off a little into the dark; colours part by a hair toward its edges; and there is
// a fine grain over all of it, never the same from one frame to the next.
//
// How far off a thing is comes from the picture the close shade is worked out from (see the
// stage): where that is not being made (a body still growing, the X-ray, a small machine) nothing
// goes soft, and the rest of the lens is as it was. Empty water is never softened: it has no
// distance to be out of focus at.

import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const FRAG = `
#include <packing>
uniform sampler2D tDiffuse; uniform sampler2D tDepth;
uniform vec2 uPx; uniform vec2 uGrid; uniform vec2 uCam; uniform vec3 uFocus; uniform float uSoft; uniform float uReach; uniform float uTime; uniform float uAspect;
varying vec2 vUv;
/* how far out of focus it is here, 0 to 1; below 0 for empty water */
float blur(vec2 uv) {
  float d = texture2D(tDepth, uv).x;
  if (d > 0.99995) return -1.0;
  float z = -perspectiveDepthToViewZ(d, uCam.x, uCam.y);
  return clamp((abs(z - uFocus.x) - uFocus.y) / uFocus.z, 0.0, 1.0);
}
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  // colours part a little toward the edges of the picture
  vec2 off = (vUv - 0.5) * dot(vUv - 0.5, vUv - 0.5) * 0.006;
  vec3 c = vec3(texture2D(tDiffuse, vUv - off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + off).b);
  if (uSoft > 0.0) {
    float own = blur(vUv), turn = ign(gl_FragCoord.xy) * 6.2832, n = 1.0;
    vec3 sum = c;
    // (most of the picture is empty water, or sharp: four looks round about find that out, and the rest is not done there)
    float near = max(own, 0.0);
    for (int i = 0; i < 4; i++) { float a = turn + float(i) * 1.5708; near = max(near, blur(vUv + vec2(cos(a), sin(a)) * 0.6 * uReach * uPx)); }
    if (near > 0.03) for (int i = 0; i < 11; i++) {
      float f = float(i) + 0.5, r = sqrt(f / 11.0) * uReach, a = turn + f * 2.39996;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uPx;
      // (how far off things are is known more coarsely than the picture is drawn: each is asked a little to one side, a
      // different side each time, so that the coarseness shows as grain and not as steps)
      float b = blur(uv + (vec2(ign(gl_FragCoord.xy + 17.0 * f), ign(gl_FragCoord.yx + 31.0 * f)) - 0.5) * uGrid);
      // what is itself soft spreads as far as it is soft; and what is soft fades out into empty water at its edge
      float w = b < 0.0 ? step(r, max(own, 0.0) * uReach) : smoothstep(r - 1.0, r + 1.0, b * uReach);
      sum += texture2D(tDiffuse, uv).rgb * w; n += w;
    }
    c = mix(c, sum / n, uSoft);
  }
  // the corners fall off
  vec2 q = (vUv - 0.5) * vec2(min(1.0, uAspect), min(1.0, 1.0 / uAspect)) * 2.0;
  c *= 1.0 - 0.34 * smoothstep(0.55, 1.5, length(q));
  // grain: a little everywhere, more where there is light for it to be seen in
  float g = fract(sin(dot(gl_FragCoord.xy + 37.0 * fract(uTime * 1.7), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  c += g * 0.03 * (0.05 + sqrt(max(0.0, dot(c, vec3(0.3, 0.6, 0.1)))));
  gl_FragColor = vec4(max(c, vec3(0.0)), 1.0);
}`;

export class LensPass extends Pass {
  private quad: FullScreenQuad;
  uniforms = {
    tDiffuse: { value: null as THREE.Texture | null }, tDepth: { value: null as THREE.Texture | null },
    // one pixel of the picture; the camera's near and far; where it is focused, how deep a slab of the room is sharp, and over how much further it goes fully soft
    uPx: { value: new THREE.Vector2(1, 1) }, uGrid: { value: new THREE.Vector2(0, 0) }, uCam: { value: new THREE.Vector2(0.05, 60) }, uFocus: { value: new THREE.Vector3(4, 1, 1) },
    // how far the softening is on at all (0 to 1), and how many pixels across the softest is spread
    uSoft: { value: 0 }, uReach: { value: 8 }, uTime: { value: 0 }, uAspect: { value: 1 },
  };
  constructor() {
    super();
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: this.uniforms, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: FRAG,
    }));
  }
  render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget) {
    this.uniforms.tDiffuse.value = readBuffer.texture;
    this.uniforms.uPx.value.set(1 / readBuffer.width, 1 / readBuffer.height);
    this.uniforms.uAspect.value = readBuffer.width / readBuffer.height;
    { const d = this.uniforms.tDepth.value?.image as { width: number; height: number } | undefined;
      if (d && d.width > 0) this.uniforms.uGrid.value.set(1 / d.width, 1 / d.height); }
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }
  dispose() { this.quad.material.dispose(); this.quad.dispose(); }
}
