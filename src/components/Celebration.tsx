import { useTitles } from '../context/TitlesContext';
import { decodeEntities } from '../lib/text';

const COLORS = ['#ff6b6b', '#2dd4c4', '#f59e0b', '#8b5cf6', '#38bdf8', '#f472b6'];

/** Shown after marking something watched: a little confetti and a rating prompt. */
export function Celebration() {
  const { titles, justWatchedId, dismissWatched, setRating } = useTitles();
  const title = titles.find((t) => t.id === justWatchedId);
  if (!title) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-6"
      onClick={dismissWatched}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 36 }, (_, i) => (
          <span
            key={i}
            className="confetti"
            style={{
              left: `${(i * 29) % 100}%`,
              background: COLORS[i % COLORS.length],
              animationDelay: `${(i % 9) * 0.08}s`,
            }}
          />
        ))}
      </div>

      <div
        role="dialog"
        aria-label="Rate what you watched"
        onClick={(e) => e.stopPropagation()}
        className="animate-pop relative flex w-full max-w-sm flex-col items-center gap-3 rounded-3xl bg-white p-6 text-center shadow-2xl"
      >
        <span className="text-4xl">🎉</span>
        <h2 className="text-lg font-bold text-neutral-900">
          You watched {decodeEntities(title.title)}!
        </h2>
        <p className="text-sm text-neutral-500">How was it?</p>
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              aria-label={`Rate ${n} out of 10`}
              onClick={async () => {
                if (await setRating(title.id, n)) dismissWatched();
              }}
              className={`h-10 w-10 rounded-full text-sm font-semibold ${
                title.my_rating === n
                  ? 'bg-brand-700 text-white'
                  : 'bg-neutral-100 text-neutral-800 hover:bg-brand-100'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <button onClick={dismissWatched} className="text-sm font-medium text-neutral-500">
          Skip
        </button>
      </div>
    </div>
  );
}
