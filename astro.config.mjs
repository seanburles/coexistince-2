// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// The pages are built once and served as files. Only the readings are asked for at the time.
export default defineConfig({
  adapter: vercel(),
});
