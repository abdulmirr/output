#!/usr/bin/env node
/**
 * Bundle the Next.js standalone output for the Electron desktop app.
 *
 * Run AFTER `next build` (with `output: 'standalone'` in next.config.ts).
 * Copies `.next/standalone/` + `.next/static/` + `public/` into
 * `electron/resources/next-server/` so electron-builder can package them as
 * extraResources. At runtime, `electron/src/main/server-bootstrap.ts` spawns
 * `process.resourcesPath/resources/next-server/server.js` as a child process.
 *
 * Why a script instead of a one-liner in package.json:
 *  - Cross-platform (no `cp -R`).
 *  - Idempotent: wipes the destination first so stale files from a previous
 *    build can't ride along.
 *  - Quiet: prints a few progress lines so you can tell what happened.
 */

import { cp, rm, mkdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..');

const STANDALONE = join(repoRoot, '.next', 'standalone');
const STATIC = join(repoRoot, '.next', 'static');
const PUBLIC = join(repoRoot, 'public');
const DEST = join(repoRoot, 'electron', 'resources', 'next-server');

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  if (!(await exists(STANDALONE))) {
    console.error(
      `[bundle-next-for-desktop] .next/standalone is missing. Did you run \`next build\` with \`output: 'standalone'\` in next.config.ts?`
    );
    process.exit(1);
  }

  console.log('[bundle-next-for-desktop] cleaning', DEST);
  await rm(DEST, { recursive: true, force: true });
  await mkdir(DEST, { recursive: true });

  console.log('[bundle-next-for-desktop] copying .next/standalone/ →', DEST);
  await cp(STANDALONE, DEST, { recursive: true });

  if (await exists(STATIC)) {
    const target = join(DEST, '.next', 'static');
    console.log('[bundle-next-for-desktop] copying .next/static/ →', target);
    await mkdir(dirname(target), { recursive: true });
    await cp(STATIC, target, { recursive: true });
  } else {
    console.warn('[bundle-next-for-desktop] .next/static/ missing — skipping');
  }

  if (await exists(PUBLIC)) {
    const target = join(DEST, 'public');
    console.log('[bundle-next-for-desktop] copying public/ →', target);
    await cp(PUBLIC, target, { recursive: true });
  }

  // Sanity check
  const serverEntry = join(DEST, 'server.js');
  if (!existsSync(serverEntry)) {
    console.error(
      `[bundle-next-for-desktop] server.js not found at ${serverEntry} after copy — bailing.`
    );
    process.exit(1);
  }

  console.log('[bundle-next-for-desktop] done. Next entry:', serverEntry);
}

main().catch((err) => {
  console.error('[bundle-next-for-desktop] failed:', err);
  process.exit(1);
});
