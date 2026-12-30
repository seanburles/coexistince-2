// Makes files for a printer of the older bodies, beside the page that asks for them (older.ts).

import type * as THREE from 'three';
import type { Laid } from '../body/membranes';
import { growShell, type Recipe } from '../body/shell';
import { solidOf } from './sheets';
import { inspect, toSTL, type Report } from './stl';

/** Whose skeleton: what it is grown from, and its sheets as they lie, if it has any. How long its longest side is to be, in millimetres; and what the file says of itself */
export interface Order { recipe: Recipe; laid?: Laid[]; mm: number; name: string }
/** The file, and what a printer finds in it; how many of its sheets are in it; and how thick those and its ribs are at that size, in millimetres */
export interface Made { file: ArrayBuffer; report: Report; sheets: number; sheet: number; rib: number }

self.onmessage = ({ data: { recipe, laid, mm, name } }: MessageEvent<Order>) => {
  const tell = (t: Made | { failed: string }, over: Transferable[] = []) => (self as unknown as Worker).postMessage(t, over);
  try {
    const whole = laid?.length ? solidOf(recipe, laid) : null, surface = whole ? ({ getAttribute: () => ({ array: whole.position }), getIndex: () => ({ array: whole.index }) } as unknown as THREE.BufferGeometry) : growShell(recipe).geometry;
    const report = inspect(surface, mm), file = toSTL(surface, mm, name);
    tell({ file, report, sheets: whole?.sheets ?? 0, sheet: (whole?.thick ?? 0) * report.scale, rib: 2 * recipe.rib * report.scale }, [file]);
  } catch (e) { tell({ failed: (e as Error).message || 'It could not be made.' }); }
};
