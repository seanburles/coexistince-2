// Asking for a shell: the growing is done aside (see grow.worker.ts) and the shell comes back whole.

import * as THREE from 'three';
import type { Recipe, Shell } from './shell';
import type { Laid } from './membranes';
import type { Solid } from '../export/sheets';
import type { Report } from '../export/stl';

interface Grown {
  id: number;
  position: Float32Array; normal: Float32Array; ao: Float32Array; axis: Float32Array; born: Float32Array; bead: Float32Array | null; index: Uint32Array;
  sites: Float32Array; inner: Float32Array; depth: number; group: Int32Array; ports: number[]; veiled: number[] | null; margins: Shell['wall']['margins'] | null; stands: Float32Array | null;
  counts: Shell['counts']; ms: Shell['ms'];
}

let worker: Worker | null = null;
let asked = 0;
const waiting = new Map<number, { done: (s: Shell) => void; fail: (e: unknown) => void }>();

function aside(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./grow.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e: MessageEvent<Grown>) => {
    const m = e.data, w = waiting.get(m.id);
    if (!w) return;
    waiting.delete(m.id);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(m.position, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(m.normal, 3));
    geometry.setAttribute('aAO', new THREE.BufferAttribute(m.ao, 1));
    geometry.setAttribute('aAxis', new THREE.BufferAttribute(m.axis, 3));
    geometry.setAttribute('aBorn', new THREE.BufferAttribute(m.born, 1));
    if (m.bead) geometry.setAttribute('aBead', new THREE.BufferAttribute(m.bead, 1));
    geometry.setIndex(new THREE.BufferAttribute(m.index, 1));
    geometry.computeBoundingSphere();
    const dirs = (f: Float32Array) => {
      const out: THREE.Vector3[] = [];
      for (let i = 0; i < f.length; i += 3) out.push(new THREE.Vector3(f[i], f[i + 1], f[i + 2]));
      return out;
    };
    w.done({ geometry, wall: { sites: dirs(m.sites), inner: dirs(m.inner), depth: m.depth, group: m.group, ports: m.ports, ...(m.veiled ? { veiled: m.veiled } : {}), ...(m.margins ? { margins: m.margins } : {}), ...(m.stands ? { stands: m.stands } : {}) }, counts: m.counts, ms: m.ms });
  };
  worker.onerror = (e) => {
    for (const w of waiting.values()) w.fail(e);
    waiting.clear();
  };
  return worker;
}

export function growShellAside(recipe: Recipe): Promise<Shell> {
  return new Promise((done, fail) => {
    const id = ++asked;
    waiting.set(id, { done, fail });
    aside().postMessage({ id, recipe });
  });
}

/** A skeleton with its sheets made one piece with it, as a printer is given it (see src/export/sheets.ts). */
export interface Print {
  geometry: THREE.BufferGeometry;
  solid: Solid;
  /** what a printer would find in it, as it would stand with its longest side 100 mm: sizes go as that side does, and material as its cube */
  report: Report & { scale: number };
}

// It is made by a worker of its own, so a body that is being grown never waits behind one; and there is only ever
// one being made: asking for another gives the first up, since it is for a body that is no longer shown.
let solidWorker: Worker | null = null;
let solidAsked = 0;
let solidWaiting: { id: number; fail: (e: unknown) => void } | null = null;

/** Null where the body has no sheet that can be made one piece with its bone. A job given up for a later one fails with 'given up'. */
export function growSolidAside(recipe: Recipe, laid: Laid[]): Promise<Print | null> {
  if (solidWaiting) { solidWorker?.terminate(); solidWorker = null; solidWaiting.fail(new Error('given up')); solidWaiting = null; }
  return new Promise((done, fail) => {
    const id = ++solidAsked, w = (solidWorker ??= new Worker(new URL('./grow.worker.ts', import.meta.url), { type: 'module' }));
    solidWaiting = { id, fail };
    w.onmessage = (e: MessageEvent<{ id: number; solid: Solid | null; report: (Report & { scale: number }) | null; error?: string }>) => {
      const m = e.data;
      if (m.id !== id) return;
      solidWaiting = null;
      if (m.error) { fail(new Error(m.error)); return; }
      if (!m.solid || !m.report) { done(null); return; }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(m.solid.position, 3));
      geometry.setIndex(new THREE.BufferAttribute(m.solid.index, 1));
      done({ geometry, solid: m.solid, report: m.report });
    };
    w.onerror = (e) => { if (solidWaiting?.id === id) solidWaiting = null; solidWorker?.terminate(); solidWorker = null; fail(e); };
    w.postMessage({ id, recipe, laid });
  });
}
