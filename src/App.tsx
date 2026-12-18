import { useMemo, useState } from "react";
import { parseDiff, type DiffSummary } from "./lib/diff";
import { suggestCommitMessages, type Suggestion } from "./lib/generate";
import { DiffPanel } from "./components/DiffPanel";
import { SuggestionList } from "./components/SuggestionList";
import { FileList } from "./components/FileList";

const SAMPLE_DIFF = `diff --git a/src/auth/login.ts b/src/auth/login.ts
index 3f2a1b0..9c4d5e6 100644
--- a/src/auth/login.ts
+++ b/src/auth/login.ts
@@ -12,7 +12,12 @@ export async function login(email: string, password: string) {
   const res = await fetch("/api/login", {
     method: "POST",
     body: JSON.stringify({ email, password }),
   });
-  return res.json();
+  if (!res.ok) {
+    throw new AuthError("Invalid credentials", res.status);
+  }
+  const data = await res.json();
+  return saveSession(data.token);
 }
diff --git a/src/auth/errors.ts b/src/auth/errors.ts
new file mode 100644
index 0000000..7ab12cd
--- /dev/null
+++ b/src/auth/errors.ts
@@ -0,0 +1,6 @@
+export class AuthError extends Error {
+  constructor(message: string, public status: number) {
+    super(message);
+    this.name = "AuthError";
+  }
+}
diff --git a/test/auth.test.ts b/test/auth.test.ts
index 111aaaa..222bbbb 100644
--- a/test/auth.test.ts
+++ b/test/auth.test.ts
@@ -1,3 +1,9 @@
+it("throws AuthError on 401", async () => {
+  mockFetch(401);
+  await expect(login("a@b.c", "x")).rejects.toThrow(AuthError);
+});
`;

function App() {
  const [diff, setDiff] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const summary: DiffSummary | null = useMemo(
    () => (diff.trim() ? parseDiff(diff) : null),
    [diff],
  );
  const suggestions: Suggestion[] = useMemo(
    () => (summary && summary.files.length > 0 ? suggestCommitMessages(summary) : []),
    [summary],
  );

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable (insecure context) — ignore */
    }
  }

  const empty = summary !== null && summary.files.length === 0;

  return (
    <div className="min-h-screen bg-surface">
      {/* Header with glass effect */}
      <header className="glass sticky top-0 z-50 border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 font-mono text-lg font-bold text-white shadow-lg shadow-brand-500/20">
              ⌘
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">Commit Message Helper</h1>
              <p className="text-xs text-ink-dim">
                Suggests a clear git commit message from the changes you've staged
              </p>
            </div>
          </div>
          <span className="rounded-full border border-line bg-panel-2 px-3 py-1 text-xs text-ink-dim">
            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
            runs fully in your browser
          </span>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-6 py-8 lg:grid-cols-[1fr_380px]">
        <DiffPanel
          diff={diff}
          onChange={setDiff}
          onSample={() => setDiff(SAMPLE_DIFF)}
          onClear={() => setDiff("")}
          empty={empty}
        />

        <aside className="space-y-6">
          {empty && (
            <div className="card border-amber-500/40 bg-amber-500/5 p-5 text-sm text-amber-300">
              <p className="mb-1 font-medium text-amber-200">No diff headers found</p>
              <p className="text-amber-300/80 text-xs leading-relaxed">
                Paste the output of <code className="rounded bg-panel-3 px-1.5 py-0.5 font-mono text-[11px]">git diff --staged</code>{" "}
                (or <code className="rounded bg-panel-3 px-1.5 py-0.5 font-mono text-[11px]">git diff</code>),
                starting with a <code className="rounded bg-panel-3 px-1.5 py-0.5 font-mono text-[11px]">diff --git</code>{" "}
                line.
              </p>
            </div>
          )}

          {summary && !empty && (
            <>
              <FileList summary={summary} />
              <SuggestionList suggestions={suggestions} copied={copied} onCopy={copy} />
            </>
          )}

          {!summary && (
            <div className="rounded-xl border border-dashed border-line bg-panel/50 p-8 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-panel-3">
                <svg className="h-6 w-6 text-ink-dim" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-3-3v6m-7 4h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="mb-1 font-medium text-ink">How to get your staged diff</p>
              <pre className="mt-3 rounded-lg bg-panel-2 p-3 text-left font-mono text-xs text-ink-dim border border-line">
{`git add -p        # stage what you want
git diff --staged | pbcopy
# then paste it on the left`}
              </pre>
              <p className="mt-4 text-xs text-ink-dim">
                Or try the{" "}
                <button
                  onClick={() => setDiff(SAMPLE_DIFF)}
                  className="text-brand-400 hover:text-brand-300 underline underline-offset-2 transition-colors duration-200"
                >
                  sample diff
                </button>
                .
              </p>
            </div>
          )}
        </aside>
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-ink-dimmer">
        Built with{" "}
        <a href="https://euron.one/code-agent" className="text-brand-400 hover:text-brand-300 transition-colors duration-200">
          Euron Code
        </a>{" "}
        · your diffs never leave this tab
      </footer>
    </div>
  );
}

export default App;