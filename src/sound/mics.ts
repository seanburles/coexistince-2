// The microphones that are open.
//
// People leave microphones on, out of doors, and send what they hear out live for anyone to listen to: in a fen, a
// wood, a harbour, under the water of a canal, on a glacier. The Locus Sonus sound map keeps a list of those that are
// sending at this moment, and the room's air can be any one of them (see room.ts). Nothing of it is made here: it is
// what that microphone hears, now. Its keepers ask that the sound map be named wherever its microphones are used.
//
// The list is asked for by this site's server and not by the visitor's browser (see pages/api/mics.json), so opening
// the list tells nobody else that somebody is here. Only when a visitor chooses a microphone does their browser go to
// the server that carries it, and the page says so.

/** One open microphone: somebody's own, left on somewhere in the world and sent out live. */
export interface Mic {
  id: string;
  /** where it is, as its keeper named it */
  name: string;
  country: string;
  /** where its sound is to be had */
  url: string;
}

export const LOCUS = { name: 'the Locus Sonus sound map', link: 'https://locusonus.org/soundmap/' };

/**
 * The microphones that are open now, from the Locus Sonus sound map. Only those a page served securely may play are
 * kept. None, where the list could not be had.
 */
export async function readMics(): Promise<Mic[]> {
  try {
    const r = await fetch('https://locusonus.org/soundmap/list/active/json/', { signal: AbortSignal.timeout(7000) });
    if (!r.ok) return [];
    const list = await r.json();
    if (!Array.isArray(list)) return [];
    return list
      .filter((s) => s && typeof s.url === 'string' && s.url.startsWith('https://') && typeof s.name === 'string')
      .map((s) => ({ id: String(s.id), name: String(s.name).replace(/\s+—\s+/, ', ').slice(0, 80), country: typeof s.country === 'string' ? s.country.slice(0, 40) : '', url: s.url as string }))
      .slice(0, 80);
  } catch {
    return [];
  }
}
