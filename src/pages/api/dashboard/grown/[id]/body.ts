// The body itself, as the page that grew it wrote it down (src/grown/keep.ts): so that it is there at once when it is opened again.

import { address, json } from '../../../../../server/answer';
import { Refused } from '../../../../../server/animals';
import { body, keepBody, read } from '../../../../../server/grown';

export const prerender = false;

export const GET = address(async (c, store) => { const bytes = await body(store, c.params.id ?? ''); return bytes ? new Response(bytes as BodyInit, { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, no-store' } }) : json({ error: 'It has not been written down.' }, 404); });
export const PUT = address(async (c, store) => {
  const d = await read(store, c.params.id ?? ''); if (!d) throw new Refused('There is no such body.', 404); if (Number(c.request.headers.get('content-length') ?? 0) > 2_500_000) throw new Refused('Too much was sent.', 413);
  await keepBody(store, d.id, new Uint8Array(await c.request.arrayBuffer())); return json({ kept: d.id });
});
