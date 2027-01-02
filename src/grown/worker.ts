// The growing is done beside the page, so that the page is never held up by it.

import type { Out } from './out';
import { bodyOf, type Body, type Layers, type Matter, type Moment, type Round, type Still } from './body';
import type { Closer, View } from './closer';
import { brought, keep } from './keep';
import { grow, type Beside, type Bud, type Day, type Grown, type Habit } from './sim';
import { knitOf, rawKnit, type Knit, type Knits } from './knit';
import { isRaw, rawBodyOf, rawGrown } from './rawbody';
import type { Printed } from './studio';
import { inspect, toSTL } from '../export/stl';

/** what may be asked: that a body that is kept be read (from this address, if it is the one that is meant), or that one be grown from its days, and shown as it stands on one of them; how it stood at a time (into the room sent along); its skeleton for a time, as it is drawn standing still; what of that is in a picture, as finely as it has to be there; and the same as a file for a printer, so many millimetres long and nowhere thinner than `least` */
export type Ask = { /** what is knit between two others */ knit: Knits; day: number } | { /** the places all over its bone that something can grow on to */ holds: true } | { read: string; from: string; day: number } | { grow: Day[]; habit: Habit; day: number; /** what stood near it while it grew */ beside?: Beside; /** whether its skin is to be seen while it does */ buds?: boolean } | { /** the body itself, to be kept: and of which readings and habit it is said to be */ keep: string } | { at: number; to: Moment } | { layers: number[] } | { still: number } | { near: View } | { print: number; mm: number; least: number; name: string };
export type Told = { knit: Pick<Knit, 'lies' | 'lines' | 'soon'> } | { holds: Float32Array } | { heard: number; pores: number; bud?: Bud } | { kept: Uint8Array<ArrayBuffer> } | { stale: true } | { body: Pick<Body, 'came' | 'last' | 'ball' | 'outline' | 'hull' | 'tracks' | 'mass' | 'trunk' | 'across' | 'signs'>; still: Still; soft: ReturnType<Body['soft']>; day: number; took: number } | { grows: { index: Uint32Array; round: Round }; films: Uint32Array; room: Moment[] } | { out: Out } | { moment: Moment } | { layers: Layers } | { still: Still; day: number } | { near: Closer | null } | Printed;

const whole = (m: Matter) => [m.pos, m.nor, m.kind, m.index].map((a) => a.buffer), way = (r: Round) => [r.edges, r.faces, r.around, r.quads, r.runs.from, r.runs.mid, r.runs.reach].map((a) => a.buffer), all = (s: Still) => [...whole(s), s.plain.buffer, s.raw.buffer, ...way(s.round)];
const arrays = (m: Moment) => [m.bone.pos, m.bone.nor, m.bone.kind, m.bone.raw, m.mass.pos, m.mass.nor, m.mass.kind, m.film.pos, m.film.nor, m.film.kind, m.film.index].map((a) => a.buffer), tell = (t: Told, over: Transferable[] = []) => (self as unknown as Worker).postMessage(t, over);
let body: Body, own: Grown, least = 0;
const packed = async (b: Uint8Array) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
self.onmessage = async ({ data }: MessageEvent<Ask>) => {
  if ('grow' in data || 'read' in data || 'knit' in data) {
    const t = performance.now(); let g: Grown, net: ReturnType<typeof rawKnit> | undefined; if ('knit' in data) { const { days, lot } = data.knit, k = knitOf(data.knit); net = rawKnit(k); g = rawGrown(days, { pore: 0.053, build: { kind: 'waist', size: 0.5, slender: 0.5, rows: 0.5, lot } } as Habit); tell({ knit: { lies: k.lies, lines: k.lines, soon: k.soon } }); } else if ('grow' in data) { const { buds } = data; g = grow(data.grow, data.habit, 24, (heard, pores, look) => { if (!buds) { if (Math.abs(heard - Math.round(heard)) < 1e-6) tell({ heard, pores }); return; } const bud = look(); tell({ heard, pores, bud }, [bud.pos.buffer, bud.nor.buffer, bud.index.buffer]); }, data.beside); } else { const kept = await brought(data.read).catch(() => null); if (!kept || kept.from !== data.from) { tell({ stale: true }); return; } g = kept; }
    // (first the day that is asked for, so that there is something to see; and then what it takes to go through the others)
    own = g; body = net ? rawBodyOf(g, net) : bodyOf(g); /* (one that was grown and not made has nothing to show on its first morning) */ least = isRaw(g.build) ? 0 : 0.5; const { came, last, ball, outline, hull, tracks, mass, trunk, across, signs } = body, day = Math.min(Math.max(least, data.day), last), still = body.still(day), soft = body.soft(day);
    tell({ body: { came, last, ball, outline, hull, tracks, mass, trunk, across, signs }, still, soft, day, took: performance.now() - t }, [...all(still), soft.mass.pos.buffer, soft.mass.nor.buffer, soft.mass.kind.buffer, ...whole(soft.film)]);
    const room = [body.room(), body.room(), body.room()]; const grows = body.grows(), films = body.films().slice(); tell({ grows, films, room }, [...room.flatMap(arrays), films.buffer, ...way(grows.round)]);
    const out = body.out(); tell({ out }, [out.sacs, out.threads].flatMap((o) => [o.own, o.stands, o.at, o.index]).concat(out.path, out.vents, out.webs ? [out.webs.lay, out.webs.laws, out.webs.owns, out.webs.holes, out.webs.at, out.webs.patches, out.webs.mids, out.webs.days, out.webs.from, out.webs.laid] : []).map((a) => a.buffer as ArrayBuffer));
  } else if ('at' in data) { body.at(Math.max(least, data.at), data.to); tell({ moment: data.to }, arrays(data.to)); }
  else if ('holds' in data) { const holds = body.holds?.() ?? new Float32Array(); tell({ holds }, [holds.buffer as ArrayBuffer]); }
  else if ('layers' in data) { const layers = body.layers(data.layers.filter((d) => d < body.last)); tell({ layers }, [layers.index, ...layers.pos, ...layers.nor].map((a) => a.buffer)); }
  else if ('keep' in data) { const kept = await packed(keep(own, data.keep)); tell({ kept }, [kept.buffer]); }
  else if ('near' in data) { const near = body.closer(data.near); tell({ near }, near ? [near.part.pos, near.part.nor, near.part.kind, near.part.index, near.rest].map((a) => a.buffer) : []); }
  else if ('print' in data) {
    const { pos, index, open, were, set } = body.print(data.print, data.mm, data.least), surface = { getAttribute: () => ({ array: pos }), getIndex: () => ({ array: index }) } as unknown as Parameters<typeof toSTL>[0], file = toSTL(surface, data.mm, data.name);
    tell({ file, report: inspect(surface, data.mm), pores: { open, were }, set }, [file]);
  } else { const still = body.still(data.still); tell({ still, day: data.still }, all(still)); }
};
