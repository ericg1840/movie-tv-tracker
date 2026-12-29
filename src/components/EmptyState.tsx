export function EmptyState({
  emoji,
  title,
  hint,
  action,
}: {
  emoji: string;
  title: string;
  hint: string;
  action?: { label: string; run: () => void };
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-4xl shadow-sm">
        {emoji}
      </span>
      <h2 className="text-base font-bold text-neutral-900">{title}</h2>
      <p className="max-w-xs text-sm text-neutral-500">{hint}</p>
      {action && (
        <button
          onClick={action.run}
          className="mt-2 rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
