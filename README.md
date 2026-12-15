# ⌨️ Commit Message Helper

A **developer tool that suggests a clear git commit message from the changes you've staged** — paste or upload a diff, get ranked Conventional Commits suggestions, copy one, done.

![banner](docs/assets/banner.svg)

[![Open Source](https://img.shields.io/badge/open%20source-MIT-green)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61dafb)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-7-646cff)](https://vite.dev)
[![Tests](https://img.shields.io/badge/tests-30%20passing-brightgreen)](#tests)
[![Built with Euron Code](https://img.shields.io/badge/built%20with-Euron%20Code-7c3aed)](https://euron.one/code-agent)
[![CLI](https://img.shields.io/badge/CLI-included-4f46e5)](#cli)

---

## What it does

- ⌨️ **Web app + CLI** — same suggestion engine, use whichever fits your workflow
- 🧠 **Smart suggestions** — parses your staged diff and ranks Conventional Commits messages (best guess first, with alternatives)
- 📊 **Change summary** — per-file additions/deletions, added/modified/deleted/renamed status, area grouping
- 🏷️ **Type & scope detection** — guesses `feat` / `fix` / `docs` / `test` / `chore` from the changed paths and suggests a scope from top-level directories
- 📋 **One-click copy** — copy any suggestion (subject or subject + body) to your clipboard
- 📁 **Paste or upload** — paste `git diff --staged` output or upload a `.diff` / `.patch` file
- 🔒 **Fully private** — everything runs in your browser; your diffs never leave the tab

## Screenshots

| Web app | Web app with suggestions |
| --- | --- |
| ![web](docs/assets/screenshots/01-web.png) | ![suggestions](docs/assets/screenshots/02-web-suggestions.png) |

| CLI |
| --- |
| ![cli](docs/assets/screenshots/03-cli.png) |

## CLI

The CLI ships in `cli/commit-helper.mjs` — run it directly, no build step:

```bash
node cli/commit-helper.mjs              # suggest from git diff --staged
node cli/commit-helper.mjs --all        # include unstaged changes
node cli/commit-helper.mjs --copy       # copy the best suggestion
node cli/commit-helper.mjs --apply      # git commit with it
node cli/commit-helper.mjs --json       # all suggestions as JSON
node cli/commit-helper.mjs -f my.diff   # read a diff from a file ("-" = stdin)
```

To install it globally:

```bash
npm link   # adds the `commit-helper` command
```

## Quickstart

```bash
npm install
npm run dev        # http://localhost:5173
```

## Workflow

```bash
git add -p                          # stage what you want
git diff --staged | pbcopy          # macOS (xclip / clip on Linux/Windows)
# paste into the app → copy the best suggestion → git commit -m "..."
```

## How the suggestions work

1. The diff is parsed into structured file changes (path, status, +/- counts).
2. The changed paths are classified: tests, docs, config, source; areas are grouped by top-level directory.
3. A commit type is guessed (`test` for test-only diffs, `docs` for markdown-only, `chore` for config-only, otherwise `feat`), a scope from the affected areas, and a subject from the file changes.
4. Ranked alternatives are offered when the guess is ambiguous, plus a terse one-liner for small changes.

The suggestion engine is **deterministic** — the same diff always produces the same messages, which keeps it fully testable.

## Tests

```bash
npm test    # 36 unit tests (vitest) — diff parsing, generator, CLI
```

Covers diff parsing (new/deleted/renamed files, binary files, non-diff input), path classification, type/scope guessing, subject building, body generation, and determinism.

## Built with [Euron Code](https://euron.one/code-agent)

[![Euron Code](https://img.shields.io/badge/Euron%20Code-code%20agent-7c3aed?style=for-the-badge)](https://euron.one/code-agent)

## License

[MIT](LICENSE)