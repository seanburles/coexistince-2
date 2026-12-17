// A body that answers to a reading while it is shown: what it may answer to, and how far a
// reading stands from its own usual level.
//
// The usual level is the reading's own mean over what led up to it (two days, hour by hour,
// for most; thirty days for a river; a month for the moon). That is the body's rest. Above
// it, the body swells or reaches out; below it, it draws in. How far is measured against the
// most and the least the reading has been in the same span, so a body by a sea with a small
// tide moves as fully as one by a sea with a great one: each answers to its own water.
// This is the work's own rule, not a measurement, and the page says so.

import type { Sample, Signals } from './types';

export interface Measure {
  id: string;
  name: string;
  /** a span the reading must cover before the body is moved all the way by it: the least a full swing may be, in the reading's own unit. It keeps a flat calm from being read as a storm */
  least: number;
  /** it does not stand at a level but happens: each one is a shock */
  event?: boolean;
  /** asked of the whole world and not of a place */
  world?: boolean;
  /** its history is kept in another unit than its value: so many of the history's to one of the value's (the water in the soil is a fraction, and its history is in hundredths) */
  per?: number;
  /** as it is named in a sentence: 'the tide' */
  the: string;
  what: string;
}

export const MEASURES: Measure[] = [
  { id: 'seaLevel', the: 'the tide', name: 'Tide', least: 0.3, what: 'The level of the sea off the place, by a sea model' },
  { id: 'waves', the: 'the swell', name: 'Waves', least: 0.5, what: 'The height of the waves off the place' },
  { id: 'wind', the: 'the wind', name: 'Wind, sustained', least: 8, what: 'The wind at the place, as it holds' },
  { id: 'gust', the: 'the gusts', name: 'Wind, gusts', least: 12, what: 'The hardest gust of the hour' },
  { id: 'rain', the: 'the rain', name: 'Rain', least: 1, what: 'The rain of the last hour' },
  { id: 'river', the: 'the river', name: 'River flow', least: 0, what: 'How much water the river nearest the place is carrying, day by day' },
  { id: 'soil', the: 'the water in the ground', name: 'Water in the soil', least: 0.04, per: 100, what: 'How much water the ground holds' },
  { id: 'temperature', the: 'the warmth of the air', name: 'Temperature', least: 4, what: 'The warmth of the air' },
  { id: 'humidity', the: 'the damp of the air', name: 'Humidity', least: 15, what: 'The damp of the air' },
  { id: 'moon', the: 'the moon', name: 'Moon', least: 0.5, what: 'How much of the moon is lit' },
  { id: 'quake', the: 'the earth', name: 'Earthquakes', least: 0, event: true, world: true, what: 'Every earthquake of magnitude 2.5 or more, anywhere: each is a shock' },
];
export const measure = (id: string) => MEASURES.find((m) => m.id === id) ?? null;

export interface Standing {
  /** -1 to 1: where the reading stands about its usual level */
  z: number;
  value: number; mean: number; low: number; high: number;
  /** what led up to it, oldest first */
  trace: [number, number][];
  sample: Sample;
}

/** Where a value stands in a span that has this mean, least and most. */
export function about(v: number, mean: number, low: number, high: number, least: number): number {
  const span = Math.max(high - mean, mean - low, least / 2, Math.abs(mean) * 0.02, 1e-6);
  return Math.min(1, Math.max(-1, (v - mean) / span));
}

/** How a reading stands, read against its own history; null where the place has no such reading, or it has no history. */
export function standing(s: Sample | undefined, m: Measure): Standing | null {
  if (!s || m.event) return null;
  const raw = s.trace && s.trace.length >= 4 ? s.trace : null;
  if (!raw) return null;
  // (the history, in the unit the reading itself is in: or the reading would stand far outside all it has ever been)
  const per = m.per ?? 1, trace = per === 1 ? raw : raw.map(([t, v]) => [t, v / per] as [number, number]);
  // (the moon's history runs on past today: only what has already been is its usual level)
  const now = Date.parse(s.valid) || Date.now(), been = trace.filter((p) => p[0] <= now + 1800000);
  const use = been.length >= 4 ? been : trace;
  const values = use.map((p) => p[1]);
  const mean = values.reduce((a, b) => a + b, 0) / values.length, low = Math.min(...values), high = Math.max(...values);
  return { z: about(s.value, mean, low, high, m.least), value: s.value, mean, low, high, trace: use, sample: s };
}

/** The reading a body is bound to, out of what a place gave (and the world, for what is asked of the world). */
export const sampleFor = (m: Measure, place: Signals | null, world: Signals | null): Sample | undefined => (m.world ? world?.samples[m.id] : place?.samples[m.id]);

/** How hard a shock an earthquake of this magnitude is, 0 to 1: one of 2.5 is just felt, one of 7 is all there is. */
export const shock = (magnitude: number) => Math.min(1, Math.max(0.12, (magnitude - 2) / 5));
