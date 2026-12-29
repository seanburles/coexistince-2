// A grown specimen is taken off the site. Its files leave the repository (and stay in its history); the body stays in the dashboard, if it was made there.

import { getCollection } from 'astro:content';
import { address, json } from '../../../../../server/answer';
import { Refused } from '../../../../../server/animals';
import { cards, mark, read } from '../../../../../server/grown';
import { withdrawGrown } from '../../../../../server/publish';
import { FIVE } from '../../../../../grown/places';

export const prerender = false;

export const POST = address(async (c, store, maker) => {
  const e = (await getCollection('grown')).find((x) => x.id === c.params.slug); if (!e) throw new Refused('There is no such specimen on the site.', 404);
  // (the five are written by `npm run pairs`, which would only bring it back)
  if (FIVE.includes(e.id)) throw new Refused(`${e.data.name} is one of the five that the Exhibition begins with. To hide it, put "hidden": true in its file.`);
  const mine = (await cards(store)).find((o) => o.specimen === e.id), d = mine && (await read(store, mine.id)); if (!d) throw new Refused(`${e.data.name} is not in this dashboard, and would be lost. Open it in the Creator and keep it first.`);
  const sent = await withdrawGrown(e.id, `Specimen taken off the site: ${e.data.name}\n\nTaken off from the Creator dashboard by ${maker}.`); return json({ grown: await mark(store, d, null), slug: e.id, ...sent });
});
