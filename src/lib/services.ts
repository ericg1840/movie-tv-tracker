import type { WatchProvider, WatchProviders } from './tmdb';

export const SERVICES_KEY = 'aftercredits.services';

/** TMDB lists ad-supported tiers separately; treat them as the same service. */
export function serviceName(name: string): string {
  return name.replace(/\s+(basic |standard )?with ads$/i, '').trim().toLowerCase();
}

/** The subscription services, out of the ones you have, that carry a title. */
export function matchingServices(
  providers: WatchProviders | null | undefined,
  mine: string[],
): WatchProvider[] {
  const wanted = new Set(mine.map(serviceName));
  const found = new Map<string, WatchProvider>();
  for (const p of providers?.flatrate ?? []) {
    const key = serviceName(p.provider_name);
    if (wanted.has(key) && !found.has(key)) found.set(key, p);
  }
  return [...found.values()];
}
