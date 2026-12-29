// A kept body's picture, for whoever is signed in.

import { address, json } from '../../../../../server/answer';
import { still } from '../../../../../server/grown';

export const prerender = false;

export const GET = address(async (c, store) => { const bytes = await still(store, c.params.id ?? ''); return bytes ? new Response(bytes as BodyInit, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store' } }) : json({ error: 'It has no picture.' }, 404); });
