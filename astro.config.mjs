// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// The public pages are built once and served as files. Only the readings are asked for at the time,
// and the dashboard, which is behind a door (see src/middleware.ts).
// Where the site lives. A page that is shared must give its picture a whole address, so the site has to know its own:
// SITE_URL where that is set, or the address Vercel gives the project, or the one it has had from the start.
const site = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://coexistince-2.vercel.app');

export default defineConfig({
  site,
  adapter: vercel(),
  // (the pages that the bar leads to are fetched as soon as the pointer is on their names: so the next one is there when it is asked for)
  prefetch: { defaultStrategy: 'hover' },
  // (the Creator was a public page once: its old address leads to where it is now)
  redirects: { '/creator': '/dashboard/creator' },
});
