import type { DiffSummary } from "../lib/diff";

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  added: { label: "A", cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20" },
  modified: { label: "M", cls: "bg-amber-500/15 text-amber-400 border-amber-500/20" },
  deleted: { label: "D", cls: "bg-red-500/15 text-red-400 border-red-500/20" },
  renamed: { label: "R", cls: "bg-sky-500/15 text-sky-400 border-sky-500/20" },
};

export function FileList({ summary }: { summary: DiffSummary }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <svg className="h-4 w-4 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H9l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          <h2 className="text-sm font-semibold tracking-tight">Changes</h2>
        </div>
        <span className="font-mono text-[11px] text-ink-dim">
          <span className="text-emerald-400">+{summary.totalAdditions}</span>{" "}
          <span className="text-red-400">−{summary.totalDeletions}</span>
          <span className="mx-1.5 text-ink-dimmer">·</span>
          {summary.files.length} file{summary.files.length > 1 ? "s" : ""}
        </span>
      </div>
      <ul className="max-h-64 divide-y divide-line overflow-y-auto">
        {summary.files.map((f) => {
          const st = STATUS_STYLE[f.status] ?? STATUS_STYLE.modified;
          return (
            <li
              key={f.path}
              className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-150 hover:bg-panel-2"
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border font-mono text-[10px] font-bold ${st.cls}`}
                title={f.status}
              >
                {st.label}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-ink" title={f.path}>
                {f.path}
              </span>
              <span className="shrink-0 font-mono text-[10px] text-ink-dim">
                <span className="text-emerald-400/80">+{f.additions}</span>
                <span className="mx-0.5">/</span>
                <span className="text-red-400/80">−{f.deletions}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}