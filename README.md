<p align="center">
  <img src="docs/assets/banner.svg" alt="commit-helper: suggest a clear git commit message from your staged diff — web app + CLI" width="100%">
</p>

<p align="center">
  <h1>⌨️ Commit Message Helper</h1>
</p>

<p align="center">
  <img alt="Open source" src="https://img.shields.io/badge/open_source-%E2%9D%A4-0891b2?style=flat">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-0e7490?style=flat"></a>
  <img alt="React" src="https://img.shields.io/badge/React-19-61dafb?style=flat&logo=react&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-18+-339933?style=flat&logo=nodedotjs&logoColor=white">
  <img alt="Tests" src="https://img.shields.io/badge/tests-36_passing-34d399?style=flat">
  <br>
  <a href="https://github.com/euron-sde-team/commit-helper/stargazers"><img alt="Star this repo" src="https://img.shields.io/github/stars/euron-sde-team/commit-helper?style=social&label=Star%20this%20repo"></a>
  <a href="https://github.com/euron-sde-team/commit-helper/issues"><img alt="Open issues" src="https://img.shields.io/github/issues/euron-sde-team/commit-helper?style=flat&color=0891b2"></a>
  <a href="https://github.com/euron-sde-team/commit-helper/pulls"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-34d399?style=flat"></a>
  <a href="https://euron.one/code-agent"><img alt="Built with Euron Code" src="https://img.shields.io/badge/built_with-Euron_Code-6d28d9?style=flat"></a>
</p>

<p align="center">
  <b><a href="#-quickstart">Quickstart</a></b> ·
  <b><a href="#-what-it-does">What it does</a></b> ·
  <b><a href="#-cli">CLI</a></b> ·
  <b><a href="#%EF%B8%8F-screenshots">Screenshots</a></b> ·
  <b><a href="#-tests">Tests</a></b> ·
  <b><a href="#-architecture">Architecture</a></b>
</p>

**commit-helper** is a developer tool that suggests a clear git commit message
from the changes you've staged — paste or upload a diff, get ranked
Conventional Commits suggestions, copy one, done. It ships as a web app and a
CLI driven by the same deterministic suggestion engine; everything runs
offline, so your diffs never leave your machine.

## ⚡ Quickstart

```bash
git clone https://github.com/euron-sde-team/commit-helper.git
cd commit-helper
npm install
npm run dev        # http://localhost:5173
```

Typical workflow:

```bash
git add -p                          # stage what you want
git diff --staged | pbcopy          # macOS (xclip / clip on Linux/Windows)
# paste into the app → copy the best suggestion → git commit -m "..."
```

## ✨ What it does

- ⌨️ **Web app + CLI** — same suggestion engine, use whichever fits your workflow
- 🧠 **Smart suggestions** — parses your staged diff and ranks Conventional Commits messages (best guess first, with alternatives)
- 📊 **Change summary** — per-file additions/deletions, added/modified/deleted/renamed status, area grouping
- 🏷️ **Type & scope detection** — guesses `feat` / `fix` / `docs` / `test` / `chore` from the changed paths and suggests a scope from top-level directories
- 📋 **One-click copy** — copy any suggestion (subject or subject + body) to your clipboard
- 📁 **Paste or upload** — paste `git diff --staged` output or upload a `.diff` / `.patch` file
- 🔒 **Fully private** — everything runs in your browser; your diffs never leave the tab

## ⌨️ CLI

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

## 🖼️ Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/01-web.png" alt="Web app empty state"><br><sub><b>Web app.</b> Paste a staged diff or load the sample — the empty state before analysis.</sub></td>
    <td width="50%"><img src="docs/assets/screenshots/02-web-suggestions.png" alt="Web app with suggestions"><br><sub><b>Suggestions.</b> Ranked Conventional Commits messages with a per-file change summary and one-click copy.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/03-cli.png" alt="CLI in the terminal"><br><sub><b>CLI.</b> <code>commit-helper</code> reads <code>git diff --staged</code> and prints the best suggestion right in your terminal.</sub></td>
  </tr>
