// The bodies the makers have saved: all of them as cards, and a new one kept.

import { address, json, sent } from '../../../../server/answer';
import { cards, keep } from '../../../../server/animals';

export const prerender = false;

export const GET = address(async (_c, store) => json({ animals: await cards(store), store: store.kind }));

export const POST = address(async (c, store, maker) => json({ animal: await keep(store, maker, await sent(c.request)) }, 201));
