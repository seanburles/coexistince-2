// How a body gets from where it is to where it means to be.
//
// Nothing here is carried along a line, and nothing starts or stops in a single frame. A body
// that is not where it means to be pushes with what it has inside it, in a slow measure: it
// draws its soft body in, and what it held goes out of it as jets (see `growWake`); then it lets go and
// glides, slowing, while it fills again. The push comes on and goes off smoothly, so what is
// seen is a body that surges and eases and never one that jumps. It does not hold a straight
// course either: it wanders a little to one side and back, and mends it as it goes.
//
// Its bone is hard and does not change size. Only the soft body inside is drawn in and let out. So the
// water it pushes leaves where the soft body meets the water and nowhere else: through the cells of its
// wall, and most of all through its ports and its open end (see `vents`). It leaves by the openings on the
// side the body is going from. Nothing is pushed out of the bone.
//
// Which side that is, is settled by the push and not by how the body happens to be drifting: a push sends the body
// the way it is about to go, so the water leaves by the openings that face away from that, and goes that way. And it
// leaves from where the body is, not from where it means to be.
//
// It turns the same way. To come round it pushes water out sideways, from an opening on one flank and
// one on the other, and it comes round in strokes, taking the turn up and easing off: never at one even
// rate from nothing. Or something else has hold of it and brings it round (see `face`).
//
// Each kind has its own measure. Chambers are slow and strong. A mantle closes along its seam.
// A core wrings itself. Strands row, quick and short. A hunter does all of it faster.
//
// Only what cannot swim is carried: two that are joined keep their places exactly, and in a
// gale both are thrown about by the wind and not by themselves.

import * as THREE from 'three';
import type { Body, Inner, Stage } from './stage';
import { former } from '../body/shell';

/** how long its measure is (s), and how far one push of it sends it */
const MEASURE: Record<Inner, [number, number]> = { chambers: [2.9, 0.25], mantle: [2.3, 0.2], core: [2.6, 0.22], ferro: [2.2, 0.18], strands: [1.8, 0.14], none: [2.4, 0.18] };

/** A place where a body's soft part meets the water: where (in the body's own space), which way is out, how wide it is, and how much goes through it. */
interface Vent { at: THREE.Vector3; out: THREE.Vector3; wide: number; much: number }

/**
 * The openings of a body: every cell of its wall, a little inside the bone, where the soft body lies; its ports,
 * which are wider and pass more; and its open ends, which pass most of all.
 */
function vents(body: Body): Vent[] {
  const R = body.recipe, shape = former(R.form, R.seed), wall = body.shell.wall, list: Vent[] = [];
  const far = new THREE.Vector3();
  const add = (d: THREE.Vector3, s: number, wide: number, much: number) => {
    const at = shape.place(d, s, 0, new THREE.Vector3());
    list.push({ at, out: shape.place(d, s + 0.12, 0, far).clone().sub(at).normalize(), wide, much });
  };
  const n = wall.sites.length, every = Math.max(1, Math.ceil(n / 220)), cell = Math.max(0.05, (body.radius * 1.1) / Math.sqrt(Math.max(12, n)));
  const rim = R.form.open > 0 ? 1 - R.form.open * 1.6 : 2, low = R.form.base ? R.form.base * 1.6 - 1 : -2;
  const ports = new Set(wall.ports.map((c) => wall.group[c]));
  for (let i = 0; i < n; i += every) {
    const d = wall.sites[i];
    if (d.y > rim || d.y < low) continue;
    const port = ports.has(wall.group[i]);
    add(d, 0.93, port ? cell * 2.2 : cell, port ? 3 : 1);
  }
  const end = (up: number, edge: number) => add(new THREE.Vector3(0, up, 0), Math.max(0.3, Math.abs(edge) * 0.92), body.radius * 0.6 * Math.sqrt(Math.max(0.05, 1 - edge * edge)), 6);
  if (R.form.open > 0) end(1, rim);
  if (R.form.base) end(-1, low);
  return list;
}

export interface Wake {
  /** what a body pushes out in one push: from a place, going a way, in a colour, as much as `amount` (0..1), across a width */
  puff(from: THREE.Vector3, way: THREE.Vector3, colour: THREE.Color, amount: number, wide: number): void;
}

/**
 * What bodies push out behind them, for the whole room.
 *
 * A push of water is not seen: what is seen is the fine matter hanging in the water, carried by it. So a
 * puff is a few dozen specks, each too small to be a thing in itself, let go across the back of the body.
 * They leave as a jet, and each is drawn out into a streak as long as it is fast. Then the jet does what a
 * jet in still water does: it rolls up into a ring that travels on, turning about its own core, so the specks
 * through its middle are carried forward and those round its outside are swept back and in again. The ring
 * slows and widens, the specks slow to points, and they go out one by one.
 */
