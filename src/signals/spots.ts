// Everywhere a reading can be taken at. A body can only be made from one of the twenty-three places
// (each has a year and a ground on file, which is what a body is made from). But what a body
// answers to while it is shown may be read anywhere: so beside the places there are stations,
// each chosen for one thing it is known for (a great tide, a great river, a wind that does not
// stop), and every reading that can be had there is offered.

import world from '../data/places.json';
import atlas from '../data/stations.json';

export type Known = 'tide' | 'waves' | 'wind' | 'rain' | 'river' | 'air';
export interface Spot {
  id: string; name: string; region: string; lat: number; lon: number;
  /** a body can be made from it */
  made?: boolean;
  /** what a station was chosen for */
  known?: Known;
  note?: string;
}

export const KINDS = atlas.kinds as Record<Known, string>;
/** the reading a station was chosen for, as a measure a body may answer to */
export const MEASURE_OF: Record<Known, string> = { tide: 'seaLevel', waves: 'waves', wind: 'wind', rain: 'rain', river: 'river', air: 'temperature' };

export const SPOTS: Spot[] = [
  ...world.places.map((p) => ({ id: p.id, name: p.name, region: p.region, lat: p.lat, lon: p.lon, made: true, note: p.kind })),
  ...(atlas.stations as Spot[]),
];
const byId = new Map(SPOTS.map((s) => [s.id, s]));
export const spotOf = (id: string | null | undefined): Spot | null => (id ? byId.get(id) ?? null : null);
/** a spot's name, or what it was called if it is no longer on the list */
export const spotName = (id: string) => byId.get(id)?.name ?? id;
/**
 * A reading and where it is read, as it is said in the middle of a sentence: 'the tide at Bay of Fundy'. The flow of
 * a station that is a river is that river: 'the Amazon at Óbidos', not 'the river at The Amazon at Óbidos'.
 */
export function heardAs(the: string, measure: string, place: string): string {
  const s = byId.get(place), name = (s?.name ?? place).replace(/^The /, 'the ');
  return s?.known === 'river' && measure === 'river' ? name : `${the} at ${name}`;
}

// The map the stations are chosen on is drawn in the Equal Earth projection (Šavrič, Patterson and Jenny, 2018):
// areas are true, so the poles are not blown up and the tropics not squeezed. data/land.json is drawn the same way.
const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2, HALF_X = 2.7066, HALF_Y = 1.3174;
/** Where a point of the Earth falls on that map: 0 to 1 across, 0 to 1 down. */
export function project(lon: number, lat: number): [number, number] {
  const l = (lon * Math.PI) / 180, t = Math.asin(M * Math.sin((lat * Math.PI) / 180)), t2 = t * t, t6 = t2 * t2 * t2;
  const x = (l * Math.cos(t)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), y = t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2));
  return [(x + HALF_X) / (2 * HALF_X), (HALF_Y - y) / (2 * HALF_Y)];
}
