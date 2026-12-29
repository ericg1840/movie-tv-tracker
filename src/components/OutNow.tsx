import { useTitles } from '../context/TitlesContext';
import { useDetail } from '../context/DetailContext';
import { outNow } from '../lib/outNow';
import { useStored } from '../lib/useStored';
import { todayIso } from '../lib/dates';
import { decodeEntities } from '../lib/text';

export function OutNow() {
  const { titles } = useTitles();
  const { openStored } = useDetail();
  const [dismissed, setDismissed] = useStored<string[]>('aftercredits.seenReleases', []);
  const released = outNow(titles, todayIso(), dismissed);

  return (
    <>
      {released.map((title) => (
        <div
          key={title.id}
          className="flex items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-700 to-brand-500 p-3 text-white shadow-sm"
        >
          <span className="text-2xl">🍿</span>
          <button onClick={() => openStored(title)} className="min-w-0 flex-1 text-left">
            <span className="block text-xs font-bold uppercase tracking-wide">Out now</span>
            <span className="block truncate text-sm font-semibold">
              {decodeEntities(title.title)}
            </span>
          </button>
          <button
            onClick={() => setDismissed([...dismissed, title.id])}
            aria-label={`Dismiss alert for ${title.title}`}
            className="rounded-full p-1"
          >
            ✕
          </button>
        </div>
      ))}
    </>
  );
}
