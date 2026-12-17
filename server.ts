#!/usr/bin/env node
/**
 * Local development / self-hosted entry point.
 *
 * On Vercel the same Express app is assembled by server/app.ts and served
 * through api/index.ts (see vercel.json). Nothing here runs on Vercel.
 */
import 'dotenv/config';
import { buildApp } from './server/app';

async function main() {
  const isProd = process.env.NODE_ENV === 'production';
  const app = await buildApp({ dev: !isProd, static: isProd });

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`EliteFX server running on http://0.0.0.0:${port}`);
  });
}

main().catch((err) => {
  console.error('Failed to start EliteFX server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
