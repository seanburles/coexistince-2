// The outline of a body's bone, for keeping two bodies out of one another.
//
// Bone is hard: one body cannot be inside another's. So how far a body's bone stands out from its own middle, in any
// one direction, is found once from the bone itself (its outermost points, a few hundred of them) and kept. Two bodies
// are clear of one another when, along the line between their middles, what one stands out toward the other and what
// the other stands out toward it do not meet. That is sure, however each is turned. It is a little more than is needed
// where a body is hollowed (a horn of one is not let into the open mouth of the other): they bump a little early
// there, and never late.
//
// Only bone counts. Hairs, arms and what a body holds out to another are soft, and may lie across the other.

import * as THREE from 'three';
import type { Body } from './stage';

export interface Hull {
  /** how far its bone stands out from its own middle toward a direction in the room, as it is turned and sized just now */
  reach(dir: THREE.Vector3): number;
}

/** how many directions the bone is looked along, to find its outermost points; and about how many of its points are looked at */
const WAYS = 420, POINTS = 24000;

export function hullOf(body: Body): Hull {
  const at = body.shell.geometry.getAttribute('position'), every = Math.max(1, Math.floor(at.count / POINTS));
  const src = at.array as ArrayLike<number>, step = (at as THREE.BufferAttribute & { data?: { stride: number } }).data?.stride ?? at.itemSize;
  const kept = new Set<number>();
  // (the directions are spread evenly, as the seeds of a sunflower are)
  for (let k = 0; k < WAYS; k++) {
    const y = 1 - (2 * (k + 0.5)) / WAYS, r = Math.sqrt(1 - y * y), a = k * 2.399963229728653, dx = r * Math.cos(a), dz = r * Math.sin(a);
    let best = -Infinity, which = 0;
    for (let i = 0; i < at.count; i += every) { const o = i * step, d = src[o] * dx + src[o + 1] * y + src[o + 2] * dz; if (d > best) { best = d; which = i; } }
    kept.add(which);
  }
  const pts = new Float32Array(kept.size * 3);
  let n = 0;
  for (const i of kept) { pts[n++] = at.getX(i); pts[n++] = at.getY(i); pts[n++] = at.getZ(i); }
  const own = new THREE.Vector3(), turn = new THREE.Quaternion();
  return {
    reach(dir) {
      own.copy(dir).applyQuaternion(turn.copy(body.group.quaternion).invert());
      let far = 0;
      for (let i = 0; i < pts.length; i += 3) { const d = pts[i] * own.x + pts[i + 1] * own.y + pts[i + 2] * own.z; if (d > far) far = d; }
      return far * body.group.scale.x;
    },
  };
}
