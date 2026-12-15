// Commit Message Helper screenshots via CDP: web app (light + with suggestions) and CLI output.
import { spawn, execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { mkdir, writeFile } from "node:fs/promises";

const PORT = 5174;
const BIN = "/Users/aashishjha/Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const CDP = 9370;
const OUT = "/Users/aashishjha/Desktop/Euron-code-projects/euron-commit-helper/docs/assets/screenshots/";
await mkdir(OUT, { recursive: true });

// 01 — CLI in a real terminal (rendered as text image via textutil-free approach: use script(1))
const cliDiff = `diff --git a/src/auth/login.ts b/src/auth/login.ts
--- a/src/auth/login.ts
+++ b/src/auth/login.ts
@@ -12,7 +12,12 @@ export async function login(email: string, password: string) {
   const res = await fetch("/api/login", { method: "POST" });
-  return res.json();
+  if (!res.ok) throw new AuthError("Invalid credentials", res.status);
+  const data = await res.json();
+  return saveSession(data.token);
 }`;
await writeFile("/tmp/cmh-cli.diff", cliDiff);
const cliOut = execFileSync("node", ["cli/commit-helper.mjs", "-f", "/tmp/cmh-cli.diff"], { encoding: "utf8", cwd: "/Users/aashishjha/Desktop/Euron-code-projects/euron-commit-helper" });
// render terminal screenshot with a simple HTML page and capture it
const termHtml = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#0b0e14;padding:24px;font-family:"SF Mono",Menlo,monospace;font-size:14px;line-height:1.6}
.term{background:#131722;border:1px solid #262c3d;border-radius:10px;overflow:hidden;width:820px}
.bar{display:flex;gap:7px;padding:10px 14px;border-bottom:1px solid #262c3d}
.dot{width:12px;height:12px;border-radius:50%}
pre{margin:0;padding:18px;color:#e6e9f2;white-space:pre-wrap}
.prompt{color:#818cf8}.ok{color:#34d399}.dim{color:#9aa3b8}</style>
<div class="term"><div class="bar"><span class="dot" style="background:#f66"></span><span class="dot" style="background:#fc4"></span><span class="dot" style="background:#4c4"></span></div>
<pre><span class="prompt">$</span> git add -p
<span class="prompt">$</span> commit-helper
<span class="ok">${cliOut.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span>
<span class="dim">  (2 alternatives — commit-helper --json)</span></pre></div>`;
await writeFile("/tmp/cmh-term.html", termHtml);

const chrome = spawn(BIN, [
  `--remote-debugging-port=${CDP}`,
  `--user-data-dir=/tmp/cmh-shots-${Date.now()}`,
  "--no-first-run", "--headless=new", "--force-color-profile=srgb",
  "--window-size=1280,900",
  `http://localhost:${PORT}/`,
], { stdio: "ignore" });

let page;
for (let i = 0; i < 40; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${CDP}/json/list`)).json();
    page = list.find((t) => t.type === "page" && t.url.includes("5174"));
    if (page) break;
  } catch {}
  await sleep(250);
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise((res) => {
  const i = ++id;
  pending.set(i, res);
  ws.send(JSON.stringify({ id: i, method, params }));
});
const ev = async (expr) =>
  (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send("Runtime.enable");
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 2, mobile: false });

async function save(name) {
  await sleep(700);
  const r = await send("Page.captureScreenshot", { format: "png" });
  if (r.result?.data) {
    await writeFile(`${OUT}${name}.png`, Buffer.from(r.result.data, "base64"));
    console.log("saved", name);
  }
}

// wait for app
for (let i = 0; i < 30; i++) {
  if (await ev(`document.querySelector("textarea") !== null`)) break;
  await sleep(300);
}

// 01 — web app, empty state
await save("01-web");

// 02 — web app with sample diff analysed
await ev(`[...document.querySelectorAll("button")].find(b => b.textContent === "Sample")?.click()`);
await sleep(800);
await ev(`window.scrollTo(0, 0)`);
await save("02-web-suggestions");

// 03 — CLI terminal shot (navigate to the rendered HTML)
await send("Page.navigate", { url: "file:///tmp/cmh-term.html" });
await sleep(900);
const t = await send("Page.captureScreenshot", { format: "png" });
if (t.result?.data) {
  await writeFile(`${OUT}03-cli.png`, Buffer.from(t.result.data, "base64"));
  console.log("saved 03-cli");
}

ws.close();
chrome.kill();
process.exit(0);