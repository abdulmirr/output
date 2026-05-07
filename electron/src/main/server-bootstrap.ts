import { app } from 'electron';
import { spawn, type ChildProcess } from 'node:child_process';
import { createServer } from 'node:net';
import { request } from 'node:http';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import log from './log.js';

/**
 * Boots the bundled Next.js standalone server as a child process and resolves
 * once it's listening. In development we don't spawn anything — the user runs
 * `npm run dev` at the repo root and the main window loads `http://localhost:3000`.
 *
 * In a packaged build, electron-builder ships `electron/resources/next-server/`
 * (produced by `npm run build:desktop` at the repo root → see
 * scripts/bundle-next-for-desktop.mjs) into `process.resourcesPath/resources/next-server/`.
 * We `node server.js` it with a fresh port.
 */

// Port we *prefer* — letting OAuth redirect URIs in Supabase point to a stable
// `http://127.0.0.1:3838` instead of a random one. If 3838 is taken we fall
// back to an OS-assigned port (OAuth in the main window may break in that
// case; password sign-in still works).
const PREFERRED_PORT = 3838;

// Hard cap on how long we wait for the child to start serving requests before
// giving up. The standalone server typically replies within ~1.5s on M-series.
const READY_TIMEOUT_MS = 15_000;
const READY_POLL_INTERVAL_MS = 100;

let child: ChildProcess | null = null;
let activePort: number | null = null;
let activeUrl: string | null = null;

export function getActivePort(): number | null {
  return activePort;
}

export function getActiveUrl(): string | null {
  return activeUrl;
}

/**
 * In dev, returns `http://localhost:3000` immediately (assumes the user has
 * `npm run dev` running at the repo root). In prod, spawns the bundled
 * standalone server and waits for it to be ready.
 */
export async function startNextServer(): Promise<{ url: string }> {
  if (!app.isPackaged) {
    const url = process.env['OUTPUT_DEV_URL'] || 'http://localhost:3000';
    activeUrl = url;
    return { url };
  }

  const port = (await tryReservePort(PREFERRED_PORT)) ?? (await findFreePort());
  activePort = port;
  const url = `http://127.0.0.1:${port}`;
  activeUrl = url;

  // electron-builder packages `extraResources` from `resources/` into the app
  // bundle's `Contents/Resources/resources/`. Inside that we find next-server/.
  const serverEntry = join(process.resourcesPath, 'resources', 'next-server', 'server.js');
  const cwd = join(process.resourcesPath, 'resources', 'next-server');

  // We need a Node-capable binary to run the standalone server. Don't use
  // `process.execPath` — that's the main `Output` executable, and macOS shows
  // a *second* dock icon (labelled "exec" or similar) for any process spawned
  // from that .app bundle, even with ELECTRON_RUN_AS_NODE=1.
  //
  // Use the Electron Helper instead: `Output.app/Contents/Frameworks/Output
  // Helper.app/Contents/MacOS/Output Helper`. The Helper bundle has
  // `LSUIElement: true` baked into its Info.plist by electron-builder, so it
  // never registers a dock icon — exactly what we want for a headless Node
  // child. With ELECTRON_RUN_AS_NODE=1 it runs as plain Node 20.
  const nodeBin = resolveNodeBinary();

  child = spawn(nodeBin, [serverEntry], {
    cwd,
    env: {
      ...process.env,
      // Set ELECTRON_RUN_AS_NODE=1 so the Electron Helper binary runs as plain
      // Node (no Chromium, no AppKit, no dock icon). The Next.js standalone
      // server is a Node app — it doesn't need any Electron APIs.
      ELECTRON_RUN_AS_NODE: '1',
      PORT: String(port),
      HOSTNAME: '127.0.0.1',
      // Tell the Next.js server it's running inside the desktop app. The web
      // app reads this in src/app/page.tsx (to render a simple welcome screen
      // instead of the marketing landing) and in src/lib/cache (persistent
      // disk cache).
      OUTPUT_DESKTOP: '1',
      OUTPUT_DESKTOP_CACHE_DIR: join(app.getPath('userData'), 'cache'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout?.on('data', (buf) => {
    log.info(`[next] ${String(buf).trimEnd()}`);
  });
  child.stderr?.on('data', (buf) => {
    log.warn(`[next] ${String(buf).trimEnd()}`);
  });
  child.on('exit', (code, signal) => {
    log.error(`[next] server exited (code=${code}, signal=${signal})`);
    child = null;
  });

  await waitForReady(port);
  return { url };
}

export async function stopNextServer(): Promise<void> {
  if (!child || child.exitCode !== null) return;
  await new Promise<void>((resolve) => {
    const c = child!;
    const done = () => resolve();
    c.once('exit', done);
    try {
      c.kill('SIGTERM');
    } catch {
      done();
      return;
    }
    // Hard kill after 2s if it doesn't shut down gracefully
    setTimeout(() => {
      try {
        c.kill('SIGKILL');
      } catch {
        // ignore
      }
      done();
    }, 2000);
  });
  child = null;
  activePort = null;
  activeUrl = null;
}

// ─── helpers ───

/**
 * Path to a binary we can run with `ELECTRON_RUN_AS_NODE=1` to act as Node.
 *
 * Packaged macOS: prefer `Output Helper.app/Contents/MacOS/Output Helper` —
 *   the Electron Helper has `LSUIElement: true` in its Info.plist, so it
 *   doesn't claim a dock icon when spawned. process.execPath (the main
 *   `Output` binary) does claim one, which produces the second "exec" dock
 *   entry users were seeing.
 *
 * Falls back to process.execPath if the Helper isn't found (covers
 * non-electron-builder packaging or unfamiliar bundle layouts) and in
 * non-packaged dev (where this function isn't called anyway, but be safe).
 */
function resolveNodeBinary(): string {
  if (!app.isPackaged || process.platform !== 'darwin') {
    return process.execPath;
  }
  // process.resourcesPath = `…/Output.app/Contents/Resources`
  // Helper lives at      = `…/Output.app/Contents/Frameworks/Output Helper.app/Contents/MacOS/Output Helper`
  const contentsDir = dirname(process.resourcesPath);
  const helper = join(
    contentsDir,
    'Frameworks',
    'Output Helper.app',
    'Contents',
    'MacOS',
    'Output Helper'
  );
  if (existsSync(helper)) return helper;
  console.warn(
    '[next] Output Helper not found at',
    helper,
    '— falling back to process.execPath (you may see a second dock icon).'
  );
  return process.execPath;
}

/** Try to bind to `port`. Returns `port` if available, null if EADDRINUSE. */
function tryReservePort(port: number): Promise<number | null> {
  return new Promise((resolve) => {
    const server = createServer();
    server.unref();
    server.once('error', () => resolve(null));
    server.listen(port, '127.0.0.1', () => {
      server.close(() => resolve(port));
    });
  });
}

/** Ask the OS for any free port. */
function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      server.close(() => (port ? resolve(port) : reject(new Error('No free port'))));
    });
  });
}

/** Poll `GET /` until the server responds (any HTTP status counts) or we time out. */
async function waitForReady(port: number): Promise<void> {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await ping(port)) return;
    await sleep(READY_POLL_INTERVAL_MS);
  }
  throw new Error(`Next server didn't start within ${READY_TIMEOUT_MS}ms on port ${port}`);
}

function ping(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const req = request(
      { host: '127.0.0.1', port, path: '/', method: 'HEAD', timeout: 1000 },
      (res) => {
        // Any status — even 404 — means the server is alive.
        res.resume();
        resolve(true);
      }
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.end();
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
