import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import process from "node:process";

const CLI = new URL("../../cli/commit-helper.mjs", import.meta.url).pathname;

function run(diff: string, ...args: string[]): { stdout: string; stderr: string; exit: number } {
  const tmp = mkdtempSync(join(tmpdir(), "cmh-"));
  const f = join(tmp, "changes.diff");
  writeFileSync(f, diff, "utf8");
  let exit = 0, stdout = "", stderr = "";
  try {
    stdout = execFileSync(process.execPath, [CLI, "-f", f, ...args], {
      encoding: "utf8", env: { ...process.env, NODE_NO_WARNINGS: "1" },
    });
    exit = 0;
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; status?: number };
    stdout = (e.stdout ?? "").toString();
    stderr = (e.stderr ?? "").toString();
    exit = e.status ?? 1;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  return { stdout: stdout.trim(), stderr: stderr.trim(), exit };
}

const DIFF = `diff --git a/src/auth/login.ts b/src/auth/login.ts
--- a/src/auth/login.ts
+++ b/src/auth/login.ts
@@ -1 +1,2 @@
+const x = 1;
`;

describe("CLI", () => {
  it("suggests a message from a diff file", () => {
    const { stdout } = run(DIFF);
    expect(stdout).toMatch(/^feat\(src\): /);
  });

  it("outputs JSON with --json", () => {
    const { stdout } = run(DIFF, "--json");
    const parsed = JSON.parse(stdout);
    expect(parsed.summary.files).toBe(1);
    expect(parsed.suggestions.length).toBeGreaterThanOrEqual(1);
  });

  it("exits with error on non-diff content", () => {
    const { exit } = run("random text");
    expect(exit).toBe(1);
  });

  it("exits with error on empty diff", () => {
    const { exit } = run("");
    expect(exit).toBe(1);
  });

  it("detects docs-only diffs", () => {
    const d = `diff --git a/README.md b/README.md\n--- a/README.md\n+++ b/README.md\n@@ -1 +1 @@\n+# hi`;
    const { stdout } = run(d);
    expect(stdout).toMatch(/^docs: /);
  });

  it("shows help with --help", () => {
    const { stdout } = run("", "--help");
    expect(stdout).toMatch(/commit-helper/);
  });
});