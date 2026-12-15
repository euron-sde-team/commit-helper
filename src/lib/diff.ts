/**
 * Parses unified diffs (git diff / git diff --staged / gh pr diff format)
 * into a structured summary used to suggest commit messages.
 */

export interface FileChange {
  path: string;
  oldPath?: string;
  status: "added" | "modified" | "deleted" | "renamed";
  additions: number;
  deletions: number;
}

export interface DiffSummary {
  files: FileChange[];
  totalAdditions: number;
  totalDeletions: number;
  /** file paths grouped by top-level directory */
  areas: string[];
  /** true when every changed file is a test file */
  testsOnly: boolean;
  /** true when only docs/markdown/config-ish files changed */
  docsOnly: boolean;
}

const HEADER = /^diff --git a\/(.+?) b\/(.+)$/;
const NEW_FILE = /^new file mode/;
const DEL_FILE = /^deleted file mode/;
const RENAME = /^rename from (.+)$/;
const RENAME_TO = /^rename to (.+)$/;

/** Directory area for grouping (first path segment, "root" for top-level files). */
export function areaOf(path: string): string {
  const parts = path.split("/");
  return parts.length > 1 ? parts[0] : "root";
}

export function isTestPath(path: string): boolean {
  return (
    /(^|\/)(test|tests|__tests__|spec)\//i.test(path) ||
    /\.(test|spec)\.[jt]sx?$/i.test(path) ||
    /_test\.(go|py|rb)$/.test(path) ||
    /^tests?\//i.test(path)
  );
}

const DOC_EXT = /\.(md|mdx|txt|rst|adoc)$/i;
const DOC_PATH = /^(docs?|examples?)\//i;
const CONFIG_EXT = /\.(json|ya?ml|toml|ini|editorconfig|lock|env|svg)$/i;

export function isDocPath(path: string): boolean {
  return DOC_EXT.test(path) || DOC_PATH.test(path);
}

export function isConfigPath(path: string): boolean {
  return CONFIG_EXT.test(path) || /^(package(-lock)?\.json|Makefile|Dockerfile|docker-compose\.ya?ml)$/.test(path.split("/").pop() ?? "");
}

/**
 * Parse a unified diff into a summary. Handles new/deleted/renamed files,
 * binary files (skipped), and plain paste of `git status`-style output
 * (falls back to an empty summary for unparseable input).
 */
export function parseDiff(diff: string): DiffSummary {
  const lines = diff.split(/\r?\n/);
  const files: FileChange[] = [];
  let current: FileChange | null = null;

  for (const line of lines) {
    const header = HEADER.exec(line);
    if (header) {
      const [, a, b] = header;
      current = {
        path: b === "/dev/null" ? a : b,
        oldPath: a === "/dev/null" ? undefined : a,
        status: "modified",
        additions: 0,
        deletions: 0,
      };
      files.push(current);
      continue;
    }
    if (!current) continue;
    if (NEW_FILE.test(line)) current.status = "added";
    else if (DEL_FILE.test(line)) current.status = "deleted";
    else if (RENAME.test(line)) current.oldPath = RENAME.exec(line)![1];
    else if (RENAME_TO.test(line)) {
      current.status = "renamed";
      current.path = RENAME_TO.exec(line)![1];
    } else if (line.startsWith("+") && !line.startsWith("+++")) current.additions++;
    else if (line.startsWith("-") && !line.startsWith("---")) current.deletions++;
  }

  const totalAdditions = files.reduce((n, f) => n + f.additions, 0);
  const totalDeletions = files.reduce((n, f) => n + f.deletions, 0);
  const areas = [...new Set(files.map((f) => areaOf(f.path)))];
  const testsOnly = files.length > 0 && files.every((f) => isTestPath(f.path));
  const docsOnly =
    files.length > 0 && files.every((f) => isDocPath(f.path) || isConfigPath(f.path));

  return { files, totalAdditions, totalDeletions, areas, testsOnly, docsOnly };
}

export function isEmptySummary(s: DiffSummary): boolean {
  return s.files.length === 0;
}