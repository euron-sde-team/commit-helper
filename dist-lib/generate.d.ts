/**
 * Generates conventional-commit message suggestions from a parsed diff.
 * Deterministic: same input always yields the same output (testable, no network).
 */
import { type DiffSummary } from "./diff";
export interface Suggestion {
    /** full message: subject + optional body */
    message: string;
    /** the conventional-commit subject line */
    subject: string;
    /** one-line explanation of why this was suggested */
    rationale: string;
}
export type CommitType = "feat" | "fix" | "refactor" | "test" | "docs" | "chore" | "perf" | "style";
/** Guess the commit type from the changed files. */
export declare function guessType(s: DiffSummary): CommitType;
/** Human scope from the changed areas: "api", "ui", "api + ui". */
export declare function guessScope(s: DiffSummary): string | null;
/** Build the subject line for a given type. */
export declare function buildSubject(type: CommitType, s: DiffSummary): string;
/** Build an optional body listing notable changes. */
export declare function buildBody(s: DiffSummary): string;
/**
 * Produce ranked commit message suggestions (best first).
 * Always returns at least one suggestion for a non-empty diff.
 */
export declare function suggestCommitMessages(s: DiffSummary): Suggestion[];
