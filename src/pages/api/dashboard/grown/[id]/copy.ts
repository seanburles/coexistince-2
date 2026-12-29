// A second body like the first, to be changed without losing the first.

import { address, json } from '../../../../../server/answer';
import { Refused } from '../../../../../server/animals';
import { copy, read } from '../../../../../server/grown';

export const prerender = false;

export const POST = address(async (c, store, maker) => { const d = await read(store, c.params.id ?? ''); if (!d) throw new Refused('There is no such body.', 404); return json({ grown: await copy(store, maker, d) }, 201); });
