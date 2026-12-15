import type { DiffSummary } from "../lib/diff";

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  added: { label: "A", cls: "bg-emerald-500/15 text-emerald-400" },
  modified: { label: "M", cls: "bg-amber-500/15 text-amber-400" },
  deleted: { label: "D", cls: "bg-red-500/15 text-red-400" },
  renamed: { label: "R", cls: "bg-sky-500/15 text-sky-400" },
};

export function FileList({ summary }: { summary: DiffSummary }) {
  return (
    <div className="rounded-xl border border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-sm font-semibold">Changes</h2>
        <span className="font-mono text-xs text-ink-dim">
          <span className="text-emerald-400">+{summary.totalAdditions}</span>{" "}
          <span className="text-red-400">−{summary.totalDeletions}</span> · {summary.files.length}{" "}
          file{summary.files.length > 1 ? "s" : ""}
        </span>
      </div>
      <ul className="max-h-64 divide-y divide-line overflow-y-auto">
        {summary.files.map((f) => {
          const st = STATUS_STYLE[f.status] ?? STATUS_STYLE.modified;
          return (
            <li key={f.path} className="flex items-center gap-3 px-4 py-2">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[10px] font-bold ${st.cls}`}
                title={f.status}
              >
                {st.label}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-xs" title={f.path}>
                {f.path}
              </span>
              <span className="shrink-0 font-mono text-[10px] text-ink-dim">
                +{f.additions}/−{f.deletions}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}