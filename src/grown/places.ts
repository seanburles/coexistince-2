// The places that a grown body can come from. What is known of the year at each is in places.json, which scripts/places.mjs writes.

import kept from './places.json' with { type: 'json' };
import { driveOf, type Row, type Year } from './nature.ts';

export interface Place { id: string; name: string; region: string; kind: string; lat: number; lon: number; /** the number of a river gauge there: what runs in it, and how warm that is, is measured and not modelled */ gauge?: string; year: Year }

export const PLACES = kept.places as unknown as Place[];
/** the twelve months that their years are taken from */
export const YEAR = { from: kept.from, to: kept.to };
export const placeOf = (id: string | null | undefined): Place | undefined => PLACES.find((p) => p.id === id);

/** The six places whose water is measured, by the names that Mot gave them. They stand in a ring in the Exhibition, and each of them meets the two beside it */
export const SIX = ['grand-prismatic', 'manaus', 'blood-falls', 'axial', 'dallol', 'great-salt-lake'];
const CALLED: Record<string, string> = { manaus: 'Central Amazon' };
export const nameOf = (id: string): string => CALLED[id] ?? placeOf(id)?.name ?? id;

/** settles what its readings leave open: a number for each place, made from its name, so that nothing is picked. Another body of the same place and month has another number */
export const seedOf = (id: string, other = 0): number => [...(other ? `${id} ${other}` : id)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261) % 1000000;

/** What a reading is called at a place: that which moves the life of a body, and that which warms it. (Many of the rivers are no more than a stream) */
export const drives = (p: Place): { name: string; more: string; less: string; unit: string; of: (r: Row) => number | null | undefined } => {
  const d = driveOf(p.year); return d === 'waves' ? { name: 'Waves', more: 'high waves', less: 'a calm sea', unit: 'm', of: (r) => r.waves } : d === 'river' ? { name: p.year.ends.river![1] < 2.5 ? 'Stream' : 'River', more: 'high water', less: 'low water', unit: 'm³/s', of: (r) => r.river } : { name: 'Sunlight', more: 'strong light', less: 'dull light', unit: 'MJ/m²', of: (r) => r.sun };
};
export const warms = (p: Place): { name: string; more: string; less: string } => (p.gauge ? { name: 'Water', more: 'warm water', less: 'cooling water' } : p.year.sea >= 0.9 ? { name: 'Sea', more: 'a warm sea', less: 'a cooling sea' } : { name: 'Ground', more: 'warm ground', less: 'cooling ground' });
