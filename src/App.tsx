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
    <div className="min-h-screen">
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 font-mono text-lg font-bold">
              ⌘
            </div>
            <div>
              <h1 className="text-lg font-semibold">Commit Message Helper</h1>
              <p className="text-xs text-ink-dim">
                Suggests a clear git commit message from the changes you've staged
              </p>
            </div>
          </div>
          <span className="rounded-full border border-line px-3 py-1 text-xs text-ink-dim">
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
            <div className="rounded-xl border border-line bg-panel p-5 text-sm text-ink-dim">
              No diff headers found. Paste the output of{" "}
              <code className="rounded bg-panel-2 px-1.5 py-0.5 font-mono text-xs">git diff --staged</code>{" "}
              (or{" "}
              <code className="rounded bg-panel-2 px-1.5 py-0.5 font-mono text-xs">git diff</code>),
              starting with a{" "}
              <code className="rounded bg-panel-2 px-1.5 py-0.5 font-mono text-xs">diff --git</code>{" "}
              line.
            </div>
          )}

          {summary && !empty && (
            <>
              <FileList summary={summary} />
              <SuggestionList suggestions={suggestions} copied={copied} onCopy={copy} />
            </>
          )}

          {!summary && (
            <div className="rounded-xl border border-dashed border-line bg-panel/50 p-6 text-center text-sm text-ink-dim">
              <p className="mb-1 font-medium text-ink">How to get your staged diff</p>
              <pre className="mt-3 rounded-lg bg-panel-2 p-3 text-left font-mono text-xs text-ink-dim">
{`git add -p        # stage what you want
git diff --staged | pbcopy
# then paste it on the left`}
              </pre>
              <p className="mt-3 text-xs">
                Or try the <button onClick={() => setDiff(SAMPLE_DIFF)} className="text-brand-400 underline">sample diff</button>.
              </p>
            </div>
          )}
        </aside>
      </main>

      <footer className="border-t border-line py-6 text-center text-xs text-ink-dim">
        Built with <a href="https://euron.one/code-agent" className="text-brand-400 hover:underline">Euron Code</a> · your diffs never leave this tab
      </footer>
    </div>
  );
}

export default App;