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
      className={`flex flex-col rounded-xl border bg-panel ${empty ? "border-amber-500/50" : "border-line"}`}
    >
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-sm font-semibold">Staged diff</h2>
        <div className="flex items-center gap-2">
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
            className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-dim transition hover:border-brand-500 hover:text-ink"
          >
            Upload .diff
          </button>
          <button
            onClick={onSample}
            className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-dim transition hover:border-brand-500 hover:text-ink"
          >
            Sample
          </button>
          <button
            onClick={onClear}
            disabled={!diff}
            className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-dim transition hover:border-red-500/60 hover:text-red-400 disabled:opacity-40"
          >
            Clear
          </button>
        </div>
      </div>

      <textarea
        value={diff}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        placeholder={`Paste your diff here…\n\ndiff --git a/src/app.ts b/src/app.ts\n--- a/src/app.ts\n+++ b/src/app.ts\n@@ -1 +1 @@\n-const x = 1;\n+const x = 2;`}
        className="min-h-[420px] w-full flex-1 resize-y bg-transparent p-4 font-mono text-xs leading-relaxed text-ink placeholder:text-ink-dim/50 focus:outline-none"
      />

      <div className="border-t border-line px-4 py-2 text-xs text-ink-dim">
        {diff ? `${diff.split("\n").length} lines` : "waiting for input"}
      </div>
    </section>
  );
}