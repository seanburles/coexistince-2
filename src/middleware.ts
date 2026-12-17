// The door of the dashboard. Every page under /dashboard and every address under
// /api/dashboard is asked for at the time it is wanted, and passes through here first:
// whoever has not signed in is sent to sign in, and nothing of theirs is done.
// The public pages are files, built once; this does nothing to them.

import { defineMiddleware } from 'astro:middleware';
import { COOKIE, who } from './server/auth';

const json = (body: unknown, status: number) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

export const onRequest = defineMiddleware(async (context, next) => {
  const path = context.url.pathname, api = path.startsWith('/api/dashboard/');
  if (!api && path !== '/dashboard' && !path.startsWith('/dashboard/')) return next();

  const maker = who(context.cookies.get(COOKIE)?.value);
  if (!maker) return api ? json({ error: 'Sign in first.' }, 401) : context.redirect(`/login?to=${encodeURIComponent(path + context.url.search)}`, 302);
  context.locals.maker = maker;

  // a change may only be asked for by a page of this site
  const method = context.request.method;
  if (method !== 'GET' && method !== 'HEAD') {
    const origin = context.request.headers.get('origin');
    const host = context.request.headers.get('x-forwarded-host') ?? context.request.headers.get('host') ?? context.url.host;
    let from: string | null = null;
    try { from = origin ? new URL(origin).host : null; } catch { from = null; }
    if (!from || from !== host) return json({ error: 'Not from here.' }, 403);
  }

  const answer = await next();
  // (nothing behind the door is kept by anything between the server and the maker)
  answer.headers.set('Cache-Control', 'private, no-store');
  answer.headers.set('X-Robots-Tag', 'noindex');
  return answer;
});
