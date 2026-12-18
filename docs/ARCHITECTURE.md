# Architecture

## Overview

commit-helper suggests conventional-commit messages from a git diff. It ships in two forms — a React 19 + Vite + TypeScript web app and a standalone CLI (`cli/commit-helper.mjs`) — both driven by the same deterministic suggestion engine: parse the diff, classify the changed files, and generate ranked subject/body candidates. There is no server, no network call, and no model: the same input always yields the same output, which is what makes the whole pipeline unit-testable.

## Component diagram

```mermaid
flowchart LR
  subgraph Web ["Web app (browser)"]
    Paste["paste / staged diff"] --> Parse
    Parse["parseDiff (src/lib/diff.ts)"] --> Gen["suggestCommitMessages (src/lib/generate.ts)"]
    Gen --> UI["SuggestionList / DiffPanel / FileList"]
  end
  subgraph CLI ["CLI (Node, no build step)"]
    Git["git diff --staged / -f file / stdin"] --> ParseC["inline parseDiff + suggest"]
    ParseC --> Out["best message, --copy / --apply / --json"]
  end
  Parse -.-> Tests["vitest suites (36 tests)"]
  Gen -.-> Tests
```

## Module map

| File | Responsibility |
| --- | --- |
| `src/lib/diff.ts` | Parses unified diffs (`diff --git` headers, `new file mode`, `deleted file mode`, renames) into a `DiffSummary`: per-file status, additions/deletions, top-level directory areas, `testsOnly` / `docsOnly` flags; path classifiers `isTestPath`, `isDocPath`, `isConfigPath` |
| `src/lib/generate.ts` | Builds ranked `Suggestion`s from a summary: `guessType` (feat/fix/refactor/test/docs/chore/perf/style), `guessScope` from changed areas, `buildSubject` (≤72 chars, truncated with `…`), `buildBody` (stat line + up to 8 notable files), and alternative-type + terse one-liner options |
| `src/App.tsx` | Web shell: diff input, wiring parse → suggest → render |
| `src/components/DiffPanel.tsx` | Diff text input area |
| `src/components/FileList.tsx` | Per-file change list (status, +/− counts) |
| `src/components/SuggestionList.tsx` | Ranked suggestion cards with rationale and copy |
| `cli/commit-helper.mjs` | Zero-build Node CLI: mirrors the engine inline, runs `git diff --staged` (or `git diff HEAD` with `-a`, or `-f PATH`/stdin), supports `-c/--copy` (platform clipboard), `-p/--apply` (`git commit -m`), `-j/--json` |
| `src/lib/diff.test.ts`, `src/lib/generate.test.ts`, `src/lib/cli.test.ts` | vitest suites for parser, generator, and CLI behaviour |

## Key design decisions

- **Deterministic rule engine, no LLM/network.** Type guessing is pure path heuristics (`generate.ts:30`), so suggestions are reproducible, instant, and testable offline; every suggestion carries a `rationale` explaining the guess.
- **One engine, two surfaces.** The CLI (`cli/commit-helper.mjs`) inlines a mirror of the engine rather than importing the TS sources, so `npx` usage works with zero build step; the web app uses the typed `src/lib` modules.
- **Conventional-commit format with a hard subject cap.** Subjects truncate at 72 characters with an ellipsis (`generate.ts:50`); bodies are only generated for multi-file diffs and list the most significant files.
- **Ranked alternatives for ambiguous diffs.** When the primary type is a guess (`feat` by default), up to two alternative-type suggestions and one terse one-liner are appended (`suggestCommitMessages`).
- **Graceful degradation on bad input.** Unparseable pastes fall back to an empty summary (`diff.ts:64`); the CLI exits with a clear message when there are no staged changes.

## Testing strategy

vitest (`npm test`), 36 tests across three suites: `diff.test.ts` (13 — header parsing, new/deleted/renamed files, binary and non-diff input, path classification), `generate.test.ts` (17 — type/scope guessing, subject building, body generation, determinism), `cli.test.ts` (6 — CLI argument handling and output). Linting via oxlint (`npm run lint`).
