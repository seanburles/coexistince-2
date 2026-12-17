// A second body like the first, to be changed without losing the first.

import { address, json } from '../../../../../server/answer';
import { copy, read, Refused } from '../../../../../server/animals';

export const prerender = false;

export const POST = address(async (c, store, maker) => {
  const a = await read(store, c.params.id ?? '');
  if (!a) throw new Refused('There is no such body.', 404);
  return json({ animal: await copy(store, maker, a) }, 201);
});
