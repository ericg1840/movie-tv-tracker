import { useMemo, useState, type ReactNode } from 'react';
import type { Title } from '../types';
import { useTitles } from '../context/TitlesContext';
import { useDetail } from '../context/DetailContext';
import { getWatchProviders } from '../lib/tmdb';
import { TitleCard } from './TitleCard';
import { PosterTile } from './PosterTile';
import { EmptyState } from './EmptyState';
import { useStored } from '../lib/useStored';
import { useProviders } from '../lib/useProviders';
import { SERVICES_KEY, matchingServices } from '../lib/services';
import { Icon } from './Icon';

export interface SortOption {
  label: string;
  fn: (a: Title, b: Title) => number;
}

const ROLL_DURATION_MS = 500;

export function ListTab({
  heading,
  emptyState,
  onBrowse,
  highlights,
  filter,
  sortOptions,
  randomPick = false,
}: {
  heading: string;
  emptyState: { emoji: string; title: string; hint: string };
  /** Offers a button to go find something when the list is empty. */
  onBrowse?: () => void;
  /** Extra rows above the list, such as "Up next". */
  highlights?: ReactNode;
  filter: (title: Title) => boolean;
  sortOptions: SortOption[];
  randomPick?: boolean;
}) {
  const { titles, loading, error, refresh } = useTitles();
  const { openStored } = useDetail();
  const [sortIndex, setSortIndex] = useState(0);
  const [typeFilter, setTypeFilter] = useState<'all' | 'movie' | 'series'>('all');
  const [genreFilter, setGenreFilter] = useState('all');
  const [rolling, setRolling] = useState(false);
  const [checkingStream, setCheckingStream] = useState(false);
  const [pickError, setPickError] = useState<string | null>(null);

  const [view, setView] = useStored<'cards' | 'posters'>('aftercredits.view', 'cards');
  const [myServices] = useStored<string[]>(SERVICES_KEY, []);
  const [onlyMine, setOnlyMine] = useState(false);

  const baseItems = useMemo(() => titles.filter(filter), [titles, filter]);
  const providers = useProviders(
    baseItems.map((t) => t.imdb_id),
    randomPick && myServices.length > 0,
  );
  const servicesFor = (t: Title) => matchingServices(providers[t.imdb_id]?.data, myServices);
  const checkingServices = onlyMine && baseItems.some((t) => !providers[t.imdb_id]);

  const genres = useMemo(
    () =>
      Array.from(
        new Set(
          baseItems.flatMap((t) => (t.genre ? t.genre.split(',').map((g) => g.trim()) : [])),
        ),
      ).sort(),
    [baseItems],
  );

  const items = useMemo(() => {
    return baseItems
      .filter((t) => typeFilter === 'all' || t.media_type === typeFilter)
      .filter((t) => genreFilter === 'all' || (t.genre ?? '').includes(genreFilter))
      .sort(sortOptions[sortIndex]?.fn);
  }, [baseItems, typeFilter, genreFilter, sortIndex, sortOptions]);

  const shown = onlyMine ? items.filter((t) => servicesFor(t).length > 0) : items;

  async function handlePick() {
    if (rolling || checkingStream) return;
    const movieCandidates = shown.filter((t) => t.media_type === 'movie');
    if (movieCandidates.length === 0) {
      setPickError('No movies to pick from — add some, or clear your filters.');
      return;
    }

    setPickError(null);
    setCheckingStream(true);
    try {
      const results = await Promise.all(
        movieCandidates.map(async (t) => ({
          title: t,
          providers: await getWatchProviders(t.imdb_id).catch(() => null),
        })),
      );
      const streamable = results
        .filter((r) =>
          myServices.length > 0
            ? matchingServices(r.providers, myServices).length > 0
            : (r.providers?.flatrate?.length ?? 0) > 0,
        )
        .map((r) => r.title);

      if (streamable.length === 0) {
        setPickError("None of your movies are available to stream right now.");
        return;
      }

      setRolling(true);
      window.setTimeout(() => {
        setRolling(false);
        openStored(streamable[Math.floor(Math.random() * streamable.length)]);
      }, ROLL_DURATION_MS);
    } finally {
      setCheckingStream(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-neutral-900">
          {heading}
        </h1>
        <div className="flex items-center gap-2">
          {randomPick && (
            <button
              onClick={handlePick}
              disabled={rolling || checkingStream || shown.length === 0}
              aria-label="Pick a movie I can stream right now"
              title="Pick a movie I can stream right now"
              className="flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1.5 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-200 disabled:cursor-default disabled:opacity-40"
            >
              <Icon name="dice" className={`h-4 w-4 ${rolling || checkingStream ? 'animate-dice-roll' : ''}`} />
              {checkingStream ? 'Checking...' : 'Pick for me'}
            </button>
          )}
          <button
            onClick={() => setView(view === 'cards' ? 'posters' : 'cards')}
            aria-label={view === 'cards' ? 'Show as posters' : 'Show as cards'}
            title={view === 'cards' ? 'Show as posters' : 'Show as cards'}
            className="text-neutral-500 hover:text-brand-700"
          >
            <Icon name={view === 'cards' ? 'grid' : 'rows'} className="h-5 w-5" />
          </button>
          <button
            onClick={() => refresh()}
            aria-label="Refresh"
            className="text-neutral-500 hover:text-brand-700"
          >
            ↻
          </button>
        </div>
      </div>

      {highlights}

      {pickError && <p className="text-xs text-accent-700">{pickError}</p>}

      {baseItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={sortIndex}
            onChange={(e) => setSortIndex(Number(e.target.value))}
            className="rounded-full border border-black/5 bg-white py-1.5 pl-3 pr-7 font-medium text-neutral-700 shadow-sm ring-1 ring-black/[0.02]"
          >
            {sortOptions.map((opt, i) => (
              <option key={opt.label} value={i}>
                Sort: {opt.label}
              </option>
            ))}
          </select>

          <div className="flex gap-1.5">
            {(
              [
                ['all', 'All'],
                ['movie', 'Movies'],
                ['series', 'TV'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                onClick={() => setTypeFilter(value)}
                className={`rounded-full px-3 py-1.5 font-medium ${
                  typeFilter === value
                    ? 'bg-brand-700 text-white'
                    : 'bg-neutral-100 text-neutral-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {randomPick && myServices.length > 0 && (
            <button
              onClick={() => setOnlyMine(!onlyMine)}
              aria-pressed={onlyMine}
              className={`rounded-full px-3 py-1.5 font-medium ${
                onlyMine ? 'bg-brand-700 text-white' : 'bg-neutral-100 text-neutral-700'
              }`}
            >
              On my services
            </button>
          )}

          {genres.length > 1 && (
            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              className="rounded-full border border-black/5 bg-white py-1.5 pl-3 pr-7 font-medium text-neutral-700 shadow-sm ring-1 ring-black/[0.02]"
            >
              <option value="all">All genres</option>
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {loading && titles.length === 0 && <p className="text-sm text-neutral-500">Loading...</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}
      {!loading && !error && baseItems.length === 0 && (
        <EmptyState
          {...emptyState}
          action={onBrowse && { label: 'Find something to watch', run: onBrowse }}
        />
      )}
      {!loading && baseItems.length > 0 && shown.length === 0 && (
        <p className="text-sm text-neutral-500">
          {checkingServices ? 'Checking your services…' : 'Nothing matches those filters.'}
        </p>
      )}

      {view === 'posters' ? (
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7">
          {shown.map((title) => (
            <PosterTile key={title.id} title={title} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {shown.map((title) => (
            <TitleCard key={title.id} title={title} services={servicesFor(title)} />
          ))}
        </div>
      )}
    </div>
  );
}
