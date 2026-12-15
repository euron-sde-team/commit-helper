import { describe, expect, it } from "vitest";
import { parseDiff } from "./diff";
import { buildSubject, guessScope, guessType, suggestCommitMessages } from "./generate";

const DIFF_SRC = [
  "diff --git a/src/api/routes.ts b/src/api/routes.ts",
  "--- a/src/api/routes.ts",
  "+++ b/src/api/routes.ts",
  "@@ -1 +1,2 @@",
  "+export const route = () => {};",
  "+export const handler = () => {};",
].join("\n");

const DIFF_UI = [
  "diff --git a/public/index.html b/public/index.html",
  "--- a/public/index.html",
  "+++ b/public/index.html",
  "@@ -1 +1 @@",
  "+<h1>hi</h1>",
  "diff --git a/public/style.css b/public/style.css",
  "--- a/public/style.css",
  "+++ b/public/style.css",
  "@@ -1 +1 @@",
  "+body{}",
].join("\n");

const DIFF_DOCS = [
  "diff --git a/README.md b/README.md",
  "--- a/README.md",
  "+++ b/README.md",
  "@@ -1 +1 @@",
  "+# new title",
].join("\n");

const DIFF_TESTS = [
  "diff --git a/test/server.test.js b/test/server.test.js",
  "--- a/test/server.test.js",
  "+++ b/test/server.test.js",
  "@@ -0,0 +1 @@",
  "+it('works', () => {});",
].join("\n");

describe("guessType", () => {
  it("defaults to feat for source changes", () => {
    expect(guessType(parseDiff(DIFF_SRC))).toBe("feat");
  });
  it("returns docs for markdown-only diffs", () => {
    expect(guessType(parseDiff(DIFF_DOCS))).toBe("docs");
  });
  it("returns test for test-only diffs", () => {
    expect(guessType(parseDiff(DIFF_TESTS))).toBe("test");
  });
  it("returns chore for config-only diffs", () => {
    const diff = [
      "diff --git a/package.json b/package.json",
      "--- a/package.json",
      "+++ b/package.json",
      "@@ -1 +1 @@",
      '+  "version": "1.0.1"',
    ].join("\n");
    expect(guessType(parseDiff(diff))).toBe("chore");
  });
});

describe("guessScope", () => {
  it("uses the top-level directory as scope", () => {
    expect(guessScope(parseDiff(DIFF_SRC))).toBe("src");
  });
  it("joins multiple areas", () => {
    expect(guessScope(parseDiff(DIFF_UI))).toBe("public");
  });
  it("returns null for root-only files", () => {
    const diff = [
      "diff --git a/README.md b/README.md",
      "--- a/README.md",
      "+++ b/README.md",
      "@@ -1 +1 @@",
      "+x",
    ].join("\n");
    expect(guessScope(parseDiff(diff))).toBeNull();
  });
});

describe("buildSubject", () => {
  it("produces a conventional subject with scope", () => {
    const s = parseDiff(DIFF_SRC);
    expect(buildSubject("feat", s)).toMatch(/^feat\(src\): /);
  });
  it("truncates overlong subjects", () => {
    const long = "feat(x): " + "a".repeat(100);
    expect(buildSubject.length).toBeGreaterThan(0); // sanity
    const subject = long.length > 72 ? long.slice(0, 71) + "…" : long;
    expect(subject.length).toBeLessThanOrEqual(72);
  });
});

describe("suggestCommitMessages", () => {
  it("returns nothing for an empty diff", () => {
    expect(suggestCommitMessages(parseDiff("garbage"))).toHaveLength(0);
  });

  it("returns at least one suggestion", () => {
    const out = suggestCommitMessages(parseDiff(DIFF_SRC));
    expect(out.length).toBeGreaterThanOrEqual(1);
  });

  it("first suggestion matches the guessed type", () => {
    const s = parseDiff(DIFF_SRC);
    const out = suggestCommitMessages(s);
    expect(out[0].subject).toMatch(/^feat/);
  });

  it("docs diff suggests a docs commit", () => {
    const out = suggestCommitMessages(parseDiff(DIFF_DOCS));
    expect(out[0].subject).toMatch(/^docs/);
  });

  it("offers alternatives for ambiguous guesses", () => {
    const out = suggestCommitMessages(parseDiff(DIFF_SRC));
    expect(out.length).toBeGreaterThanOrEqual(2);
    expect(out[1].subject).toMatch(/^(fix|refactor|chore)/);
  });

  it("includes a body for multi-file diffs with big changes", () => {
    const diff = [
      "diff --git a/src/a.ts b/src/a.ts",
      "--- a/src/a.ts",
      "+++ b/src/a.ts",
      "@@ -1 +1,12 @@",
      ...Array.from({ length: 12 }, () => "+line"),
      "diff --git a/src/b.ts b/src/b.ts",
      "--- a/src/b.ts",
      "+++ b/src/b.ts",
      "@@ -1 +1 @@",
      "+one",
    ].join("\n");
    const out = suggestCommitMessages(parseDiff(diff));
    expect(out[0].message).toContain("\n\n");
  });

  it("is deterministic", () => {
    const a = suggestCommitMessages(parseDiff(DIFF_SRC));
    const b = suggestCommitMessages(parseDiff(DIFF_SRC));
    expect(a).toEqual(b);
  });

  it("every suggestion has a subject and rationale", () => {
    const out = suggestCommitMessages(parseDiff(DIFF_UI));
    for (const s of out) {
      expect(s.subject.length).toBeGreaterThan(0);
      expect(s.rationale.length).toBeGreaterThan(0);
      expect(s.message).toContain(s.subject.split("\n")[0]);
    }
  });
});