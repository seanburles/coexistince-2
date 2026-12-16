// What a fruiting body lets go of.
//
// A fungus that is fruiting sheds spores: a few at a time while the body it stands on is still,
// and many as that body moves, for it is the water going by that takes them. They leave from
// the fungi themselves, in the fungi's own colour, and are left behind: so a body that has
// crossed the room has drawn a line of them across it, which spreads, drifts and is gone.
// Nothing sheds that is not fruiting, and how far a fungus fruits is the water in the ground
// of its place this hour (see `levelsAt`): a body from dry ground crosses the room and leaves
// nothing.

import * as THREE from 'three';

export interface Spores {
  /** let one go: from a place, going a way, in a colour */
  shed(at: THREE.Vector3, way: THREE.Vector3, colour: THREE.Color): void;
  step(dt: number, secs: number, tall: number, fov: number): void;
  dispose(): void;
}

export function growSpores(scene: THREE.Scene, count = 700): Spores {
  const pos = new Float32Array(count * 3).fill(99), vel = new Float32Array(count * 3), col = new Float32Array(count * 3);
  // (x: how far through its time it is, past 1 it is gone; y: how big it is; z: what sets it apart from the rest)
  const life = new Float32Array(count * 3).fill(2), span = new Float32Array(count);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aLife', new THREE.BufferAttribute(life, 3));
  const u = { uPx: { value: 600 }, uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: 'attribute vec3 aLife; uniform float uPx; uniform float uTime; varying float vA; varying vec3 vCol;\n' +
      'void main() { vCol = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;\n' +
      // it comes up, glints as it turns, and goes out slowly
      '  vA = smoothstep(0.0, 0.06, aLife.x) * (1.0 - smoothstep(0.55, 1.0, aLife.x)) * (0.55 + 0.45 * sin(uTime * (1.5 + aLife.z * 2.5) + aLife.z * 40.0));\n' +
      '  gl_PointSize = aLife.x >= 1.0 ? 0.0 : max(1.5, uPx * aLife.y / -mv.z); }',
    fragmentShader: 'varying float vA; varying vec3 vCol;\nvoid main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0 || vA <= 0.0) discard; float a = (1.0 - d) * (1.0 - d); gl_FragColor = vec4(vCol * (0.55 + 0.9 * a), a * vA); }',
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 13;
  scene.add(points);
  let next = 0, live = 0;
  return {
    shed(at, way, colour) {
      const i = next++ % count, z = Math.random();
      for (let c = 0; c < 3; c++) { pos[i * 3 + c] = at.getComponent(c); vel[i * 3 + c] = way.getComponent(c); }
      // (a spore is paler than what it fell from)
      const pale = 0.25 + 0.35 * Math.random();
      col[i * 3] = colour.r + (1 - colour.r) * pale; col[i * 3 + 1] = colour.g + (1 - colour.g) * pale; col[i * 3 + 2] = colour.b + (1 - colour.b) * pale;
      life[i * 3] = 0; life[i * 3 + 1] = 0.014 + 0.016 * z * z; life[i * 3 + 2] = Math.random();
      span[i] = 5 + 5 * Math.random();
      geo.getAttribute('color').needsUpdate = true;
      live = 11;
    },
    step(dt, secs, tall, fov) {
      if (live <= 0) return;
      live -= dt;
      u.uTime.value = secs;
      u.uPx.value = tall / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
      const drag = Math.exp(-dt / 1.1);
      for (let i = 0; i < count; i++) {
        const o = i * 3;
        if (life[o] >= 1) continue;
        life[o] += dt / span[i];
        const k = life[o + 2] * 50;
        // the water it hangs in is never quite still, and it sinks, a very little
        vel[o] = vel[o] * drag + 0.012 * Math.sin(secs * 0.5 + k) * dt;
        vel[o + 1] = vel[o + 1] * drag + (0.01 * Math.sin(secs * 0.43 + k * 1.7) - 0.006) * dt;
        vel[o + 2] = vel[o + 2] * drag + 0.012 * Math.cos(secs * 0.37 + k * 2.3) * dt;
        pos[o] += vel[o] * dt; pos[o + 1] += vel[o + 1] * dt; pos[o + 2] += vel[o + 2] * dt;
      }
      geo.getAttribute('position').needsUpdate = true;
      geo.getAttribute('aLife').needsUpdate = true;
    },
    dispose() { scene.remove(points); geo.dispose(); mat.dispose(); },
  };
}
