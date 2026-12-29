import type { Title } from '../types';
import { useDetail } from '../context/DetailContext';
import { daysUntil, todayIso } from '../lib/dates';
import { decodeEntities } from '../lib/text';

export function PosterTile({ title }: { title: Title }) {
  const { openStored } = useDetail();
  const name = decodeEntities(title.title);
  const upcoming = !!title.released_on && title.released_on > todayIso();
  const badge = upcoming
    ? `${daysUntil(title.released_on!)}d`
    : title.status === 'watched' && title.my_rating
      ? `⭐ ${title.my_rating}`
      : title.status === 'watching'
        ? '▶'
        : null;

  return (
    <button
      onClick={() => openStored(title)}
      aria-label={`View details for ${name}`}
      className="relative aspect-[2/3] overflow-hidden rounded-xl bg-white shadow-sm transition-transform hover:-translate-y-0.5"
    >
      {title.poster_url ? (
        <img src={title.poster_url} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <span className="flex h-full items-center justify-center p-2 text-xs font-medium text-neutral-700">
          {name}
        </span>
      )}
      {badge && (
        <span className="absolute right-1.5 top-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white">
          {badge}
        </span>
      )}
    </button>
  );
}
