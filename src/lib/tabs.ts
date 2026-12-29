import type { IconName } from '../components/Icon';

export type Tab = 'search' | 'watchlist' | 'upcoming' | 'profile';

export const TABS: { id: Tab; label: string; icon: IconName; active: string }[] = [
  { id: 'search', label: 'Add', icon: 'search', active: 'bg-rose-100 text-rose-600' },
  { id: 'watchlist', label: 'Watchlist', icon: 'bookmark', active: 'bg-violet-100 text-violet-600' },
  { id: 'upcoming', label: 'Upcoming', icon: 'calendar', active: 'bg-amber-100 text-amber-700' },
  { id: 'profile', label: 'Profile', icon: 'user', active: 'bg-sky-100 text-sky-700' },
];
