// An arm of gel: what a body reaches with when it has no strand of its own to put out.
//
// It leaves the bone at the place the body touches others with, goes out to wherever it is
// sent, and carries beads either way, as a strand does. It answers to the same few words a
// strand answers to (reach, neck, take, give), so a meeting need not know which it has.

import * as THREE from 'three';
import { lit, patch } from '../body/light';
import type { Body } from './stage';

export interface Reacher {
  /** how far it is put out, 0 to 1, and the point it is put out to, in the body's own space */
  reach: number;
  toward: THREE.Vector3;
  /** 0 to 1: it thins toward breaking, a little short of its end */
  neck: number;
  /** how much of another body's it holds, 0 to 1 */
  taken: number;
  lead: number;
  /** where it ends just now, in the body's own space */
  tip(k: number, out: THREE.Vector3): THREE.Vector3;
  /** a bead of the other body's comes in at its end */
  take(amount: number): void;
  /** a bead of its own goes out along it; `arrived` is called when it gets there */
  give(amount: number, arrived: () => void): void;
}

export interface Arm extends Reacher {
  mesh: THREE.Object3D;
  /** make for the side of the other body that faces a given way out of its middle (in that body's own space) */
  aim?(dir: THREE.Vector3): void;
  step(dt: number, secs: number): void;
  dispose(): void;
}

const RINGS = 30, SIDES = 8;

export function growArm(body: Body, colour: string, other: string): Arm {
  const n = RINGS * SIDES;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), index: number[] = [];
  for (let r = 0; r < RINGS - 1; r++) for (let k = 0; k < SIDES; k++) {
    const a = r * SIDES + k, b = r * SIDES + ((k + 1) % SIDES);
    index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(index);
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.7, sheenColor: 0xffffff, iridescence: 0.5, iridescenceIOR: 1.33, envMapIntensity: 1.4 });
  // gel lets light through: it brightens where it turns away from the eye
  patch(mat, 'arm', (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n{ float turn = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n' +
        '  totalEmissiveRadiance += diffuseColor.rgb * (0.2 + pow(turn, 2.0) * 0.6); }',
    );
  });
  lit(mat, 'flesh');
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.visible = false;
  body.group.add(mesh);

  const own = new THREE.Color(colour), pale = own.clone().lerp(new THREE.Color(0xfff6ea), 0.55), guest = new THREE.Color(other), c = new THREE.Color();
  // it leaves the body a little inside the place it touches with, standing straight out of it
  const root = body.mark.clone().sub(body.centre).multiplyScalar(0.9).add(body.centre), out = body.mark.clone().sub(body.centre).normalize();
  const beads: { s: number; dir: number; vol: number; other: boolean; arrived?: () => void }[] = [];
  const P = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), end = new THREE.Vector3(), c1 = new THREE.Vector3(), c2 = new THREE.Vector3();
  let shown = 0;

  const self: Arm = {
    mesh, reach: 0, toward: body.mark.clone(), neck: 0, taken: 0, lead: 0,
    tip(_k, to) { return to.copy(root).lerp(self.toward, Math.min(1, self.reach)); },
    take(amount) { beads.push({ s: 1, dir: -1, vol: amount * 6, other: true }); self.taken = Math.min(1, self.taken + amount); },
    give(amount, arrived) { beads.push({ s: 0.02, dir: 1, vol: amount, other: false, arrived }); },
    step(dt, secs) {
      shown += (self.reach - shown) * (1 - Math.exp(-dt / 0.12));
      for (let i = beads.length - 1; i >= 0; i--) {
        const b = beads[i];
        b.s += b.dir * dt * 0.34;
        if (b.s > 1) { b.arrived?.(); beads.splice(i, 1); } else if (b.s < 0) beads.splice(i, 1);
      }
      mesh.visible = shown > 0.01;
      if (!mesh.visible) return;
      end.copy(root).lerp(self.toward, Math.min(1, shown));
      const len = end.distanceTo(root);
      // it goes out as it is rooted, and comes to its end along the line to it, wavering a little
      c1.copy(root).addScaledVector(out, len * 0.45);
      c2.copy(end).addScaledVector(T.copy(end).sub(root).normalize(), -len * 0.3);
      c2.x += 0.03 * Math.sin(secs * 0.9); c2.y += 0.03 * Math.sin(secs * 0.7 + 1);
      for (let r = 0; r < RINGS; r++) {
        const t = r / (RINGS - 1), m = 1 - t;
        P.set(0, 0, 0).addScaledVector(root, m * m * m).addScaledVector(c1, 3 * m * m * t).addScaledVector(c2, 3 * m * t * t).addScaledVector(end, t * t * t);
        T.set(0, 0, 0).addScaledVector(root, -3 * m * m).addScaledVector(c1, 3 * m * m - 6 * m * t).addScaledVector(c2, 6 * m * t - 3 * t * t).addScaledVector(end, 3 * t * t).normalize();
        U.crossVectors(T, Math.abs(T.y) < 0.9 ? V.set(0, 1, 0) : V.set(1, 0, 0)).normalize();
        V.crossVectors(T, U);
        // thick at the root, a pad at the end, a neck short of it when it is about to part; and a swelling wherever a bead is
        let rad = 0.03 * (1 - 0.45 * t) + 0.016 * Math.exp(-(((t - 1) / 0.06) ** 2));
        rad *= 1 - self.neck * Math.exp(-(((t - 0.8) / 0.07) ** 2));
        let swell = 0, foreign = 0;
        for (const b of beads) { const w = Math.exp(-(((t - b.s) / 0.05) ** 2)); swell += w * Math.min(1, b.vol); if (b.other) foreign = Math.max(foreign, w); }
        rad *= 1 + 0.9 * swell;
        if (r === RINGS - 1) rad *= 0.35;
        c.copy(own).lerp(pale, 0.25 + 0.5 * t).lerp(guest, Math.max(foreign, self.taken * 0.5 * (1 - t)));
        for (let k = 0; k < SIDES; k++) {
          const a = (k / SIDES) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), o = (r * SIDES + k) * 3;
          const nx = U.x * ca + V.x * sa, ny = U.y * ca + V.y * sa, nz = U.z * ca + V.z * sa;
          pos[o] = P.x + nx * rad; pos[o + 1] = P.y + ny * rad; pos[o + 2] = P.z + nz * rad;
          nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
          col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
        }
      }
      for (const name of ['position', 'normal', 'color']) geo.getAttribute(name).needsUpdate = true;
    },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
  return self;
}
