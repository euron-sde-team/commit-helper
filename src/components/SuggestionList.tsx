import type { Suggestion } from "../lib/generate";

interface Props {
  suggestions: Suggestion[];
  copied: string | null;
  onCopy: (text: string, key: string) => void;
}

export function SuggestionList({ suggestions, copied, onCopy }: Props) {
  return (
    <div className="card">
      <div className="border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <svg className="h-4 w-4 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h8m-8 5h5m-8 5h3m11-1l2 2 4-4" />
          </svg>
          <h2 className="text-sm font-semibold tracking-tight">Suggested commit messages</h2>
        </div>
        <p className="mt-0.5 text-xs text-ink-dim">Conventional Commits format · pick one or edit</p>
      </div>
      <ul className="divide-y divide-line">
        {suggestions.map((s, i) => {
          const key = `${i}:${s.subject}`;
          const isCopied = copied === key;
          return (
            <li key={key} className="px-4 py-3.5 transition-colors duration-150 hover:bg-panel-2/50">
              <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-ink">
                {s.message}
              </pre>
              <div className="mt-2.5 flex items-center justify-between gap-3">
                <p className="min-w-0 truncate text-[11px] text-ink-dim" title={s.rationale}>
                  {s.rationale}
                </p>
                <button
                  onClick={() => onCopy(s.message, key)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                    isCopied
                      ? "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/20"
                      : "bg-gradient-to-r from-brand-600 to-brand-700 text-white shadow-sm shadow-brand-500/20 hover:shadow-md hover:shadow-brand-500/30 active:scale-95"
                  }`}
                >
                  {isCopied ? (
                    <span className="flex items-center gap-1">
                      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Copied
                    </span>
                  ) : (
                    "Copy"
                  )}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}