</table>

## 🔁 How the suggestions work

1. The diff is parsed into structured file changes (path, status, +/- counts).
2. The changed paths are classified: tests, docs, config, source; areas are grouped by top-level directory.
3. A commit type is guessed (`test` for test-only diffs, `docs` for markdown-only, `chore` for config-only, otherwise `feat`), a scope from the affected areas, and a subject from the file changes.
4. Ranked alternatives are offered when the guess is ambiguous, plus a terse one-liner for small changes.

The suggestion engine is **deterministic** — the same diff always produces the
same messages, which keeps it fully testable.

## 🧪 Tests

```bash
npm test    # 36 unit tests (vitest) — diff parsing, generator, CLI
```

Covers diff parsing (new/deleted/renamed files, binary files, non-diff input),
path classification, type/scope guessing, subject building, body generation,
and determinism.

## 🏗️ Architecture

Both the web app and the CLI run the same deterministic suggestion engine: a
unified diff is parsed into a per-file summary (`src/lib/diff.ts`), then
classified and turned into ranked conventional-commit suggestions
(`src/lib/generate.ts`) — type guessing from paths, a scope from changed
directories, a ≤72-char subject, and an optional body. The CLI
(`cli/commit-helper.mjs`) mirrors the engine inline so it works with zero build
step. Everything is offline and reproducible: same diff in, same suggestions out.

Full architecture document → [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

### Design decisions

- **Deterministic engine** — same diff in, same suggestions out. No randomness, no ML model; the engine is pure logic over the parsed diff. Makes testing trivial and output reproducible.
- **Shared engine, two interfaces** — the web app (React) and CLI (`cli/commit-helper.mjs`) run the same suggestion logic. The CLI mirrors the engine inline (no build step) so it works with `node cli/commit-helper.mjs` alone.
- **100% offline** — everything runs in your browser or terminal; diffs never leave your machine. No API calls, no telemetry, no network.
- **Conventional Commits by default** — suggestions are ranked by confidence, with type (`feat`/`fix`/`docs`/`test`/`chore`) and scope (top-level directory) guessed from the changed paths.

<h3 align="center">Built with Euron Code</h3>

<p align="center">This repository was built with <b><a href="https://euron.one/code-agent">Euron Code</a></b>, the terminal coding agent for Euron students — from the people who build these platforms. If you like how this repository is built, come and see what we build with it.</p>

<p align="center">
  <a href="https://euron.one"><img src="https://img.shields.io/badge/Euron-learn_with_industry_experts-6d28d9?style=flat" alt="Euron"></a>
  <a href="https://www.instagram.com/euron_official"><img src="https://img.shields.io/badge/Instagram-E4405F?style=flat-square&logo=instagram&logoColor=white" alt="Instagram"></a>
  <a href="https://www.linkedin.com/company/euronone/posts/"><img src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white" alt="LinkedIn"></a>
  <a href="https://x.com/euron712"><img src="https://img.shields.io/badge/X-000000?style=flat-square&logo=x&logoColor=white" alt="X"></a>
  <a href="https://www.youtube.com/@Euron-official"><img src="https://img.shields.io/badge/YouTube-FF0000?style=flat-square&logo=youtube&logoColor=white" alt="YouTube"></a>
</p>

---

## 📚 Table of contents

- [Quickstart](#-quickstart)
- [What it does](#-what-it-does)
- [CLI](#-cli)
- [Screenshots](#️-screenshots)
- [How the suggestions work](#-how-the-suggestions-work)
- [Tests](#-tests)
- [Architecture](docs/ARCHITECTURE.md)
- [Contributing](#-contributing)
- [License](#-license)

## 🤝 Contributing

Issues and pull requests are welcome. Please run `npm test` before opening a
PR — the suite must stay green (it runs fully offline, no network needed).

## 📄 License

[MIT](LICENSE) © ENGAGESPHERE TECHNOLOGY PRIVATE LIMITED