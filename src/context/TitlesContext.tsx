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
  updateTitleNotes,
  updateTitleRating,
  updateTitleStatus,
  updateTitleWatchedEpisodes,
} from '../lib/titles';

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

  const setStatus = useCallback(
    (id: string, status: Status) =>
      attempt(async () => replace(await updateTitleStatus(id, status))),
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

  const remove = useCallback(
    (id: string) =>
      attempt(async () => {
        await removeTitle(id);
        setTitles((prev) => prev.filter((t) => t.id !== id));
      }),
    [attempt],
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
      }}
    >
      {children}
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
