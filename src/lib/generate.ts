/**
 * Generates conventional-commit message suggestions from a parsed diff.
 * Deterministic: same input always yields the same output (testable, no network).
 */
import { type DiffSummary, type FileChange, isConfigPath, isDocPath, isTestPath } from "./diff";

export interface Suggestion {
  /** full message: subject + optional body */
  message: string;
  /** the conventional-commit subject line */
  subject: string;
  /** one-line explanation of why this was suggested */
  rationale: string;
}

export type CommitType = "feat" | "fix" | "refactor" | "test" | "docs" | "chore" | "perf" | "style";

const TYPE_INFO: Record<CommitType, string> = {
  feat: "a new feature",
  fix: "a bug fix",
  refactor: "a code restructure with no behaviour change",
  test: "test coverage",
  docs: "documentation",
  chore: "tooling and maintenance",
  perf: "a performance improvement",
  style: "formatting and styling",
};

/** Guess the commit type from the changed files. */
export function guessType(s: DiffSummary): CommitType {
  if (s.testsOnly) return "test";
  if (s.docsOnly && s.files.every((f) => isDocPath(f.path))) return "docs";
  const nonTest = s.files.filter((f) => !isTestPath(f.path));
  if (nonTest.length === 0) return "test";
  if (nonTest.every((f) => isDocPath(f.path))) return "docs";
  if (nonTest.every((f) => isConfigPath(f.path))) return "chore";
  const paths = nonTest.map((f) => f.path.toLowerCase());
  if (paths.some((p) => /migrat|schema|seed/.test(p))) return "feat";
  if (paths.some((p) => /(hotfix|patch|bugfix)\//.test(p))) return "fix";
  return "feat"; // default: new work
}

/** Human scope from the changed areas: "api", "ui", "api + ui". */
export function guessScope(s: DiffSummary): string | null {
  const areas = s.areas.filter((a) => a !== "root");
  if (areas.length === 0) return null;
  return areas.slice(0, 2).join(" + ");
}

const MAX_SUBJECT = 72;

function truncate(s: string, max = MAX_SUBJECT): string {
  const t = s.trim();
  return t.length <= max ? t : t.slice(0, max - 1).trimEnd() + "…";
}

function joinVerbs(pastTense: string[]): string {
  if (pastTense.length === 1) return pastTense[0];
  if (pastTense.length === 2) return `${pastTense[0]} and ${pastTense[1]}`;
  return `${pastTense.slice(0, -1).join(", ")}, and ${pastTense[pastTense.length - 1]}`;
}

function describeFile(f: FileChange): string {
  const name = f.path.split("/").pop() ?? f.path;
  switch (f.status) {
    case "added":
      return `add ${name}`;
    case "deleted":
      return `remove ${name}`;
    case "renamed":
      return `rename to ${name}`;
    default:
      return `update ${name}`;
  }
}

/** Build the subject line for a given type. */
export function buildSubject(type: CommitType, s: DiffSummary): string {
  const scope = guessScope(s);
  const prefix = scope ? `${type}(${scope}): ` : `${type}: `;

  let core: string;
  if (s.files.length === 1) {
    core = describeFile(s.files[0]);
  } else if (s.testsOnly) {
    core = `cover ${s.files.length} module${s.files.length > 1 ? "s" : ""}`;
  } else if (s.docsOnly) {
    core = "update documentation";
  } else if (s.areas.length > 1) {
    core = `update ${s.areas.slice(0, 2).join(" and ")} (${s.files.length} files)`;
  } else {
    const area = s.areas[0] ?? "codebase";
    core = `update ${area} (${s.files.length} files)`;
  }
  return truncate(prefix + core);
}

/** Build an optional body listing notable changes. */
export function buildBody(s: DiffSummary): string {
  if (s.files.length <= 1) return "";
  const stat = `+${s.totalAdditions}/-${s.totalDeletions} across ${s.files.length} files`;
  const notable = s.files
    .filter((f) => f.additions + f.deletions >= 10 || f.status !== "modified")
    .slice(0, 8)
    .map((f) => `- ${f.path} (+${f.additions}/-${f.deletions})`);
  return notable.length > 0 ? [stat, ...notable].join("\n") : stat;
}

/**
 * Produce ranked commit message suggestions (best first).
 * Always returns at least one suggestion for a non-empty diff.
 */
export function suggestCommitMessages(s: DiffSummary): Suggestion[] {
  if (s.files.length === 0) return [];
  const primary = guessType(s);
  const subject = buildSubject(primary, s);
  const body = buildBody(s);
  const out: Suggestion[] = [
    {
      message: body ? `${subject}\n\n${body}` : subject,
      subject,
      rationale: `Guessed ${primary} — ${TYPE_INFO[primary]} based on the changed files.`,
    },
  ];

  // Alternatives when the guess is ambiguous.
  const alternatives: CommitType[] = [];
  if (primary === "feat") alternatives.push("fix", "refactor", "chore");
  else if (primary === "chore") alternatives.push("feat", "refactor");
  else alternatives.push(primary === "fix" ? "feat" : "fix");

  for (const alt of alternatives.slice(0, 2)) {
    if (alt === primary) continue;
    const altSubject = buildSubject(alt, s);
    if (out.some((o) => o.subject === altSubject)) continue;
    out.push({
      message: altSubject,
      subject: altSubject,
      rationale: `Alternative: treat this as ${TYPE_INFO[alt]}.`,
    });
  }

  // A terse one-liner option.
  const terse = truncate(`${primary}: ${joinVerbs(s.files.slice(0, 3).map(describeFile))}`);
  if (!out.some((o) => o.subject === terse)) {
    out.push({
      message: terse,
      subject: terse,
      rationale: "Short single-line option for small changes.",
    });
  }
  return out;
}