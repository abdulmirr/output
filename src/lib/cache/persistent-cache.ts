// Stale-while-revalidate disk cache for server-side query results.
//
// Active ONLY when running inside the Output desktop app (Electron sets
// OUTPUT_DESKTOP=1 and OUTPUT_DESKTOP_CACHE_DIR for the spawned Next server).
// On Vercel and any other host, the wrapper is a pass-through with zero
// overhead — `cachedQuery` calls `fetcher()` and returns immediately.
//
// Why this exists: Next 16's `'use cache: private'` directive caches in browser
// memory only and is lost on page reload (per Next docs). On the desktop, every
// page load otherwise re-hits Supabase across the user's home internet, which
// dominates perceived latency. This helper persists query results to disk under
// userData so subsequent renders return instantly from the cached snapshot
// while a background fetch refreshes the entry.

import { cache } from 'react';
import { cookies } from 'next/headers';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

interface CacheEntry<T> {
  v: 1; // schema version
  t: number; // timestamp (ms since epoch) when entry was written
  d: T; // payload
}

// "Fresh" window: serve cached value with no revalidation. Matches the
// existing `cacheLife('minutes')` semantics on the queries.
const FRESH_MS = 60_000; // 1 minute

// "Stale" window: serve cached value while a background revalidation runs.
// Beyond this, treat as a miss and run the fetcher synchronously.
const STALE_MS = 7 * 24 * 60 * 60_000; // 7 days

// Per-request memoized hash of the Supabase auth cookie. Used as a cache
// namespace so different users on the same desktop install never see each
// other's data, and a logout/login transition naturally rotates the namespace.
export const getUserNamespace = cache(async (): Promise<string> => {
  try {
    const store = await cookies();
    const all = store.getAll();
    const authCookie = all.find(
      (c) => c.name.startsWith('sb-') && c.name.endsWith('-auth-token')
    );
    const seed = authCookie?.value ?? 'anon';
    return createHash('sha1').update(seed).digest('base64url').slice(0, 16);
  } catch {
    return 'anon';
  }
});

/**
 * Wipe every disk-cache entry for the current user.
 *
 * Called by the desktop revalidate route when the menu bar app mutates Supabase
 * directly (start work block, add task) and the main window's Next server has
 * a stale snapshot. We could try to map TAGs → file names, but the keys are
 * hashed; nuking the user's namespace dir is simpler and just costs one extra
 * round of fresh queries on the next page render.
 *
 * No-op outside the desktop app — there's no disk cache to clear.
 */
export async function invalidateUserCache(): Promise<void> {
  const baseDir = process.env.OUTPUT_DESKTOP === '1'
    ? process.env.OUTPUT_DESKTOP_CACHE_DIR
    : undefined;
  if (!baseDir) return;
  const userNs = await getUserNamespace();
  const userDir = path.join(baseDir, userNs);
  try {
    await fs.rm(userDir, { recursive: true, force: true });
  } catch {
    // best-effort
  }
}

function hashKey(parts: unknown[]): string {
  const json = JSON.stringify(parts);
  return createHash('sha1').update(json).digest('base64url').slice(0, 24);
}

async function readEntry<T>(filePath: string): Promise<CacheEntry<T> | null> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (parsed?.v !== 1 || typeof parsed.t !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

async function writeEntry<T>(
  filePath: string,
  entry: CacheEntry<T>
): Promise<void> {
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(entry), 'utf8');
    await fs.rename(tmp, filePath);
  } catch {
    // Best-effort. A failed write means the next request runs a fresh fetch.
  }
}

function reviveDates<T>(value: T): T {
  // Dates serialize to ISO strings via JSON.stringify. The query mappers
  // construct `new Date(...)` from raw rows, but once that result is cached
  // and round-tripped through JSON the Dates become strings. Walk the tree
  // and resurrect anything that looks like an ISO date string.
  // (Cheaper than a full revival library; matches what queries.ts produces.)
  const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/;
  const walk = (v: unknown): unknown => {
    if (v == null) return v;
    if (typeof v === 'string') return ISO.test(v) ? new Date(v) : v;
    if (Array.isArray(v)) return v.map(walk);
    if (typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
        out[k] = walk(val);
      }
      return out;
    }
    return v;
  };
  return walk(value) as T;
}

// Dedup in-flight background revalidations per cache file so a burst of
// concurrent requests during the stale window doesn't spawn N parallel fetches
// against Supabase for the same data.
const inFlightRevalidations = new Map<string, Promise<void>>();

function revalidateInBackground<T>(
  filePath: string,
  fetcher: () => Promise<T>
): Promise<void> {
  const existing = inFlightRevalidations.get(filePath);
  if (existing) return existing;

  const task = (async () => {
    try {
      const data = await fetcher();
      await writeEntry(filePath, { v: 1, t: Date.now(), d: data });
    } catch {
      // Keep the existing stale entry until the next attempt succeeds.
    } finally {
      inFlightRevalidations.delete(filePath);
    }
  })();
  inFlightRevalidations.set(filePath, task);
  return task;
}

/**
 * Wrap a Supabase query (or any async fetcher) with a SWR disk cache when
 * running inside the desktop app. On web, calls the fetcher directly.
 *
 * @param keyParts  Stable inputs that uniquely identify this query
 *                  (function name + arguments). Hashed into the file name.
 * @param fetcher   The original query body. Must return JSON-serializable
 *                  data; Date instances round-trip via ISO string revival.
 */
export async function cachedQuery<T>(
  keyParts: readonly unknown[],
  fetcher: () => Promise<T>
): Promise<T> {
  const baseDir = process.env.OUTPUT_DESKTOP === '1'
    ? process.env.OUTPUT_DESKTOP_CACHE_DIR
    : undefined;

  if (!baseDir) {
    // Web / non-desktop runtime — no caching, no overhead.
    return fetcher();
  }

  const userNs = await getUserNamespace();
  const filePath = path.join(baseDir, userNs, `${hashKey([...keyParts])}.json`);

  const entry = await readEntry<T>(filePath);
  if (entry) {
    const age = Date.now() - entry.t;
    if (age < FRESH_MS) {
      return reviveDates(entry.d);
    }
    if (age < STALE_MS) {
      // Stale: return immediately, refresh in background.
      void revalidateInBackground(filePath, fetcher);
      return reviveDates(entry.d);
    }
  }

  // Cache miss or expired — fetch synchronously and write through.
  const data = await fetcher();
  await writeEntry(filePath, { v: 1, t: Date.now(), d: data });
  return data;
}
