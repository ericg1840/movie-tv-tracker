import type { Title } from '../types';
import { localIso } from './dates';

const WINDOW_DAYS = 30;

/**
 * Titles you saved before they were out, released in the last month and not
 * started yet.
 */
export function outNow(titles: Title[], today: string, dismissed: string[]): Title[] {
  const start = new Date(today + 'T00:00:00');
  start.setDate(start.getDate() - WINDOW_DAYS);
  const earliest = localIso(start);

  return titles.filter(
    (t) =>
      t.status === 'want_to_watch' &&
      !!t.released_on &&
      t.released_on <= today &&
      t.released_on >= earliest &&
      localIso(new Date(t.added_at)) < t.released_on &&
      !dismissed.includes(t.id),
  );
}
