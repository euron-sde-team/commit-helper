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
/** Directory area for grouping (first path segment, "root" for top-level files). */
export declare function areaOf(path: string): string;
export declare function isTestPath(path: string): boolean;
export declare function isDocPath(path: string): boolean;
export declare function isConfigPath(path: string): boolean;
/**
 * Parse a unified diff into a summary. Handles new/deleted/renamed files,
 * binary files (skipped), and plain paste of `git status`-style output
 * (falls back to an empty summary for unparseable input).
 */
export declare function parseDiff(diff: string): DiffSummary;
export declare function isEmptySummary(s: DiffSummary): boolean;
