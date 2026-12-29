import { useEffect, useState } from 'react';
import { getStreamingServices, providerLogoUrl, type WatchProvider } from '../lib/tmdb';
import { SERVICES_KEY, serviceName } from '../lib/services';
import { useStored } from '../lib/useStored';

export function ServicesSection() {
  const [services, setServices] = useState<WatchProvider[] | null>(null);
  const [error, setError] = useState(false);
  const [mine, setMine] = useStored<string[]>(SERVICES_KEY, []);
  const chosen = new Set(mine.map(serviceName));

  useEffect(() => {
    let cancelled = false;
    getStreamingServices()
      .then((s) => !cancelled && setServices(s))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-3 p-4">
      <h1 className="text-lg font-semibold text-neutral-900">My streaming services</h1>
      <p className="text-sm text-neutral-500">
        Pick what you subscribe to, then tap “On my services” in your watchlist. Saved on this
        device.
      </p>
      {error && <p className="text-sm text-red-500">Couldn't load the list of services.</p>}
      {!error && !services && <p className="text-sm text-neutral-500">Loading…</p>}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {services?.map((s) => {
          const on = chosen.has(serviceName(s.provider_name));
          return (
            <button
              key={s.provider_id}
              aria-pressed={on}
              onClick={() =>
                setMine(
                  on
                    ? mine.filter((n) => serviceName(n) !== serviceName(s.provider_name))
                    : [...mine, s.provider_name],
                )
              }
              className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 bg-white p-3 text-center text-xs font-medium text-neutral-700 ${
                on ? 'border-brand-500 bg-brand-50' : 'border-transparent'
              }`}
            >
              <img src={providerLogoUrl(s.logo_path)} alt="" className="h-11 w-11 rounded-xl" />
              <span className="line-clamp-2">{s.provider_name}</span>
              {on && <span className="text-brand-700">✓</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
