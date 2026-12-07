// Renders a product image for every product colour from the 3D models, into public/renders/<id>-<colour index>.webp.
// Needs the dev server running (npm run dev). Usage: node scripts/render-products.mjs [productId ...]
import { spawn } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const SITE = process.env.SITE ?? "http://localhost:3000";
const OUT = resolve("public/renders");
const only = new Set(process.argv.slice(2));
const profile = join(tmpdir(), `nx-studio-${Date.now()}`);
mkdirSync(OUT, { recursive: true });

const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=9334", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--window-size=1200,1400", `--user-data-dir=${profile}`, "about:blank"]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 50 && !ws; i++) {
  await sleep(300);
  try {
    const page = (await (await fetch("http://127.0.0.1:9334/json")).json()).find((t) => t.type === "page");
    if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch {}
}
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;

await send("Page.navigate", { url: `${SITE}/studio` });
for (let i = 0; i < 120 && !(await evaluate("!!window.__nxReady")); i++) await sleep(500);
const list = await evaluate("window.__nxList");
if (!list) throw new Error("Studio did not load. Is the dev server running?");

let n = 0;
for (const item of list) {
  if (only.size && !only.has(item.id)) continue;
  for (let c = 0; c < item.colors.length; c++) {
    const data = await evaluate(`window.__nxRender(${JSON.stringify(item.id)}, ${JSON.stringify(item.colors[c])})`);
    if (!data) { console.warn(`no model for ${item.id}`); break; }
    writeFileSync(join(OUT, `${item.id}-${c}.webp`), Buffer.from(data.split(",")[1], "base64"));
    n++;
    process.stdout.write(`${item.id}-${c} `);
  }
}
console.log(`\nRendered ${n} images to ${OUT}`);
ws.close();
chrome.kill();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit(0);
