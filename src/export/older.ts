// The skeleton of one of the older bodies as a file for a printer, for a page on which that body does not stand itself: the dashboard's
// first. (The grown ones have theirs from src/grown/press.ts.) It is the same that the Creator before hands over: the bone, and one piece
// with it its sheets, where it has any.

import type { Laid } from '../body/membranes';
import type { Recipe } from '../body/shell';
import type { Inner, Look } from '../stage/stage';
import type { Made, Order } from './older.worker';
import { download, seamsOf } from './stl';

export interface Older { recipe: Recipe; inner: Inner; look: Look }

/** (one after the other: each takes a few seconds, and a good deal of room) */
let line: Promise<unknown> = Promise.resolve();
export function pressOlder({ recipe, inner, look }: Older, mm: number, called: string): Promise<Made> {
  const mine = line.then(async () => {
    // (how its sheets lie is known only of a body that is grown whole, with all that is soft in it. Few have any: the others are spared that)
    let laid: Laid[] | undefined;
    if (look.elements?.some((e) => e.kind === 'membranes')) { const { growBody } = await import('../stage/stage'), body = await growBody(recipe, inner, look); laid = body.laid(); body.dispose(); }
    return new Promise<Made>((done, bad) => {
      const w = new Worker(new URL('./older.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = ({ data }: MessageEvent<Made | { failed: string }>) => { w.terminate(); if ('failed' in data) bad(new Error(data.failed)); else done(data); };
      w.onerror = () => { w.terminate(); bad(new Error('It could not be made.')); }; w.postMessage({ recipe, laid, mm, name: `COEXISTENCE ${called}, units: mm` } satisfies Order);
    });
  });
  line = mine.catch(() => {}); return mine;
}
/** what is said of it, in a line; and the file handed over, by a name that any computer takes */
export const saidOfOlder = ({ report: r, sheets, sheet, rib }: Made): string => `${r.sound ? 'Closed, in one piece' : `${r.open} open edges, ${r.pieces} pieces`}${sheets ? `, with its ${sheets === 1 ? 'sheet' : `${sheets} sheets`}` : ''}. ${r.size.map((v) => v.toFixed(0)).join(' × ')} mm, ${r.volume.toFixed(1)} cm³, ribs about ${rib.toFixed(1)} mm thick${sheets ? ` and sheets ${sheet.toFixed(1)} mm` : ''}${rib < 1 || (sheets && sheet < 0.6) ? ', which is thin: print it larger' : ''}.${seamsOf(r)}`;
export const handOverOlder = ({ file, sheets }: Made, called: string, mm: number) => download(file, `${called.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'skeleton'}${sheets ? '-with-sheets' : ''}-${mm}mm.stl`, 'model/stl');
