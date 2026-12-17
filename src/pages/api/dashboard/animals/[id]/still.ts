// A saved body's picture, for whoever is signed in.

import { address, json } from '../../../../../server/answer';
import { still } from '../../../../../server/animals';

export const prerender = false;

export const GET = address(async (c, store) => {
  const bytes = await still(store, c.params.id ?? '');
  if (!bytes) return json({ error: 'It has no picture.' }, 404);
  return new Response(bytes as BodyInit, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store' } });
});
