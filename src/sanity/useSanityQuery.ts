import { useEffect, useReducer } from 'react';
import { client } from './client';

/**
 * Tiny query cache shared by all pages.
 *
 * - At build time (prerender) the cache is filled up front with every Sanity
 *   result, so the first render already has the data and the HTML is complete.
 * - In the browser it is seeded from `window.__SANITY_DATA__` (embedded in the
 *   prerendered page), so hydration renders exactly what the server rendered.
 * - On a cache miss (a page that was not prerendered) it fetches on the client,
 *   exactly like before.
 */
const store = new Map<string, unknown>();
const failed = new Set<string>();
/** Keys already refetched in the background this page load (embedded data is refreshed once). */
const revalidated = new Set<string>();

/** Keys read during the current server render (used to embed only what a page needs). */
let usedKeys: Set<string> | null = null;

export function queryKey(query: string, params?: Record<string, unknown>) {
  return `${query}::${params ? JSON.stringify(params) : ''}`;
}

export function seedStore(entries: Record<string, unknown>) {
  for (const [k, v] of Object.entries(entries)) store.set(k, v);
}

export function resetStore() {
  store.clear();
  failed.clear();
  revalidated.clear();
}

export function startTracking() {
  usedKeys = new Set();
}

export function stopTracking(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  usedKeys?.forEach((k) => {
    if (store.has(k)) out[k] = store.get(k);
  });
  usedKeys = null;
  return out;
}

export function useSanityQuery<T = any>(
  query: string,
  params?: Record<string, unknown>,
  enabled = true,
): { data: T | null | undefined; loading: boolean } {
  const key = queryKey(query, params);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  usedKeys?.add(key);

  useEffect(() => {
    if (!enabled || failed.has(key)) return;
    if (store.has(key)) {
      // Embedded/prerendered data: refresh quietly, swap only if different.
      if (revalidated.has(key)) return;
      revalidated.add(key);
      let alive = true;
      client
        .fetch(query, params ?? {})
        .then((fresh) => {
          if (JSON.stringify(fresh) !== JSON.stringify(store.get(key))) {
            store.set(key, fresh);
            if (alive) rerender();
          }
        })
        .catch((err) => console.warn('Sanity background refresh failed:', err));
      return () => {
        alive = false;
      };
    }
    let live = true;
    client
      .fetch(query, params ?? {})
      .then((data) => {
        store.set(key, data);
      })
      .catch((err) => {
        console.error('Sanity fetch error:', err);
        failed.add(key);
      })
      .finally(() => {
        if (live) rerender();
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  if (!enabled) return { data: undefined, loading: false };
  const has = store.has(key);
  return {
    data: has ? (store.get(key) as T) : undefined,
    loading: !has && !failed.has(key),
  };
}
