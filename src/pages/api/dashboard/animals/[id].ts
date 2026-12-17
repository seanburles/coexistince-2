// One saved body: read whole, kept again over itself, or taken out of the dashboard.

import { address, json, sent } from '../../../../server/answer';
import { drop, keep, read, Refused } from '../../../../server/animals';

export const prerender = false;

export const GET = address(async (c, store) => {
  const a = await read(store, c.params.id ?? '');
  if (!a) throw new Refused('There is no such body.', 404);
  return json({ animal: a });
});

export const PUT = address(async (c, store, maker) => {
  const a = await read(store, c.params.id ?? '');
  if (!a) throw new Refused('There is no such body.', 404);
  return json({ animal: await keep(store, maker, await sent(c.request), a) });
});

export const DELETE = address(async (c, store) => {
  const a = await read(store, c.params.id ?? '');
  if (!a) throw new Refused('There is no such body.', 404);
  await drop(store, a.id);
  // (the specimen it was published as, if it was, is a file of the site: it stays, and can be opened here again)
  return json({ gone: a.id, specimen: a.specimen ?? null });
});
