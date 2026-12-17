// A specimen is taken off the site. Its two files leave the repository (and stay in its history);
// the body itself stays in the dashboard, in the making again, so nothing a maker made is lost by it.

import { getCollection } from 'astro:content';
import { address, json } from '../../../../server/answer';
import { cards, keep, read, Refused, SLUG, unmark } from '../../../../server/animals';
import { bodyOf } from '../../../../server/adopt';
import { withdraw } from '../../../../server/publish';

export const prerender = false;

export const POST = address(async (c, store, maker) => {
  const slug = c.params.slug ?? '';
  const e = SLUG.test(slug) ? (await getCollection('specimens')).find((x) => x.id === slug) : null;
  if (!e) throw new Refused('There is no such specimen on the site.', 404);
  // the body it is in the dashboard: the one it was published from, or, for one never opened here, one made of its file now
  const mine = (await cards(store)).find((o) => o.specimen === slug);
  const body = (mine && (await read(store, mine.id))) || (await keep(store, maker, { animal: bodyOf(e) }, null, { id: `s-${slug}`, specimen: slug, order: e.data.order, by: e.data.maker ?? maker }));
  // (its picture goes with its files: the body keeps a copy, so that it is still seen in the dashboard)
  let picture: Uint8Array | null = null;
  try { const r = await fetch(new URL(`/stills/${slug}.jpg`, c.url)); if (r.ok) picture = new Uint8Array(await r.arrayBuffer()); } catch { /* it goes without one, and is given one when it is next saved */ }
  const sent = await withdraw(slug, `Specimen taken off the site: ${e.data.name}\n\nTaken off from the Creator dashboard by ${maker}.`);
  return json({ animal: await unmark(store, body, picture), slug, ...sent });
});
