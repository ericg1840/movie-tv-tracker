import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { Status, Title } from '../types';
import {
  addTitleByImdbId,
  fetchTitles,
  refreshTitleDetails,
  removeTitle,
  restoreTitle,
  updateTitleNotes,
  updateTitleRating,
  updateTitleStatus,
  updateTitleWatchedEpisodes,
} from '../lib/titles';
import { UndoToasts } from '../components/Toasts';

interface TitlesContextValue {
  titles: Title[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addByImdbId: (imdbId: string) => Promise<boolean>;
  setStatus: (id: string, status: Status) => Promise<boolean>;
  setRating: (id: string, rating: number | null) => Promise<boolean>;
  setNotes: (id: string, notes: string | null) => Promise<boolean>;
  setWatchedEpisodes: (id: string, watchedEpisodes: Record<string, number[]>) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
  refreshDetails: (id: string) => Promise<boolean>;
  undoRemove: (title: Title) => Promise<boolean>;
  forgetRemoved: (id: string) => void;
  /** Set right after something is marked watched, until dismissed. */
  justWatchedId: string | null;
  dismissWatched: () => void;
}

const TitlesContext = createContext<TitlesContextValue | null>(null);

export function TitlesProvider({ children }: { children: ReactNode }) {
  const [titles, setTitles] = useState<Title[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setTitles(await fetchTitles());
      setError(null);
    } catch (err) {
      const message = (err as { message?: string } | null)?.message;
      setError(`Failed to load titles${message ? `: ${message}` : ''}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Saves can fail (offline, database paused), so surface that instead of
  // leaving a button that appears to do nothing.
  const [saveError, setSaveError] = useState<string | null>(null);

  const attempt = useCallback(async (action: () => Promise<void>) => {
    setSaveError(null);
    try {
      await action();
      return true;
    } catch (err) {
      // Database errors are plain objects with a message, not Error instances.
      const message = (err as { message?: string } | null)?.message;
      setSaveError(`Couldn't save that change${message ? `: ${message}` : '.'}`);
      return false;
    }
  }, []);

  const replace = useCallback((updated: Title) => {
    setTitles((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }, []);

  const addByImdbId = useCallback(
    (imdbId: string) =>
      attempt(async () => {
        const added = await addTitleByImdbId(imdbId);
        setTitles((prev) => [added, ...prev]);
      }),
    [attempt],
  );

  const [justWatchedId, setJustWatchedId] = useState<string | null>(null);
  const dismissWatched = useCallback(() => setJustWatchedId(null), []);

  const setStatus = useCallback(
    (id: string, status: Status) =>
      attempt(async () => {
        replace(await updateTitleStatus(id, status));
        if (status === 'watched') setJustWatchedId(id);
      }),
    [attempt, replace],
  );

  const setRating = useCallback(
    (id: string, rating: number | null) =>
      attempt(async () => replace(await updateTitleRating(id, rating))),
    [attempt, replace],
  );

  const setNotes = useCallback(
    (id: string, notes: string | null) =>
      attempt(async () => replace(await updateTitleNotes(id, notes))),
    [attempt, replace],
  );

  const setWatchedEpisodes = useCallback(
    (id: string, watchedEpisodes: Record<string, number[]>) =>
      attempt(async () => replace(await updateTitleWatchedEpisodes(id, watchedEpisodes))),
    [attempt, replace],
  );

  const [removed, setRemoved] = useState<Title[]>([]);
  const forgetRemoved = useCallback(
    (id: string) => setRemoved((prev) => prev.filter((t) => t.id !== id)),
    [],
  );

  const remove = useCallback(
    (id: string) => {
      const title = titles.find((t) => t.id === id);
      return attempt(async () => {
        await removeTitle(id);
        setTitles((prev) => prev.filter((t) => t.id !== id));
        if (title) setRemoved((prev) => [...prev, title]);
      });
    },
    [titles, attempt],
  );

  const undoRemove = useCallback(
    async (title: Title) => {
      forgetRemoved(title.id);
      const ok = await attempt(async () => {
        const restored = await restoreTitle(title);
        setTitles((prev) =>
          [restored, ...prev].sort((a, b) => b.added_at.localeCompare(a.added_at)),
        );
      });
      // Keep the offer open if it didn't save.
      if (!ok) setRemoved((prev) => [...prev, title]);
      return ok;
    },
    [attempt, forgetRemoved],
  );

  const refreshDetails = useCallback(
    async (id: string) => {
      const title = titles.find((t) => t.id === id);
      if (!title) return false;
      return attempt(async () => replace(await refreshTitleDetails(id, title.imdb_id)));
    },
    [titles, attempt, replace],
  );

  return (
    <TitlesContext.Provider
      value={{
        titles,
        loading,
        error,
        refresh,
        addByImdbId,
        setStatus,
        setRating,
        setNotes,
        setWatchedEpisodes,
        remove,
        refreshDetails,
        undoRemove,
        forgetRemoved,
        justWatchedId,
        dismissWatched,
      }}
    >
      {children}
      <UndoToasts removed={removed} />
      {saveError && (
        <div
          role="alert"
          className="fixed inset-x-4 bottom-20 z-30 mx-auto flex max-w-md items-start gap-3 rounded-2xl bg-red-950 px-4 py-3 text-sm text-red-100 shadow-lg md:bottom-4"
        >
          <span className="flex-1">{saveError}</span>
          <button onClick={() => setSaveError(null)} aria-label="Dismiss">
            ✕
          </button>
        </div>
      )}
    </TitlesContext.Provider>
  );
}

export function useTitles() {
  const ctx = useContext(TitlesContext);
  if (!ctx) throw new Error('useTitles must be used within a TitlesProvider');
  return ctx;
}
