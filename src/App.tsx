import { useState } from 'react';
import { TitlesProvider } from './context/TitlesContext';
import { DetailProvider } from './context/DetailContext';
import { BottomNav } from './components/BottomNav';
import { Sidebar } from './components/Sidebar';
import { SearchTab } from './components/SearchTab';
import { ListTab } from './components/ListTab';
import { DetailModal } from './components/DetailModal';
import { ProfileTab } from './components/ProfileTab';
import { UpNext } from './components/UpNext';
import { OutNow } from './components/OutNow';
import { Celebration } from './components/Celebration';
import { todayIso as today } from './lib/dates';
import type { Tab } from './lib/tabs';

function TabContent({ tab, onBrowse }: { tab: Tab; onBrowse: () => void }) {
  switch (tab) {
    case 'search':
      return <SearchTab />;
    case 'watchlist':
      return (
        <ListTab
          heading="Watchlist"
          emptyState={{
            emoji: '🎬',
            title: 'Your watchlist is empty',
            hint: 'Save the next movie or show someone tells you about.',
          }}
          onBrowse={onBrowse}
          highlights={
            <>
              <OutNow />
              <UpNext />
            </>
          }
          randomPick
          filter={(t) =>
            (t.status === 'want_to_watch' || t.status === 'watching') &&
            (!t.released_on || t.released_on <= today())
          }
          sortOptions={[
            {
              label: 'Watching first',
              fn: (a, b) => {
                if (a.status !== b.status) return a.status === 'watching' ? -1 : 1;
                return b.added_at.localeCompare(a.added_at);
              },
            },
            { label: 'Recently added', fn: (a, b) => b.added_at.localeCompare(a.added_at) },
            { label: 'Title (A–Z)', fn: (a, b) => a.title.localeCompare(b.title) },
            {
              label: 'IMDb rating',
              fn: (a, b) => Number(b.imdb_rating ?? 0) - Number(a.imdb_rating ?? 0),
            },
          ]}
        />
      );
    case 'upcoming':
      return (
        <ListTab
          heading="Upcoming releases"
          emptyState={{
            emoji: '🗓️',
            title: 'Nothing on the calendar',
            hint: "Add something that isn't out yet and its countdown shows up here.",
          }}
          onBrowse={onBrowse}
          filter={(t) => !!t.released_on && t.released_on > today() && t.status !== 'watched'}
          sortOptions={[
            {
              label: 'Soonest release',
              fn: (a, b) => (a.released_on ?? '').localeCompare(b.released_on ?? ''),
            },
            { label: 'Title (A–Z)', fn: (a, b) => a.title.localeCompare(b.title) },
          ]}
        />
      );
    case 'profile':
      return <ProfileTab onBrowse={onBrowse} />;
  }
}

function App() {
  const [tab, setTab] = useState<Tab>('watchlist');

  return (
    <TitlesProvider>
      <DetailProvider>
        <div className="flex min-h-dvh flex-col">
          <header className="sticky top-0 z-10 border-b border-black/5 bg-white/85 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur">
            <h1 className="mx-auto flex max-w-6xl items-center text-lg font-extrabold tracking-tight text-neutral-900 2xl:max-w-[1440px]">
              <a href="./landing.html" className="flex items-center gap-1.5">
                <img src="./favicon.svg" alt="" className="h-6 w-6 rounded-md" />
                <span className="bg-gradient-to-r from-brand-700 to-brand-500 bg-clip-text text-transparent">
                  AfterCredits
                </span>
              </a>
            </h1>
          </header>

          <div className="mx-auto flex w-full max-w-6xl flex-1 2xl:max-w-[1440px]">
            <Sidebar active={tab} onChange={setTab} />

            <main className="min-w-0 flex-1 pb-2">
              <div key={tab} className="animate-tab-in mx-auto max-w-lg md:max-w-none">
                <TabContent tab={tab} onBrowse={() => setTab('search')} />
              </div>
            </main>
          </div>

          <BottomNav active={tab} onChange={setTab} />
        </div>

        <DetailModal />
        <Celebration />
      </DetailProvider>
    </TitlesProvider>
  );
}

export default App;
