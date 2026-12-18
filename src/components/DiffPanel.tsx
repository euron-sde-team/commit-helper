import { useRef } from "react";

interface Props {
  diff: string;
  onChange: (v: string) => void;
  onSample: () => void;
  onClear: () => void;
  empty: boolean;
}

export function DiffPanel({ diff, onChange, onSample, onClear, empty }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    const text = await file.text();
    onChange(text);
  }

  return (
    <section
      className={`flex flex-col rounded-xl border bg-panel transition-all duration-200 ${
        empty ? "border-amber-500/50" : "border-line"
      }`}
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center">
            <svg className="h-4 w-4 text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold tracking-tight">Staged diff</h2>
        </div>
        <div className="flex items-center gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept=".diff,.patch,.txt,.md"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = "";
            }}
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink-dim transition-all duration-200 hover:border-brand-500/50 hover:bg-brand-500/5 hover:text-ink"
          >
            Upload .diff
          </button>
          <button
            onClick={onSample}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink-dim transition-all duration-200 hover:border-brand-500/50 hover:bg-brand-500/5 hover:text-ink"
          >
            Sample
          </button>
          <button
            onClick={onClear}
            disabled={!diff}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink-dim transition-all duration-200 hover:border-red-500/50 hover:bg-red-500/5 hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Textarea */}
      <textarea
        value={diff}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        placeholder={`Paste your diff here…\n\ndiff --git a/src/app.ts b/src/app.ts\n--- a/src/app.ts\n+++ b/src/app.ts\n@@ -1 +1 @@\n-const x = 1;\n+const x = 2;`}
        className="min-h-[420px] w-full flex-1 resize-y bg-transparent p-4 font-mono text-xs leading-relaxed text-ink placeholder:text-ink-dimmer/60 focus:outline-none selection:bg-brand-500/20"
      />

      {/* Status bar */}
      <div className="border-t border-line px-4 py-2.5 text-xs text-ink-dim flex items-center justify-between">
        <span>
          {diff ? `${diff.split("\n").length} lines` : "waiting for input"}
        </span>
        {diff && (
          <span className="text-[10px] text-ink-dimmer font-mono">
            {diff.split("\n").filter(l => l.startsWith("+") && !l.startsWith("+++")).length} added ·{" "}
            {diff.split("\n").filter(l => l.startsWith("-") && !l.startsWith("---")).length} removed
          </span>
        )}
      </div>
    </section>
  );
}