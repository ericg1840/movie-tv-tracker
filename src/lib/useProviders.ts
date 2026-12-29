import { useEffect, useState } from 'react';
import { getWatchProviders, type WatchProviders } from './tmdb';
import { readStored, writeStored } from './useStored';

const CACHE_KEY = 'aftercredits.providers';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const BATCH = 6;

type Cache = Record<string, { at: number; data: WatchProviders | null }>;

/**
 * Where each title can be watched, by IMDb id. Looked up a few at a time and
 * cached for a day. An id is missing until its lookup finishes.
 */
export function useProviders(imdbIds: string[], enabled: boolean) {
  const [cache, setCache] = useState<Cache>(() => readStored<Cache>(CACHE_KEY, {}));
  const wanted = imdbIds.join(',');

  useEffect(() => {
    if (!enabled || !wanted) return;
    let cancelled = false;

    (async () => {
      const stored = readStored<Cache>(CACHE_KEY, {});
      const stale = wanted
        .split(',')
        .filter((id) => !stored[id] || Date.now() - stored[id].at > MAX_AGE_MS);

      for (let i = 0; i < stale.length && !cancelled; i += BATCH) {
        const found = await Promise.all(
          stale.slice(i, i + BATCH).map(async (id) => {
            // A failed lookup isn't cached, so it gets retried next time.
            try {
              return [id, { at: Date.now(), data: await getWatchProviders(id) }] as const;
            } catch {
              return null;
            }
          }),
        );
        Object.assign(stored, Object.fromEntries(found.filter((f) => f !== null)));
        writeStored(CACHE_KEY, stored);
        if (!cancelled) setCache({ ...stored });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [wanted, enabled]);

  return cache;
}
