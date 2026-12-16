// How a body gets from where it is to where it means to be.
//
// Nothing here is carried along a line, and nothing starts or stops in a single frame. A body
// that is not where it means to be pushes with what it has inside it, in a slow measure: it
// draws its soft body in, and what it held goes out behind it in a puff; then it lets go and
// glides, slowing, while it fills again. The push comes on and goes off smoothly, so what is
// seen is a body that surges and eases and never one that jumps. It does not hold a straight
// course either: it wanders a little to one side and back, and mends it as it goes.
//
// Its bone is hard and does not change size. Only the soft body inside is drawn in and let out.
//
// Each kind has its own measure. Chambers are slow and strong. A mantle closes along its seam.
// A core wrings itself. Strands row, quick and short. A hunter does all of it faster.
//
// Only what cannot swim is carried: two that are joined keep their places exactly, and in a
// gale both are thrown about by the wind and not by themselves.

import * as THREE from 'three';
import type { Body, Inner, Stage } from './stage';

/** how long its measure is (s), and how far one push of it sends it */
const MEASURE: Record<Inner, [number, number]> = { chambers: [1.7, 0.21], mantle: [1.25, 0.17], core: [1.45, 0.19], ferro: [1.1, 0.16], strands: [0.95, 0.12], none: [1.4, 0.16] };

export interface Wake {
  /** a puff of what a body pushes out: from a place, going a way, in a colour, as much as `amount` (0..1) */
  puff(from: THREE.Vector3, way: THREE.Vector3, colour: THREE.Color, amount: number, wide: number): void;
}

/** What bodies push out behind them, for the whole room: it drifts, spreads and is gone. */
export function growWake(stage: Stage, count = 240): Wake {
  const pos = new Float32Array(count * 3).fill(99), vel = new Float32Array(count * 3), col = new Float32Array(count * 3), life = new Float32Array(count * 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // (x: how far through its time it is, past 1 it is gone; y: how big it is)
  geo.setAttribute('aLife', new THREE.BufferAttribute(life.fill(2), 2));
  const u = { uPx: { value: 600 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: 'attribute vec2 aLife; uniform float uPx; varying float vAge; varying vec3 vCol;\nvoid main() { vAge = aLife.x; vCol = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aLife.x >= 1.0 ? 0.0 : max(1.0, uPx * aLife.y * (0.6 + 1.6 * aLife.x) / -mv.z); }',
    fragmentShader: 'varying float vAge; varying vec3 vCol;\nvoid main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0 || vAge >= 1.0) discard; float a = (1.0 - d * d) * (1.0 - vAge) * (1.0 - vAge) * smoothstep(0.0, 0.08, vAge); gl_FragColor = vec4(vCol * 0.5, a); }',
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 13;
  stage.scene.add(points);
  let next = 0, live = 0;
  const side = new THREE.Vector3(), up = new THREE.Vector3(), tmp = new THREE.Vector3();
  stage.each((dt) => {
    u.uPx.value = stage.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2)));
    if (live <= 0) return;
    live -= dt;
    const drag = Math.exp(-dt / 0.8);
    for (let i = 0; i < count; i++) {
      if (life[i * 2] >= 1) continue;
      life[i * 2] += dt / 1.9;
      for (let k = 0; k < 3; k++) { vel[i * 3 + k] *= drag; pos[i * 3 + k] += vel[i * 3 + k] * dt; }
      pos[i * 3 + 1] += 0.02 * dt;
    }
    geo.getAttribute('position').needsUpdate = true;
    geo.getAttribute('aLife').needsUpdate = true;
  });
  return {
    puff(from, way, colour, amount, wide) {
      side.crossVectors(way, Math.abs(way.y) < 0.9 ? tmp.set(0, 1, 0) : tmp.set(1, 0, 0)).normalize();
      up.crossVectors(way, side);
      const n = Math.round(9 + 16 * amount);
      for (let k = 0; k < n; k++) {
        const i = next++ % count, a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
        const sx = Math.cos(a) * r, sy = Math.sin(a) * r, speed = (0.25 + 0.6 * Math.random()) * (0.45 + 0.7 * amount);
        for (let c = 0; c < 3; c++) {
          const s = side.getComponent(c) * sx + up.getComponent(c) * sy;
          pos[i * 3 + c] = from.getComponent(c) + s * wide;
          vel[i * 3 + c] = way.getComponent(c) * speed + s * 0.16;
        }
        const pale = 0.1 + 0.45 * Math.random();
        col[i * 3] = colour.r + (1 - colour.r) * pale; col[i * 3 + 1] = colour.g + (1 - colour.g) * pale; col[i * 3 + 2] = colour.b + (1 - colour.b) * pale;
        life[i * 2] = 0; life[i * 2 + 1] = 0.05 + 0.1 * Math.random();
      }
      geo.getAttribute('color').needsUpdate = true;
      live = 2.2;
    },
  };
}

