// The readings, on the page: asked for once, kept fresh, and turned into words.

import type { Sample, Signals } from './types';

export async function loadSignals(): Promise<Signals | null> {
  try {
    const r = await fetch('/api/signals.json');
    return r.ok ? ((await r.json()) as Signals) : null;
  } catch {
    return null;
  }
}

const told: ((s: Signals) => void)[] = [];
let last: Signals | null = null, asking = false;

/** Hear the readings now and every five minutes after. However many ask, the server is asked once. */
export function followSignals(on: (s: Signals) => void) {
  told.push(on);
  if (last) on(last);
  if (asking) return;
  asking = true;
  const go = async () => {
    const s = await loadSignals();
    if (!s) return;
    last = s;
    for (const f of told) f(s);
  };
  go();
  setInterval(go, 300000);
}

const when = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' });
export const clock = (t: number | string) => when.format(new Date(t));

/** A reading has gone stale when three of its expected readings have been missed. */
export const stale = (s: Sample) => s.every > 0 && s.status !== 'archived' && Date.now() - Date.parse(s.valid) > s.every * 3 * 60000 + 900000;

/** What kind of truth a reading is, as one word for the page to style by. */
export const state = (s: Sample) => (s.status === 'archived' ? 'archived' : stale(s) ? 'stale' : s.status);

/** "Observed · Dec 15, 11:06 PST", in the visitor's own time. */
export function stamp(s: Sample): string {
  const kind = s.status === 'archived' ? 'Archive' : stale(s) ? `Last ${s.status}` : s.status[0].toUpperCase() + s.status.slice(1);
  return `${kind} · ${clock(s.valid)}`;
}

/**
 * How hard the rain presses on a body of chambers, 0 to 1. This is the work's own invention
 * and not a measurement: an hour's rain presses at once, a wet week keeps a little pressure in.
 */
export function chamberPressure(rain: number, week: number): number {
  return Math.min(1, 0.12 + 0.6 * (1 - Math.exp(-rain / 2.5)) + 0.28 * (1 - Math.exp(-week / 45)));
}
