import { useEffect, useState } from 'react';
import type { Title } from '../types';
import { useTitles } from '../context/TitlesContext';
import { useDetail } from '../context/DetailContext';
import { getSeasonEpisodes, getSeasons, type Episode, type Season } from '../lib/tmdb';
import { nextEpisode, type EpisodeRef } from '../lib/upNext';
import { formatDate, todayIso } from '../lib/dates';
import { decodeEntities } from '../lib/text';

function UpNextCard({ title }: { title: Title }) {
  const { setWatchedEpisodes } = useTitles();
  const { openStored } = useDetail();
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [loaded, setLoaded] = useState<{ ref: EpisodeRef; episode?: Episode } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getSeasons(title.imdb_id)
      .then((s) => !cancelled && setSeasons(s))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [title.imdb_id]);

  const next = nextEpisode(seasons, title.watched_episodes);
  const season = next?.season;
  const number = next?.episode;

  useEffect(() => {
    if (season === undefined || number === undefined) return;
    let cancelled = false;
    getSeasonEpisodes(title.imdb_id, season)
      .catch(() => [])
      .then((episodes) => {
        if (cancelled) return;
        setLoaded({
          ref: { season, episode: number },
          episode: episodes.find((e) => e.episode_number === number),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [title.imdb_id, season, number]);

  // Nothing to show while loading, or once every episode is ticked off.
  if (!next || !loaded || loaded.ref.season !== season || loaded.ref.episode !== number) return null;

  const airDate = loaded.episode?.air_date ?? null;
  const notAired = !!airDate && airDate > todayIso();

  async function markWatched() {
    if (!next) return;
    const key = String(next.season);
    setSaving(true);
    try {
      await setWatchedEpisodes(title.id, {
        ...title.watched_episodes,
        [key]: [...(title.watched_episodes[key] ?? []), next.episode].sort((a, b) => a - b),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex w-64 shrink-0 items-center gap-3 rounded-2xl bg-white p-2.5 shadow-sm">
      <button
        onClick={() => openStored(title)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        {title.poster_url && (
          <img src={title.poster_url} alt="" className="h-16 w-11 shrink-0 rounded-lg object-cover" />
        )}
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold text-neutral-900">
            {decodeEntities(title.title)}
          </span>
          <span className="truncate text-xs text-neutral-500">
            S{next.season} E{next.episode}
            {loaded.episode ? ` · ${loaded.episode.name}` : ''}
          </span>
          {notAired && <span className="text-xs text-accent-700">Airs {formatDate(airDate)}</span>}
        </span>
      </button>
      {!notAired && (
        <button
          onClick={markWatched}
          disabled={saving}
          aria-label={`Mark season ${next.season} episode ${next.episode} of ${title.title} watched`}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-700 font-bold text-white disabled:opacity-50"
        >
          ✓
        </button>
      )}
    </div>
  );
}

export function UpNext() {
  const { titles } = useTitles();
  const watching = titles.filter((t) => t.media_type === 'series' && t.status === 'watching');
  if (watching.length === 0) return null;

  return (
    <section className="flex flex-col gap-2 empty:hidden [&:not(:has(button))]:hidden">
      <h2 className="text-sm font-bold text-neutral-900">Up next</h2>
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
        {watching.map((title) => (
          <UpNextCard key={title.id} title={title} />
        ))}
      </div>
    </section>
  );
}
