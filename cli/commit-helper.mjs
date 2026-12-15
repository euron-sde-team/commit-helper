#!/usr/bin/env node
/**
 * commit-helper — suggest a git commit message from your staged changes.
 *
 * Usage:
 *   commit-helper [options]
 *
 * Options:
 *   -a, --all        include unstaged changes (default: staged only)
 *   -f, --file PATH  read diff from a file ("-" for stdin)
 *   -c, --copy       copy the best suggestion to the clipboard
 *   -p, --apply      commit with it (git commit -m)
 *   -j, --json       print all suggestions as JSON
 *   -h, --help       show this help
 *
 * Examples:
 *   commit-helper
 *   git add -p && commit-helper --copy
 *   commit-helper -f changes.diff --json
 *
 * Part of euron-commit-helper — same engine as the web app, bundled here
 * for zero-copy, zero-build usage.
 */
import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";

// ─── inline DiffEngine (mirrors lib/diff.ts + lib/generate.ts) ─────────────

function parseDiff(diff) {
  const HEADER = /^diff --git a\/(.+?) b\/(.+)$/;
  const NEW_FILE = /^new file mode/;
  const DEL_FILE = /^deleted file mode/;
  const RENAME = /^rename from (.+)$/;
  const RENAME_TO = /^rename to (.+)$/;
  const lines = diff.split(/\r?\n/);
  const files = [];
  let current = null;
  for (const line of lines) {
    const header = HEADER.exec(line);
    if (header) {
      const [, a, b] = header;
      current = { path: b === "/dev/null" ? a : b, oldPath: a === "/dev/null" ? void 0 : a, status: "modified", additions: 0, deletions: 0 };
      files.push(current);
      continue;
    }
    if (!current) continue;
    if (NEW_FILE.test(line)) current.status = "added";
    else if (DEL_FILE.test(line)) current.status = "deleted";
    else if (RENAME.test(line)) current.oldPath = RENAME.exec(line)[1];
    else if (RENAME_TO.test(line)) { current.status = "renamed"; current.path = RENAME_TO.exec(line)[1]; }
    else if (line.startsWith("+") && !line.startsWith("+++")) current.additions++;
    else if (line.startsWith("-") && !line.startsWith("---")) current.deletions++;
  }
  const totalAdditions = files.reduce((n, f) => n + f.additions, 0);
  const totalDeletions = files.reduce((n, f) => n + f.deletions, 0);
  const areas = [...new Set(files.map((f) => { const p = f.path.split("/"); return p.length > 1 ? p[0] : "root"; }))];
  return { files, totalAdditions, totalDeletions, areas };
}

const MAX_SUBJECT = 72;
function truncate(s, max = MAX_SUBJECT) { const t = s.trim(); return t.length <= max ? t : t.slice(0, max - 1).trimEnd() + "…"; }
function describeFile(f) {
  const name = f.path.split("/").pop() ?? f.path;
  if (f.status === "added") return `add ${name}`;
  if (f.status === "deleted") return `remove ${name}`;
  if (f.status === "renamed") return `rename to ${name}`;
  return `update ${name}`;
}

function guessType(s) {
  const isTest = (p) => /(^|\/)(test|tests|__tests__|spec)\//i.test(p) || /\.(test|spec)\.[jt]sx?$/i.test(p) || /_test\.(go|py|rb)$/.test(p);
  const isDoc = (p) => /\.(md|mdx|txt|rst|adoc)$/i.test(p) || /^(docs?|examples?)\//i.test(p);
  const isCfg = (p) => /\.(json|ya?ml|toml|ini|editorconfig|lock|env|svg)$/i.test(p) || /^(package(-lock)?\.json|Makefile|Dockerfile|docker-compose\.ya?ml)$/.test(p.split("/").pop() ?? "");
  const nonTest = s.files.filter((f) => !isTest(f.path));
  if (nonTest.length === 0) return "test";
  if (nonTest.every((f) => isDoc(f.path))) return "docs";
  if (nonTest.every((f) => isCfg(f.path))) return "chore";
  return "feat";
}