export function growWake(stage: Stage, count = 720): Wake {
  const RINGS = 40;
  const pos = new Float32Array(count * 3).fill(99), vel = new Float32Array(count * 3), kick = new Float32Array(count * 3), col = new Float32Array(count * 3);
  // (x: how far through its time it is, past 1 it is gone; y: how fine it is; z: how long its time is; w: how bright)
  const life = new Float32Array(count * 4), of = new Uint8Array(count);
  for (let i = 0; i < count; i++) life[i * 4] = 2;
  // each ring: where its middle is, the way it travels, how wide it is, how fast it goes, how hard it turns, and how old it is
  const ring = Array.from({ length: RINGS }, () => ({ c: new THREE.Vector3(), way: new THREE.Vector3(0, 1, 0), wide: 0.2, speed: 0, turn: 0, age: 99 }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aVel', new THREE.BufferAttribute(vel, 3));
  geo.setAttribute('aLife', new THREE.BufferAttribute(life, 4));
  const u = { uPx: { value: 600 }, uHalf: { value: new THREE.Vector2(600, 400) } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    // a speck is drawn as long as the way it went in a sixth of a second, and as wide as it is fine: never less than the eye can hold
    vertexShader: `attribute vec3 aVel; attribute vec4 aLife; uniform float uPx; uniform vec2 uHalf;
varying float vAge; varying vec3 vCol; varying vec2 vDir; varying vec3 vShape;
void main() {
  vAge = aLife.x; vCol = color * aLife.w;
  vec4 mv = modelViewMatrix * vec4(position, 1.0), to = modelViewMatrix * vec4(position + aVel * 0.17, 1.0);
  vec4 here = projectionMatrix * mv, there = projectionMatrix * to;
  vec2 run = (there.xy / there.w - here.xy / here.w) * uHalf;
  float len = min(length(run), 64.0), fine = max(0.8, uPx * aLife.y / -mv.z);
  vDir = len > 0.01 ? normalize(run) : vec2(1.0, 0.0);
  float size = aLife.x >= 1.0 ? 0.0 : len + 4.0 * fine + 2.0;
  vShape = vec3(len * 0.5, fine, size);
  gl_Position = here; gl_PointSize = size;
}`,
    fragmentShader: `varying float vAge; varying vec3 vCol; varying vec2 vDir; varying vec3 vShape;
void main() {
  if (vAge >= 1.0) discard;
  vec2 p = (gl_PointCoord - 0.5) * vShape.z; p.y = -p.y;
  float along = dot(p, vDir), across = dot(p, vec2(-vDir.y, vDir.x));
  float d = length(vec2(max(abs(along) - vShape.x, 0.0), across)) / vShape.y;
  // (a streak is no brighter in all than the point it was drawn out from; and it comes and goes without a step)
  float a = exp(-d * d * 1.5) * vShape.y / (vShape.y + 0.6 * vShape.x) * smoothstep(0.0, 0.05, vAge) * pow(1.0 - vAge, 1.5);
  if (a < 0.004) discard;
  gl_FragColor = vec4(vCol, a);
}`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 13;
  stage.scene.add(points);
  let next = 0, turn = 0, live = 0;
  const side = new THREE.Vector3(), up = new THREE.Vector3(), tmp = new THREE.Vector3();
  stage.each((dt) => {
    const el = stage.renderer.domElement;
    u.uPx.value = el.height / (2 * Math.tan(THREE.MathUtils.degToRad(stage.camera.fov / 2)));
    u.uHalf.value.set(el.width / 2, el.height / 2);
    if (live <= 0) return;
    live -= dt;
    // a ring travels on, slowing, and widens as it goes
    for (const r of ring) {
      if (r.age > 6) continue;
      r.age += dt;
      const slow = Math.exp(-r.age / 1.5);
      r.c.addScaledVector(r.way, r.speed * slow * dt);
      r.wide += 0.045 * dt;
    }
    const still = Math.exp(-dt / 0.45);
    for (let i = 0; i < count; i++) {
      if (life[i * 4] >= 1) continue;
      life[i * 4] += dt / life[i * 4 + 2];
      const r = ring[of[i]], slow = Math.exp(-r.age / 1.5), x = pos[i * 3] - r.c.x, y = pos[i * 3 + 1] - r.c.y, z = pos[i * 3 + 2] - r.c.z;
      // where it is from the ring: how far along its way, and how far out from its axis
      const along = x * r.way.x + y * r.way.y + z * r.way.z;
      let ox = x - along * r.way.x, oy = y - along * r.way.y, oz = z - along * r.way.z;
      const out = Math.hypot(ox, oy, oz) || 1e-6;
      ox /= out; oy /= out; oz /= out;
      // the water turns about the ring's core: forward through its middle, back round its outside
      const core = r.wide * 0.38, off = out - r.wide, k = (r.turn * slow) / (off * off + along * along + core * core);
      const vo = k * along, va = -k * off;
      for (let c = 0; c < 3; c++) {
        kick[i * 3 + c] *= still;
        const v = (c === 0 ? ox : c === 1 ? oy : oz) * vo + r.way.getComponent(c) * va + kick[i * 3 + c];
        vel[i * 3 + c] = v;
        pos[i * 3 + c] += v * dt;
      }
    }
    geo.getAttribute('position').needsUpdate = true;
    geo.getAttribute('aVel').needsUpdate = true;
    geo.getAttribute('aLife').needsUpdate = true;
  });
  return {
    puff(from, way, colour, amount, wide) {
      side.crossVectors(way, Math.abs(way.y) < 0.9 ? tmp.set(0, 1, 0) : tmp.set(1, 0, 0)).normalize();
      up.crossVectors(way, side);
      const which = turn++ % RINGS, r = ring[which], speed = 0.14 + 0.3 * amount;
      r.c.copy(from); r.way.copy(way); r.wide = Math.max(0.05, wide * 0.7); r.speed = speed; r.age = 0;
      // (it turns hard enough that the water through its middle outruns the ring itself, as it does)
      r.turn = 4.6 * speed * r.wide * 0.38;
      // (fewer where there are fewer to spend, so none is taken back before its time)
      const n = Math.round((16 + 90 * amount) * Math.min(1, count / 720));
      for (let k = 0; k < n; k++) {
        const i = next++ % count, a = Math.random() * Math.PI * 2, rad = Math.sqrt(Math.random()) * 1.25;
        const sx = Math.cos(a) * rad, sy = Math.sin(a) * rad, back = (Math.random() - 0.65) * 0.5, jet = (0.35 + 0.9 * Math.random()) * speed * 1.6;
        of[i] = which;
        for (let c = 0; c < 3; c++) {
          const s = side.getComponent(c) * sx + up.getComponent(c) * sy;
          pos[i * 3 + c] = from.getComponent(c) + (s + way.getComponent(c) * back) * r.wide;
          // the jet it leaves on, and a little of its own way besides: no two specks go quite alike
          kick[i * 3 + c] = way.getComponent(c) * jet * (1 - 0.5 * Math.min(1, rad)) + (Math.random() - 0.5) * 0.07;
          vel[i * 3 + c] = kick[i * 3 + c];
        }
        // most of it is pale, as silt is; a little carries the body's colour
        const pale = 0.45 + 0.5 * Math.random();
        col[i * 3] = colour.r + (1 - colour.r) * pale; col[i * 3 + 1] = colour.g + (1 - colour.g) * pale; col[i * 3 + 2] = colour.b + (1 - colour.b) * pale;
        const big = Math.random();
        life[i * 4] = 0; life[i * 4 + 1] = 0.003 + 0.005 * big * big; life[i * 4 + 2] = 2 + 2.2 * Math.random(); life[i * 4 + 3] = 0.4 + 0.55 * Math.random();
      }
      geo.getAttribute('color').needsUpdate = true;
      live = 5;
    },
  };
}

/** For whoever is checking it: told of every push of water as it is made (the body, where it left from, which way, how much). Null unless set. */
export const watched: { puff: ((body: Body, from: THREE.Vector3, way: THREE.Vector3, amount: number) => void) | null } = { puff: null };

export interface Swimmer {
  /** where it is */
  pos: THREE.Vector3;
  /** how fast it is going, and which way */
  vel: THREE.Vector3;
  /**
   * It has come up against something hard: it is put `by` further along `dir` (a direction in the room), and whatever
   * speed it had the other way is lost, with a little of it turned back. Gives back how fast it was going into it.
   */
  bump(dir: THREE.Vector3, by: number): number;
  /**
   * Make for a place, for one frame. `carried` (0..1) is how far something else holds it to that
   * place; `eager` is how much quicker than its own measure it goes; `free` says whether it
   * may use its inner body to push with (it may not while it is holding that out to another).
   */
  toward(target: THREE.Vector3, dt: number, carried: number, eager: number, free: boolean): void;
  /**
   * Turn, for one frame, until one of its own directions (`own`) points a given way (`to`): in about `pace` seconds,
   * for a small turn. Left to itself it comes round in strokes, and at each stroke water goes out sideways from an
   * opening on either flank. `pulled` (0..1) says something else has hold of it and is bringing it round, as hard as
   * that: then it pushes nothing out, and turns as it is pulled. `hard` is how many times harder than its usual it
   * works at it, where it turns itself: it comes round that much faster, and puts out that much more water at each
   * stroke. Gives back how far it has still to turn, in radians.
   */
  face(own: THREE.Vector3, to: THREE.Vector3, dt: number, pace: number, pulled?: number, hard?: number): number;
  /** the place on its wall that lies nearest a given way out of its middle, in its own space: somewhere to take hold of it */
  grip(dir: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
}

export function swimmer(body: Body, stage: Stage, wake: Wake): Swimmer {
  const [every, far] = MEASURE[body.kind];
  const pos = body.group.position.clone(), vel = new THREE.Vector3(), gap = new THREE.Vector3(), want = new THREE.Vector3(), way = new THREE.Vector3(), from = new THREE.Vector3(), off = new THREE.Vector3();
  const own = Math.random() * 40;
  // where it is in its measure (0..1, the push is about the middle), how far it is held, how hard it is trying, and how long it has been at it
  let beat = Math.random(), held = 1, effort = 0, t = 0, begun = false;
  // the way its next push is to send it
  const shove = new THREE.Vector3();
  const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  // its openings, and for each (while one is being chosen) how well it serves
  const holes = vents(body), score = new Float32Array(holes.length);
  const o = new THREE.Vector3(), arm = new THREE.Vector3(), jet = new THREE.Vector3(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), across = new THREE.Vector3(1, 0, 0);
  // how fast it is turning, and about what; and where it is in the measure it turns by
  const spin = new THREE.Vector3(), axis = new THREE.Vector3(), mean = new THREE.Vector3();
  let stroke = Math.random();
  /** water goes out of one opening: from just inside it, where the body is now (and not where it is making for), the way `jet` says */
  const out = (h: Vent, amount: number) => {
    const size = body.group.scale.x;
    from.copy(h.at).multiplyScalar(size).applyQuaternion(body.group.quaternion).add(pos);
    watched.puff?.(body, from, jet, amount);
    wake.puff(from, jet, body.tint, amount, h.wide * size);
  };
  return {
    pos, vel,
    bump(dir, by) {
      pos.addScaledVector(dir, by);
      const into = -vel.dot(dir);
      if (into > 0) vel.addScaledVector(dir, into * 1.25);
      return Math.max(0, into);
    },
    grip(dir, to) {
      let best = -2, at = holes[0]?.at ?? body.centre;
      for (const h of holes) { const c = arm.copy(h.at).sub(body.centre).normalize().dot(dir); if (c > best) { best = c; at = h.at; } }
      return to.copy(at);
    },
    face(to0, to, dt, pace, pulled, work = 1) {
      o.copy(to0).applyQuaternion(body.group.quaternion);
      axis.crossVectors(o, to);
      const s = axis.length(), left = Math.atan2(s, o.dot(to));
      // (where nothing is to move, it is simply brought round)
      if (stage.calm) { body.group.quaternion.premultiply(turn.setFromUnitVectors(o, to).slerp(new THREE.Quaternion(), Math.exp(-dt / pace))); spin.set(0, 0, 0); return left; }
      if (s > 1e-5) axis.divideScalar(s); else axis.crossVectors(o, Math.abs(o.y) < 0.9 ? up : across).normalize();
      const self = pulled === undefined, before = stroke;
      stroke = (stroke + dt / (every * 0.85)) % 1;
      // as fast as would bring it round in its time, and never faster than a soft thing turns a hard one
      const rate = Math.min(self ? 0.5 * work : 0.7, left / pace) * (self ? 1 : pulled), push = self ? Math.pow(0.5 - 0.5 * Math.cos(stroke * Math.PI * 2), 2) : 0.55;
      spin.addScaledVector(mean.copy(axis).multiplyScalar(rate).sub(spin), 1 - Math.exp(-dt * (0.35 + 3.3 * push)));
      const fast = spin.length();
      if (fast > 1e-5) body.group.quaternion.premultiply(turn.setFromAxisAngle(mean.copy(spin).divideScalar(fast), fast * dt));
      // As a stroke begins, water goes out sideways from the opening that turns it best, and from one across the body
      // from that, the other way: the two together turn it and do not shove it aside.
      if (self && before < 0.3 && stroke >= 0.3 && left > 0.24 && holes.length) {
        let one = -1, two = -1, most = 0;
        holes.forEach((h, i) => {
          arm.copy(h.at).sub(body.centre).applyQuaternion(body.group.quaternion).normalize();
          score[i] = arm.cross(axis).length() * h.much * (0.55 + 0.45 * Math.random());
          if (score[i] > most) { most = score[i]; one = i; }
        });
        if (one >= 0) {
          const first = o.copy(holes[one].at).sub(body.centre).applyQuaternion(body.group.quaternion).normalize().clone();
          most = 0;
          holes.forEach((h, i) => { const c = arm.copy(h.at).sub(body.centre).applyQuaternion(body.group.quaternion).normalize().dot(first); if (c < -0.3 && score[i] > most) { most = score[i]; two = i; } });
          const hard = Math.min(1, (0.3 + 0.45 * Math.min(1, left / 1.3)) * Math.sqrt(work));
          for (const i of [one, two]) {
            if (i < 0) continue;
            const h = holes[i];
            arm.copy(h.at).sub(body.centre).applyQuaternion(body.group.quaternion).normalize();
            jet.crossVectors(arm, axis).normalize().multiplyScalar(0.8).addScaledVector(o.copy(h.out).applyQuaternion(body.group.quaternion), 0.55).normalize();
            out(h, hard);
          }
          if (body.tissue) body.tissue.press(0.2 + 0.25 * hard);
        }
      }
      return left;
    },
    toward(target, dt, carried, eager, free) {
      if (!begun || stage.calm) { begun = true; pos.copy(target); vel.set(0, 0, 0); body.breathe(1); return; }
      t += dt;
      // (the water slows whatever turn it has)
      spin.multiplyScalar(Math.exp(-dt * 0.5));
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
      want.addScaledVector(off, 0.16 * want.length() * effort);
      // The way this push is to send it: from how it is going now to how it means to be going. (Where it is going
      // nearly so already, that is simply the way it means to go.)
      shove.copy(want).sub(vel);
      if (shove.lengthSq() < 0.09 * want.lengthSq()) shove.copy(want);
      // it takes that speed up as it pushes, and the water slows it between
      vel.addScaledVector(want.sub(vel), 1 - Math.exp(-dt * 4 * (0.1 + 0.9 * push)));
      vel.multiplyScalar(Math.exp(-dt * 0.9));
      pos.addScaledVector(vel, dt);
      // what holds it, holds it to its place
      if (held > 0.002) { const k = 1 - Math.exp(-dt * 16 * held * held); pos.lerp(target, k); vel.multiplyScalar(1 - k); }

      // its soft body is drawn in as it pushes and lets out again as it glides: the bone does not change
      body.breathe(1 - 0.08 * effort * Math.pow(0.5 - 0.5 * Math.cos(((beat + 0.93) % 1) * Math.PI * 2), 1.5));
      // As the push begins, what it pushes with goes out of it: by the openings that face away from where the push is
      // to send it, the widest of them first, and out of each the way that opening faces, swept back.
      if (before < 0.3 && beat >= 0.3 && effort > 0.25 && shove.lengthSq() > 1e-6 && holes.length) {
        way.copy(shove).normalize();
        let sum = 0;
        holes.forEach((h, i) => { const c = -o.copy(h.out).applyQuaternion(body.group.quaternion).dot(way); score[i] = c > 0.25 ? c * c * h.much * (0.6 + 0.4 * Math.random()) : 0; });
        const chosen: number[] = [];
        for (let k = 0; k < 3; k++) {
          let best = -1;
          holes.forEach((_, i) => { if (score[i] > 0 && !chosen.includes(i) && (best < 0 || score[i] > score[best])) best = i; });
          if (best < 0) break;
          chosen.push(best); sum += score[best];
        }
        for (const i of chosen) {
          const h = holes[i];
          // (more back than out: what leaves a flank is swept behind, and does not stand out to the side)
          jet.copy(h.out).applyQuaternion(body.group.quaternion).multiplyScalar(0.45).addScaledVector(way, -0.75).normalize();
          out(h, Math.min(1, effort * (0.25 + 0.75 * (score[i] / sum))));
        }
        if (free) {
          if (body.tissue) body.tissue.press(0.25 + 0.35 * effort);
          body.soft?.stroke(0.7 * effort);
        }
      }
    },
  };
}
