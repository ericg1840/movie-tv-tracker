import type { Title } from '../types';
import { useTitles } from '../context/TitlesContext';
import { useDetail } from '../context/DetailContext';
import { formatDate, todayIso } from '../lib/dates';

function RatingPicker({ title }: { title: Title }) {
  const { setRating } = useTitles();

  return (
    <div className="flex flex-nowrap items-center gap-1 overflow-x-auto">
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
        const active = title.my_rating === n;
        return (
          <button
            key={n}
            type="button"
            onClick={() => setRating(title.id, active ? null : n)}
            aria-pressed={active}
            aria-label={`Rate ${n} out of 10`}
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-medium transition-colors ${
              active
                ? 'bg-brand-700 text-white'
                : 'border border-black/10 text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}

/** `compact` is for list cards: one button, with the rest in the details view. */
export function StatusActions({ title, compact = false }: { title: Title; compact?: boolean }) {
  const { setStatus } = useTitles();
  const { openStored } = useDetail();

  if (title.released_on && title.released_on > todayIso()) {
    return (
      <div className="rounded-lg bg-accent-50 px-3 py-2 text-xs font-medium text-accent-700">
        Releases {formatDate(title.released_on)}
      </div>
    );
  }

  if (title.status === 'want_to_watch') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setStatus(title.id, 'watching')}
          className="rounded-full bg-brand-700 px-3 py-1 text-xs font-medium text-white hover:bg-brand-800"
        >
          ▶ Start watching
        </button>
        {!compact && (
          <button
            onClick={() => setStatus(title.id, 'watched')}
            className="rounded-full border border-black/10 px-3 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
          >
            ✓ Mark watched
          </button>
        )}
      </div>
    );
  }

  if (title.status === 'watching') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-brand-100 px-2 py-1 text-xs font-medium text-brand-700">
          Watching
        </span>
        <button
          onClick={() => setStatus(title.id, 'watched')}
          className="rounded-full bg-brand-700 px-3 py-1 text-xs font-medium text-white hover:bg-brand-800"
        >
          ✓ Mark watched
        </button>
      </div>
    );
  }

  if (compact) {
    return (
      <button
        onClick={() => openStored(title)}
        className="rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-700"
      >
        {title.my_rating ? `⭐ My rating: ${title.my_rating}/10` : '☆ Rate it'}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        <span className="text-xs text-neutral-500">My rating</span>
        <RatingPicker title={title} />
      </div>
      <button
        onClick={() => setStatus(title.id, 'want_to_watch')}
        className="self-start rounded-full border border-black/10 px-3 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
      >
        ↺ Rewatch
      </button>
    </div>
  );
}
