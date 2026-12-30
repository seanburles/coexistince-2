// The skeleton of a body as a file for a printer, for a page on which that body does not stand itself (the dashboard's first). In the
// Creator it is made of the body that stands there, on whichever of its days (studio.ts): here it is as it stands on the last.

import { download, seamsOf } from '../export/stl';
import type { Order } from './pressing';
import type { Printed } from './studio';

/** no part of it is thinner than this, in millimetres: most printers hold that */
export const LEAST = 0.8;
/** (one after the other: each takes a few seconds, and a good deal of room) */
let line: Promise<unknown> = Promise.resolve();
export function press(o: Omit<Order, 'least'>): Promise<Printed> {
  const mine = line.then(() => new Promise<Printed>((done, bad) => {
    const w = new Worker(new URL('./pressing.ts', import.meta.url), { type: 'module' }); w.onmessage = ({ data }: MessageEvent<Printed | { failed: string }>) => { w.terminate(); if ('failed' in data) bad(new Error(data.failed)); else done(data); };
    w.onerror = () => { w.terminate(); bad(new Error('It could not be made.')); }; w.postMessage({ ...o, least: LEAST } satisfies Order);
  })); line = mine.catch(() => {}); return mine;
}
/** what is said of it, in a line; and the file handed over, by a name that any computer takes */
export const saidOf = ({ report: r, pores }: Printed): string => `${r.sound ? 'Closed, in one piece' : `${r.open} open edges, ${r.pieces} pieces`}. ${r.size.map((v) => v.toFixed(0)).join(' × ')} mm, ${r.volume.toFixed(1)} cm³, ${pores.open.toLocaleString('en-GB')} of ${pores.were.toLocaleString('en-GB')} pores open.${seamsOf(r)}`;
export const handOver = (file: ArrayBuffer, called: string, day: string, mm: number) => download(file, `${called.normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase()}-${day}-${mm}mm.stl`, 'model/stl');
