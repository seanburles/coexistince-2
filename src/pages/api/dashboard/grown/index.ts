// A grown body is kept for the first time: a new one, or (`specimen`) a change of one that is on the site.

import { getCollection } from 'astro:content';
import { address, json, sent } from '../../../../server/answer';
import { Refused } from '../../../../server/animals';
import { cards, keep } from '../../../../server/grown';

export const prerender = false;

export const POST = address(async (c, store, maker) => {
  const all = await sent(c.request, 2_600_000), slug = all.specimen; if (slug === undefined) return json({ grown: await keep(store, maker, all, null) }, 201);
  const e = (await getCollection('grown')).find((x) => x.id === slug); if (!e) throw new Refused('There is no such specimen on the site.', 404);
  if ((await cards(store)).some((o) => o.specimen === e.id)) throw new Refused('Somebody is working on this one already: open it from the dashboard.', 409);
  return json({ grown: await keep(store, maker, all, null, { specimen: e.id, order: e.data.order }) }, 201);
});
