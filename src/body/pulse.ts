// The beat of a body.
//
// Every soft body has one heart, and everything soft on it keeps that heart's time. A beat is a stroke, a smaller
// stroke a third of a beat after it, and a rest: as a heart's is, though several times slower. It starts at one
// place on the body and travels. Each part takes it later the further it lies from there, so the beat is seen to
// pass through the body, bladder after bladder and hair after hair, as a wave passes down the arms of a jellyfish.
// No two neighbours move at once, and none moves at random.
//
// Nothing here is measured from an animal. How fast it beats is set by the same reading that already sets the pace
// of the body it is in (see `growBody`); the form of the beat is the work's own.

import * as THREE from 'three';

const TAU = Math.PI * 2;
/** (the time before a stroke is run through a little quicker than the time after it: so it rises faster than it falls) */
const SKEW = 0.2, DUB = TAU * 0.3 + SKEW * Math.cos(TAU * 0.3);

/** How many beats a second a body has at rest: one in a little under three seconds. */
export const BEAT = 1 / 2.8;

/** One beat, by how far through it it is, in beats: 0 at rest, 1 at the top of the stroke, a little under a half at the top of the second. */
export function lubdub(x: number): number {
  const p = TAU * x, w = p + SKEW * Math.cos(p);
  return Math.exp(-6 * (1 - Math.cos(w - SKEW))) + 0.45 * Math.exp(-9 * (1 - Math.cos(w - DUB)));
}

/** the same, for a shader */
export const LUBDUB = `float plBeat(float x) { float p = 6.2832 * x, w = p + ${SKEW.toFixed(2)} * cos(p); return exp(-6.0 * (1.0 - cos(w - ${SKEW.toFixed(2)}))) + 0.45 * exp(-9.0 * (1.0 - cos(w - ${DUB.toFixed(4)}))); }`;

export interface Pulse {
  /** how many beats it has had, and how far through the next it is */
  at: number;
  /** how many beats a second it is to have. It comes to this over a second or two: a heart does not change its pace in one beat */
  rate: number;
  /** how deep a beat is to be, 0 to 1: nothing for a dead body, or for a visitor who has asked for stillness. It comes to this slowly too */
  depth: number;
  /** how many beats late the far side of the soft body is */
  spread: number;
  /** how late the beat is at a point of the body (in the body's own space), in beats: none where it starts */
  late(x: number, y: number, z: number): number;
  /** the beat as it is just now at a place that late: 0 at rest, 1 at the top of the stroke */
  beat(late: number): number;
  /** a slow even swing at a place that late, -1 to 1: `per` swings to a beat, and `waves` of them across the body at once */
  swing(late: number, per?: number, waves?: number): number;
  /** where a slow swing is at a place that late, as an angle: for whatever swings in more ways than one */
  turn(late: number, per?: number, waves?: number): number;
  /**
   * Say where the soft body is, from points of it (x, y, z, one after another, in the body's own space): its middle is
   * taken as theirs and its reach as the furthest of them. It is the soft body the beat crosses, not the whole
   * skeleton, which may stand far out past it in sails and spines.
   */
  seat(points: ArrayLike<number>): void;
  /** the beat starts on the side of the body this point is on (in the body's own space), and crosses to the other */
  aim(x: number, y: number, z: number): void;
  /** the beat starts at the middle of the body and goes outward, every way at once */
  outward(): void;
  /** it is startled: it beats faster by this much (0.5 is half as fast again), and comes back to its own pace over some seconds */
  race(by: number): void;
  /**
   * It is keeping step with something outside it (a sound that keeps time: see stage/attune.ts): how many beats a
   * second it has for that, in place of its own. Null, and its pace is its own. It comes to this as it comes to any pace.
   */
  led: number | null;
  /**
   * And how far behind where that would have it, it is, in beats (below 0, ahead). It makes that up over a second or
   * so, a little in every frame and never by a jump. It is told each frame, and forgotten as soon as it is used.
   */
  behind: number;
  step(dt: number): void;
  /** for a body's materials (see `lit`): which way the beat travels, where the body's middle is, and how the beat stands */
  uniforms: { way: THREE.Vector4; mid: THREE.Vector4; now: THREE.Vector4 };
}

