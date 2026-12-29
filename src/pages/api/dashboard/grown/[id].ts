// One kept grown body: kept again over itself, or taken out of the dashboard.

import { address, json, sent } from '../../../../server/answer';
import { Refused } from '../../../../server/animals';
import { drop, keep, read } from '../../../../server/grown';

export const prerender = false;

export const PUT = address(async (c, store, maker) => { const d = await read(store, c.params.id ?? ''); if (!d) throw new Refused('There is no such body.', 404); return json({ grown: await keep(store, maker, await sent(c.request, 2_600_000), d) }); });
export const DELETE = address(async (c, store) => { const d = await read(store, c.params.id ?? ''); if (!d) throw new Refused('There is no such body.', 404); await drop(store, d.id); return json({ gone: d.id, specimen: d.specimen ?? null }); });
