// A body shown to a visitor, answering to what its maker bound it to in the dashboard: its body
// by one reading, its tendrils by another, each read at the place the maker chose (see
// signals/bind.ts for the rule: rest at the reading's own usual level, out above it, in below).
// An earthquake is not a level but a thing that happens, and each is a shock.

import type { Body, Inner, Levels, Stage } from './stage';
import type { Bind } from '../model/design';
import { measure, sampleFor, shock, standing, type Measure, type Standing } from '../signals/bind';
import { again } from '../signals/read';
import type { Sample, Signals } from '../signals/types';

// (a little under the five minutes a page waits between askings, so each asking is answered afresh)
const KEEP = 280000;
const heard = new Map<string, { at: number; s: Promise<Signals | null> }>();

/** What a place reads now. Asked for once however many bodies want it, and kept nearly five minutes. */
export function hearPlace(id: string): Promise<Signals | null> {
  const had = heard.get(id);
  if (had && Date.now() - had.at < KEEP) return had.s;
  const s = fetch(`/api/place/${id}.json`, { signal: AbortSignal.timeout(12000) })
    .then((r) => (r.ok ? (r.json() as Promise<Signals>) : null))
    .catch(() => null)
    // (what could not be had again is what was had before, and is asked for again in a minute)
    .then(async (got) => { if (got) return got; heard.get(id)!.at = Date.now() - KEEP + 60000; return had ? had.s : null; });
  heard.set(id, { at: Date.now(), s });
  return s;
}

export type Channel = 'mass' | 'reach';
export type Binds = Partial<Record<Channel, Bind | null>>;
/** how one of the two stands: what it is bound to, the reading as it came, and where that is about its usual level */
export interface Told { channel: Channel; bind: Bind; m: Measure; from: Signals | null; sample: Sample | undefined; st: Standing | null }

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** how full a reading makes a body, 0 to 1: half at its usual level */
export const fullness = (st: Standing) => clamp(0.5 + 0.5 * st.z);
/** how hard a body of chambers is pressed from inside, by the weather it lives in and by what its body answers to */
export const pressureBy = (l: Levels, st: Standing | null | undefined) => 0.12 + 0.6 * Math.max(l.wet ?? 0.5, 0.85 * (l.flow ?? 0), st ? fullness(st) : 0);

const amount = (v: number, s: Sample) => `${Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)}${s.unit ? ` ${s.unit}` : ''}`;

/**
 * Where a reading stands about its usual level, in words for a visitor: a figure, and what that does to the body.
 * `inner` is the kind of soft body it has. Only a body of chambers comes out through the pores of its wall when the
 * reading is high: a mantle, a core or any other kind swells where it lies, and is drawn in when the reading is low
 * (see `swell` in stage.ts). So the words are a body of chambers' only where the kind is that, or is not given.
 */
export function standSays(t: Told, inner?: Inner): { value: string; z: number; says: string } {
  const st = t.st;
  if (!st) return { value: '—', z: 0, says: t.m.event ? '' : `There is no ${t.m.name.toLowerCase()} to read there just now. It keeps its own time until there is.` };
  const pct = Math.round(st.z * 100), usual = t.m.id === 'moon' ? `${Math.round(st.mean * 100)}% lit` : amount(st.mean, st.sample);
  const part = t.channel === 'mass' ? 'body' : 'tendrils';
  const through = !inner || inner === 'chambers';
  const says = Math.abs(pct) < 4 ? `At its usual level, ${usual}. Its ${part} ${t.channel === 'mass' ? 'is' : 'are'} at rest.`
    : pct > 0 ? `Above its usual level of ${usual}: ${pct}% of the way to the most it has lately been. Its ${t.channel === 'mass' ? (through ? 'body stands out through its skeleton' : 'soft body is swollen') : 'tendrils are out'} by so much.`
    : `Below its usual level of ${usual}: ${-pct}% of the way to the least it has lately been. Its ${t.channel === 'mass' ? (through ? 'body is drawn back inside its skeleton' : 'soft body is drawn in') : 'tendrils are drawn back'} by so much.`;
  return { value: `${pct > 0 ? '+' : pct < 0 ? '−' : ''}${Math.abs(pct)}%`, z: st.z, says };
}

/**
 * Let a body answer to what it is bound to, for as long as it is shown. `world` gives the
 * readings that are asked of the whole world (earthquakes), as the page has them. `told` is
 * called whenever the readings have been asked for again, with how each of the two stands.
 * Returns how they stand now, and a way to have them read again (when the world's have come).
 */
export function liveByBinding(stage: Stage, body: Body, binds: Binds | null | undefined, world: () => Signals | null, told?: (all: Told[]) => void) {
  const now: Partial<Record<Channel, Told>> = {};
  const channels = (['mass', 'reach'] as Channel[]).filter((c) => binds?.[c] && measure(binds[c]!.measure));
  if (channels.length === 0) return { now, read: async () => {} };
  const shaken = channels.some((c) => measure(binds![c]!.measure)!.event);
  const read = async () => {
    for (const c of channels) {
      const bind = binds![c]!, m = measure(bind.measure)!;
      const from = m.world ? world() : await hearPlace(bind.place);
      const sample = sampleFor(m, m.world ? null : from, m.world ? from : null);
      now[c] = { channel: c, bind, m, from, sample, st: standing(sample, m) };
    }
    told?.(channels.map((c) => now[c]!));
  };
  again(read);
  let seen: string | undefined, first = true;
  stage.each(() => {
    if (now.mass?.st) body.swell = now.mass.st.z;
    if (now.reach?.st) body.reach = clamp(0.5 + 0.5 * now.reach.st.z);
    if (!shaken || body.sprouting) return;
    const q = world()?.samples.quake;
    if (!q?.event || q.event === seen) return;
    // the one it first hears of is felt only as far as it is still fresh: strongest at once, and gone within the hour
    const fresh = first ? Math.exp(-Math.max(0, Date.now() - Date.parse(q.valid)) / 1200000) : 1;
    if (fresh > 0.05) body.jolt(shock(q.value) * fresh);
    seen = q.event;
    first = false;
  });
  return { now, read };
}
