// Makes files for a printer beside the page that asks for them (press.ts).

import { inspect, toSTL } from '../export/stl';
import { bothOf, type Joins } from './joined';
import { brought } from './keep';
import { skeletonOf } from './print';
import { grow, type Beside, type Day, type Grown, type Habit } from './sim';
import type { Printed } from './studio';

/** Whose skeleton: where that body is kept, and by what it is known there; or what it is grown from, if it is kept nowhere, or not to be found there, or is another one by now. How long its longest side is to be, and the least that any part of it is thick, both in millimetres; and what the file says of itself */
export interface Order extends Source { /** or both of two that have grown together, and how they have (joined.ts) */ both?: Joins & { of: [Source, Source] }; mm: number; least: number; name: string }
export interface Source { url?: string; from?: string; grow?: { days: Day[]; habit: Habit; beside?: Beside } }
const sourced = async ({ url, from, grow: g }: Source): Promise<Grown | null> => { const kept = url ? await brought(url).catch(() => null) : null; return kept && (!from || kept.from === from) ? kept : g ? grow(g.days, g.habit, 24, undefined, g.beside) : null; };

self.onmessage = async ({ data: { both, mm, least, name, ...one } }: MessageEvent<Order>) => {
  const tell = (t: Printed | { failed: string }, over: Transferable[] = []) => (self as unknown as Worker).postMessage(t, over);
  try {
    const all = await Promise.all((both?.of ?? [one]).map(sourced)); if (all.some((g) => !g)) return tell({ failed: 'It is not on file here. Open it, and save it from the Creator.' });
    const { pos, index, open, were, set } = both ? bothOf(all as [Grown, Grown], both, mm, least) : skeletonOf(all[0]!, mm, least), surface = { getAttribute: () => ({ array: pos }), getIndex: () => ({ array: index }) } as unknown as Parameters<typeof toSTL>[0], file = toSTL(surface, mm, name);
    tell({ file, report: inspect(surface, mm), pores: { open, were }, set }, [file]);
  } catch (e) { tell({ failed: (e as Error).message || 'It could not be made.' }); }
};
