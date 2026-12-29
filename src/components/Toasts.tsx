import { useEffect } from 'react';
import type { Title } from '../types';
import { useTitles } from '../context/TitlesContext';
import { decodeEntities } from '../lib/text';

const UNDO_MS = 7000;

function UndoToast({ title }: { title: Title }) {
  const { undoRemove, forgetRemoved } = useTitles();

  useEffect(() => {
    const id = window.setTimeout(() => forgetRemoved(title.id), UNDO_MS);
    return () => window.clearTimeout(id);
  }, [title.id, forgetRemoved]);

  return (
    <div
      role="status"
      className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-neutral-900 px-4 py-3 text-sm text-white shadow-lg"
    >
      <span className="min-w-0 flex-1 truncate">Removed {decodeEntities(title.title)}</span>
      <button onClick={() => undoRemove(title)} className="font-bold text-brand-300">
        Undo
      </button>
    </div>
  );
}

export function UndoToasts({ removed }: { removed: Title[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-20 z-30 mx-auto flex max-w-md flex-col gap-2 md:bottom-4">
      {removed.map((title) => (
        <UndoToast key={title.id} title={title} />
      ))}
    </div>
  );
}
