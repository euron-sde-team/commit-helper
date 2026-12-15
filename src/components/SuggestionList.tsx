import type { Suggestion } from "../lib/generate";

interface Props {
  suggestions: Suggestion[];
  copied: string | null;
  onCopy: (text: string, key: string) => void;
}

export function SuggestionList({ suggestions, copied, onCopy }: Props) {
  return (
    <div className="rounded-xl border border-line bg-panel">
      <div className="border-b border-line px-4 py-3">
        <h2 className="text-sm font-semibold">Suggested commit messages</h2>
        <p className="mt-0.5 text-xs text-ink-dim">Conventional Commits format · pick one or edit</p>
      </div>
      <ul className="divide-y divide-line">
        {suggestions.map((s, i) => {
          const key = `${i}:${s.subject}`;
          const isCopied = copied === key;
          return (
            <li key={key} className="px-4 py-3">
              <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-ink">
                {s.message}
              </pre>
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="min-w-0 truncate text-[11px] text-ink-dim" title={s.rationale}>
                  {s.rationale}
                </p>
                <button
                  onClick={() => onCopy(s.message, key)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    isCopied
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-brand-600 text-white hover:bg-brand-500"
                  }`}
                >
                  {isCopied ? "Copied ✓" : "Copy"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}