/**
 * A heart for a body whose middle is at `centre` and which reaches `radius` from it. `spread` is how many beats late
 * the far side of the body is. `start` sets where in a beat it begins, so that two bodies in one room are not in step.
 */
export function pulse(o: { centre: THREE.Vector3; radius: number; spread?: number; start?: number }): Pulse {
  const spread = o.spread ?? 0.8, from = new THREE.Vector3(0.25, 1, 0.15).normalize();
  let R = Math.max(1e-6, o.radius), radial = false;
  const way = new THREE.Vector4(0, 0, 0, 0), mid = new THREE.Vector4(o.centre.x, o.centre.y, o.centre.z, spread / 2);
  const set = () => {
    if (radial) { way.set(0, 0, 0, spread / R); mid.w = 0; }
    else { const k = -spread / (2 * R); way.set(from.x * k, from.y * k, from.z * k, 0); mid.w = spread / 2; }
  };
  // (how far through a beat it is; how deep the beat is as it is shown; and at the top of a stroke, how far round toward
  // amber every colour of the body is turned, as an angle, and how much lighter it is: see `lit`)
  const now = new THREE.Vector4(0, 0, 0.95, 0.2);
  let going = BEAT, deep = 0, raced = 0;
  const self: Pulse = {
    at: ((o.start ?? 0) % 97) / 97, rate: BEAT, depth: 1, spread, led: null, behind: 0,
    late(x, y, z) {
      const dx = x - mid.x, dy = y - mid.y, dz = z - mid.z;
      return dx * way.x + dy * way.y + dz * way.z + mid.w + (way.w > 0 ? way.w * Math.hypot(dx, dy, dz) : 0);
    },
    beat: (late) => deep * lubdub(self.at - late),
    turn: (late, per = 1, waves = 1.6) => TAU * (self.at * per - late * waves),
    swing: (late, per = 1, waves = 1.6) => Math.sin(TAU * (self.at * per - late * waves)),
    seat(points) {
      const n = Math.floor(points.length / 3);
      if (n === 0) return;
      let x = 0, y = 0, z = 0, far = 0;
      for (let i = 0; i < n; i++) { x += points[i * 3]; y += points[i * 3 + 1]; z += points[i * 3 + 2]; }
      x /= n; y /= n; z /= n;
      for (let i = 0; i < n; i++) far = Math.max(far, Math.hypot(points[i * 3] - x, points[i * 3 + 1] - y, points[i * 3 + 2] - z));
      mid.x = x; mid.y = y; mid.z = z;
      R = Math.max(1e-6, far);
      set();
    },
    aim(x, y, z) {
      const dx = x - mid.x, dy = y - mid.y, dz = z - mid.z, l = Math.hypot(dx, dy, dz);
      if (l < 1e-6) return;
      from.set(dx / l, dy / l, dz / l);
      radial = false;
      set();
    },
    outward() { radial = true; set(); },
    race(by) { raced = Math.max(raced, by); },
    step(dt) {
      raced *= Math.exp(-dt / 4);
      going += ((self.led ?? self.rate) * (1 + raced) - going) * (1 - Math.exp(-dt / 1.5));
      deep += (Math.min(1, Math.max(0, self.depth)) - deep) * (1 - Math.exp(-dt / 2));
      // (what it is behind by is made up by going a little faster, or slower: it never stops, and never goes back)
      self.at += going * dt + Math.max(-0.5 * going * dt, Math.min(0.8 * going * dt, self.behind * (1 - Math.exp(-dt / 0.9))));
      self.behind = 0;
      // (a shader is told only where in a beat it is, not how many there have been: a large number loses its fine part)
      now.x = self.at % 16; now.y = deep;
    },
    uniforms: { way, mid, now },
  };
  // (until it is aimed, the beat starts at the top of the body and goes down it)
  set();
  return self;
}