export interface Swimmer {
  /** where it is */
  pos: THREE.Vector3;
  /**
   * Make for a place, for one frame. `carried` (0..1) is how far something else holds it to that
   * place; `eager` is how much quicker than its own measure it goes; `free` says whether it
   * may use its inner body to push with (it may not while it is holding that out to another).
   */
  toward(target: THREE.Vector3, dt: number, carried: number, eager: number, free: boolean): void;
}

export function swimmer(body: Body, stage: Stage, wake: Wake): Swimmer {
  const [every, far] = MEASURE[body.kind];
  const pos = body.group.position.clone(), vel = new THREE.Vector3(), gap = new THREE.Vector3(), want = new THREE.Vector3(), way = new THREE.Vector3(), from = new THREE.Vector3(), off = new THREE.Vector3();
  const base = body.group.scale.x, own = Math.random() * 40;
  // where it is in its measure (0..1, the push is about the middle), how far it is held, how hard it is trying, and how long it has been at it
  let beat = Math.random(), held = 1, effort = 0, t = 0, begun = false;
  const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  return {
    pos,
    toward(target, dt, carried, eager, free) {
      if (!begun || stage.calm) { begun = true; pos.copy(target); vel.set(0, 0, 0); body.breathe(1); return; }
      t += dt;
      // (what holds it takes hold, and lets go, over a moment)
      held += (carried - held) * (1 - Math.exp(-dt / 0.35));
      gap.copy(target).sub(pos);
      const dist = gap.length();
      // how hard it is trying: not at all when it is as good as there, or held
      effort += (smooth(0.04, 0.3, dist) * (1 - held) - effort) * (1 - Math.exp(-dt / 0.5));
      // its measure runs slower when there is little to do
      const before = beat;
      beat = (beat + (dt * eager * (0.45 + 0.55 * effort)) / every) % 1;
      // the push: nothing, then all of it, then nothing, with no corner anywhere
      const push = Math.pow(0.5 - 0.5 * Math.cos(beat * Math.PI * 2), 2);

      // where it would go, and how fast: quicker the further it has to go, and never straight at it
      const cap = (far / every) * eager * (1.8 + 2 * Math.min(1.5, dist));
      want.copy(gap).multiplyScalar(1.15 * eager);
      if (want.length() > cap) want.setLength(cap);
      off.set(Math.sin(t * 0.37 + own), Math.sin(t * 0.29 + own * 1.7), Math.sin(t * 0.43 + own * 2.3));
      if (dist > 1e-4) off.addScaledVector(gap, -off.dot(gap) / (dist * dist));
      want.addScaledVector(off, 0.3 * want.length() * effort);
      // it takes that speed up as it pushes, and the water slows it between
      vel.addScaledVector(want.sub(vel), 1 - Math.exp(-dt * 4 * (0.1 + 0.9 * push)));
      vel.multiplyScalar(Math.exp(-dt * 0.9));
      pos.addScaledVector(vel, dt);
      // what holds it, holds it to its place
      if (held > 0.002) { const k = 1 - Math.exp(-dt * 16 * held * held); pos.lerp(target, k); vel.multiplyScalar(1 - k); }

      // its soft body is drawn in as it pushes and lets out again as it glides: the bone does not change
      body.breathe(1 - 0.055 * effort * Math.pow(0.5 - 0.5 * Math.cos(((beat + 0.93) % 1) * Math.PI * 2), 1.5));
      // as the push begins, what it pushes with goes out behind it
      if (before < 0.3 && beat >= 0.3 && effort > 0.25 && vel.lengthSq() > 1e-5) {
        way.copy(vel).normalize();
        body.group.updateMatrixWorld();
        from.copy(body.centre).applyMatrix4(body.group.matrixWorld).addScaledVector(way, -body.radius * 0.7 * base);
        wake.puff(from, way.negate(), body.tint, effort, body.radius * 0.4 * base);
        if (free) {
          if (body.tissue) body.tissue.press(0.25 + 0.35 * effort);
          body.soft?.stroke(0.7 * effort);
        }
      }
    },
  };
}