function suggest(b) {
  const suggestions = [];
  const type = guessType(b);
  const scope = b.areas.length > 1 ? `${b.areas[0]} + ${b.areas[1]}` : b.areas[0];
  const prefix = b.areas[0] && b.areas[0] !== "root" ? `${type}(${scope}): ` : `${type}: `;
  let core;
  if (b.files.length === 1) core = describeFile(b.files[0]);
  else if (b.areas.length > 1) core = `update ${b.areas.slice(0, 2).join(" and ")} (${b.files.length} files)`;
  else core = `update ${b.areas[0] ?? "codebase"} (${b.files.length} files)`;
  const subject = truncate(prefix + core);
  let body = "";
  if (b.files.length > 1) {
    const stat = `+${b.totalAdditions}/-${b.totalDeletions} across ${b.files.length} files`;
    const notable = b.files.filter((f) => f.additions + f.deletions >= 10 || f.status !== "modified").slice(0, 8).map((f) => `- ${f.path} (+${f.additions}/-${f.deletions})`);
    body = notable.length > 0 ? [stat, ...notable].join("\n") : stat;
  }
  suggestions.push({ message: body ? `${subject}\n\n${body}` : subject, subject, rationale: `Guessed ${type}.` });
  // terse option
  const terse = truncate(`${type}: ${b.files.slice(0, 3).map(describeFile).join(" and ")}`);
  if (!suggestions.some((o) => o.subject === terse)) suggestions.push({ message: terse, subject: terse, rationale: "Short single-line option." });
  return suggestions;
}

// ─── CLI plumbing ─────────────────────────────────────────────────────────

const HELP = `commit-helper — suggest a git commit message from staged changes

Usage:
  commit-helper [options]

Options:
  -a, --all        include unstaged changes (default: staged only)
  -f, --file PATH  read the diff from a file ("-" for stdin)
  -c, --copy       copy the best suggestion to the clipboard
  -p, --apply      commit with the best suggestion (git commit -m)
  -j, --json       print all suggestions as JSON
  -h, --help       show this help

Examples:
  commit-helper
  git add -p && commit-helper --copy
  commit-helper -f changes.diff --json
`;

function parseArgs(argv) {
  const opts = { all: false, file: null, copy: false, apply: false, json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") opts.help = true;
    else if (a === "-a" || a === "--all") opts.all = true;
    else if (a === "-c" || a === "--copy") opts.copy = true;
    else if (a === "-p" || a === "--apply") opts.apply = true;
    else if (a === "-j" || a === "--json") opts.json = true;
    else if (a === "-f" || a === "--file") opts.file = argv[++i] ?? null;
    else { console.error(`unknown option: ${a}\n`); opts.help = true; }
  }
  return opts;
}

function getDiff(opts) {
  if (opts.file) return opts.file === "-" ? readFileSync(0, "utf8") : readFileSync(opts.file, "utf8");
  const args = opts.all ? ["diff", "HEAD"] : ["diff", "--staged"];
  try { return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }); }
  catch (err) { console.error(`could not run git ${args.join(" ")}: ${err.message}`); process.exit(1); }
}

function copyToClipboard(text) {
  const candidates = process.platform === "darwin" ? [["pbcopy", []]] : process.platform === "win32" ? [["clip", []]] : [["wl-copy", []], ["xclip", ["-selection", "clipboard"]], ["xsel", ["--clipboard", "--input"]]];
  for (const [bin, args] of candidates) {
    try { const c = spawn(bin, args, { stdio: ["pipe", "ignore", "ignore"] }); c.on("error", () => {}); c.stdin.write(text); c.stdin.end(); return true; } catch { /* next */ }
  }
  return false;
}

function run() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) { console.log(HELP); return; }
  const diff = getDiff(opts);
  const summary = parseDiff(diff);
  if (summary.files.length === 0) { console.error(opts.file ? "no diff headers found in the input" : "no staged changes — run git add first"); process.exit(1); }
  const suggestions = suggest(summary);
  const best = suggestions[0];
  if (opts.json) { console.log(JSON.stringify({ summary: { files: summary.files.length, additions: summary.totalAdditions, deletions: summary.totalDeletions }, suggestions }, null, 2)); return; }
  console.log(best.message);
  if (suggestions.length > 1) console.error(`  ${suggestions.length - 1} alternative(s) — use --json to see them`);
  if (opts.copy) console.error(copyToClipboard(best.message) ? "  ✓ copied to clipboard" : "  clipboard unavailable on this system");
  if (opts.apply) try { execFileSync("git", ["commit", "-m", best.message], { stdio: "inherit" }); } catch { process.exitCode = 1; }
}

run();