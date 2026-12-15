import { describe, expect, it } from "vitest";
import { areaOf, isConfigPath, isDocPath, isTestPath, parseDiff } from "./diff";

const SIMPLE_DIFF = `diff --git a/src/server.js b/src/server.js
index 1234567..89abcde 100644
--- a/src/server.js
+++ b/src/server.js
@@ -1,3 +1,4 @@
 const http = require("http");
+const router = require("./router");
 const port = 3000;
-http.createServer();
`;

const MULTI_DIFF = [
  "diff --git a/src/api/routes.ts b/src/api/routes.ts",
  "--- a/src/api/routes.ts",
  "+++ b/src/api/routes.ts",
  "@@ -1 +1 @@",
  "+route()",
  "+handler()",
  "diff --git a/public/style.css b/public/style.css",
  "--- a/public/style.css",
  "+++ b/public/style.css",
  "@@ -1 +1,2 @@",
  "+.a{}",
  "+.b{}",
  "diff --git a/docs/guide.md b/docs/guide.md",
  "new file mode 100644",
  "--- /dev/null",
  "+++ b/docs/guide.md",
  "@@ -0,0 +1 @@",
  "+# Guide",
].join("\n");

describe("parseDiff", () => {
  it("counts additions and deletions per file", () => {
    const s = parseDiff(SIMPLE_DIFF);
    expect(s.files).toHaveLength(1);
    expect(s.files[0].path).toBe("src/server.js");
    expect(s.files[0].additions).toBe(1);
    expect(s.files[0].deletions).toBe(1);
    expect(s.totalAdditions).toBe(1);
    expect(s.totalDeletions).toBe(1);
  });

  it("detects new files", () => {
    const s = parseDiff(MULTI_DIFF);
    const doc = s.files.find((f) => f.path === "docs/guide.md");
    expect(doc?.status).toBe("added");
  });

  it("detects deleted files", () => {
    const diff = [
      "diff --git a/old.js b/old.js",
      "deleted file mode 100644",
      "--- a/old.js",
      "+++ /dev/null",
      "-line",
    ].join("\n");
    const s = parseDiff(diff);
    expect(s.files[0].status).toBe("deleted");
    expect(s.files[0].path).toBe("old.js");
  });

  it("detects renames", () => {
    const diff = [
      "diff --git a/old.ts b/new.ts",
      "similarity index 90%",
      "rename from old.ts",
      "rename to new.ts",
    ].join("\n");
    const s = parseDiff(diff);
    expect(s.files[0].status).toBe("renamed");
    expect(s.files[0].path).toBe("new.ts");
    expect(s.files[0].oldPath).toBe("old.ts");
  });

  it("groups areas by top-level directory", () => {
    const s = parseDiff(MULTI_DIFF);
    expect(s.areas).toContain("src");
    expect(s.areas).toContain("public");
    expect(s.areas).toContain("docs");
  });

  it("flags tests-only diffs", () => {
    const diff = [
      "diff --git a/test/server.test.js b/test/server.test.js",
      "--- a/test/server.test.js",
      "+++ b/test/server.test.js",
      "@@ -0,0 +1 @@",
      "+it('works')",
    ].join("\n");
    expect(parseDiff(diff).testsOnly).toBe(true);
  });

  it("flags docs-only diffs", () => {
    const diff = [
      "diff --git a/README.md b/README.md",
      "--- a/README.md",
      "+++ b/README.md",
      "@@ -1 +1 @@",
      "+hi",
    ].join("\n");
    expect(parseDiff(diff).docsOnly).toBe(true);
  });

  it("returns empty summary for non-diff input", () => {
    const s = parseDiff("not a diff at all\njust text");
    expect(s.files).toHaveLength(0);
    expect(s.totalAdditions).toBe(0);
  });

  it("skips binary files", () => {
    const diff = [
      "diff --git a/logo.png b/logo.png",
      "new file mode 100644",
      "Binary files /dev/null and b/logo.png differ",
    ].join("\n");
    const s = parseDiff(diff);
    expect(s.files).toHaveLength(1);
    expect(s.files[0].additions).toBe(0);
    expect(s.files[0].deletions).toBe(0);
  });
});

describe("path classifiers", () => {
  it("isTestPath matches common test layouts", () => {
    expect(isTestPath("test/server.test.js")).toBe(true);
    expect(isTestPath("src/auth/auth.test.ts")).toBe(true);
    expect(isTestPath("__tests__/app.tsx")).toBe(true);
    expect(isTestPath("user_test.go")).toBe(true);
    expect(isTestPath("src/app.js")).toBe(false);
  });

  it("isDocPath matches markdown and docs/", () => {
    expect(isDocPath("README.md")).toBe(true);
    expect(isDocPath("docs/guide.md")).toBe(true);
    expect(isDocPath("src/app.ts")).toBe(false);
  });

  it("isConfigPath matches manifests and dotfiles", () => {
    expect(isConfigPath("package.json")).toBe(true);
    expect(isConfigPath("tsconfig.json")).toBe(true);
    expect(isConfigPath("docker-compose.yml")).toBe(true);
    expect(isConfigPath("src/app.ts")).toBe(false);
  });

  it("areaOf groups top-level files under root", () => {
    expect(areaOf("README.md")).toBe("root");
    expect(areaOf("src/lib/x.ts")).toBe("src");
  });
});