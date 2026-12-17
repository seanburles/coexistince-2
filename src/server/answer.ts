// What every address of the dashboard answers with, and what it does when something is refused.

import type { APIContext } from 'astro';
import { Refused } from './animals';
import { store, type Store } from './store';

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

/** what was sent, as JSON, or a refusal: nothing vast, and nothing that is not JSON */
export async function sent(request: Request, most = 1500 * 1024): Promise<Record<string, unknown>> {
  const length = Number(request.headers.get('content-length') ?? 0);
  if (length > most) throw new Refused('Too much was sent.', 413);
  const text = await request.text();
  if (text.length > most) throw new Refused('Too much was sent.', 413);
  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
    return body as Record<string, unknown>;
  } catch {
    throw new Refused('Not understood.');
  }
}

/** An address of the dashboard: it is given the store and whoever is signed in, and whatever it refuses is said plainly. */
export const address = (does: (c: APIContext, s: Store, maker: string) => Promise<Response>) => async (c: APIContext) => {
  const maker = c.locals.maker;
  // (the door is the middleware's; this is a second bolt on it)
  if (!maker) return json({ error: 'Sign in first.' }, 401);
  const s = store();
  if (!s) return json({ error: 'There is nowhere to keep bodies yet: a Blob store has not been joined to this site.' }, 503);
  try {
    return await does(c, await s, maker.name);
  } catch (e) {
    if (e instanceof Refused) return json({ error: e.message }, e.status);
    console.error(e);
    const status = (e as { status?: number }).status;
    return json({ error: status === 503 ? (e as Error).message : 'Something went wrong on the server. Nothing was changed.' }, status === 503 ? 503 : 500);
  }
};
