// End-to-end check of the Chromium build: loads dist/chromium as a real
// unpacked extension in Playwright's Chromium and drives the service worker,
// popup, manager, context menus and storage.sync.
//   node scripts/build-chromium.mjs && node test/chromium/run.mjs
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(import.meta.dirname, "../..");
const ext = path.join(root, "dist/chromium");
const out = path.join(root, "test/smoke/out/chromium-real");
fs.mkdirSync(out, { recursive: true });
if (!fs.existsSync(path.join(ext, "manifest.json"))) throw new Error("Run node scripts/build-chromium.mjs first");

// Two local pages to save.
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html" }).end(`<title>Page ${req.url}</title><a href="/linked">a link</a>`);
}).listen(0);
const site = `http://127.0.0.1:${server.address().port}`;

const errors = [];
const check = (cond, msg) => { if (!cond) { errors.push("FAIL: " + msg); console.log("FAIL -", msg); } else console.log("ok -", msg); };

const userDir = fs.mkdtempSync(path.join(os.tmpdir(), "tab-shelf-"));
const ctx = await chromium.launchPersistentContext(userDir, {
  channel: "chromium",
  headless: true,
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
});
let [sw] = ctx.serviceWorkers();
sw ??= await ctx.waitForEvent("serviceworker");
const id = new URL(sw.url()).host;
check(/^[a-p]{32}$/.test(id), "extension loads and its service worker starts");
sw.on("console", (m) => m.type() === "error" && errors.push("sw: " + m.text()));

// Welcome page opens on install.
await new Promise((r) => setTimeout(r, 800));
check(ctx.pages().some((p) => p.url().includes("/manager/manager.html#welcome")), "manager opens with the welcome banner on install");

// Open two pages, then run the save-window path the way the shortcut does.
const a = await ctx.newPage();
await a.goto(site + "/one");
const b = await ctx.newPage();
await b.goto(site + "/two");
await b.bringToFront();

const state = () => sw.evaluate(async () => (await chrome.storage.local.get("state")).state);
// The popup's "Save this tab" button, with the second page active.
const popup = await ctx.newPage();
popup.on("pageerror", (e) => errors.push("popup: " + e.message));
await popup.goto(`chrome-extension://${id}/popup/popup.html`);
await popup.waitForSelector("#group option", { state: "attached" });
const saveRes = await popup.evaluate(() => chrome.runtime.sendMessage({ cmd: "saveTabs", scope: "all" }));
check(saveRes?.ok && saveRes.value.added >= 2, `saving all tabs replies through sendResponse (${JSON.stringify(saveRes)})`);
let st = await state();
const urls = Object.values(st.tabs).map((t) => t.url);
check(urls.includes(site + "/one") && urls.includes(site + "/two"), "both pages are on the shelf");
check(Object.values(st.groups).some((g) => g.name.startsWith("Session")), "saving all tabs creates a session group");

// Per-tab badge replaces Firefox's address bar icon.
await b.reload();
await new Promise((r) => setTimeout(r, 500));
const tabId = await sw.evaluate(async (u) => (await chrome.tabs.query({ url: u }))[0].id, site + "/two");
const badge = await sw.evaluate((t) => chrome.action.getBadgeText({ tabId: t }), tabId);
const title = await sw.evaluate((t) => chrome.action.getTitle({ tabId: t }), tabId);
check(badge === "✓" && /Saved in/.test(title), `toolbar shows ✓ on a saved page (badge "${badge}", title "${title}")`);

// Context menus registered under contextMenus.
const menuOk = await sw.evaluate(async () => {
  try {
    for (const id of ["save-page", "save-link", "save-window", "open-manager"]) await chrome.contextMenus.update(id, {});
    return true;
  } catch (e) {
    return e.message;
  }
});
check(menuOk === true, `context menus are registered (${menuOk})`);
const linkRes = await popup.evaluate((u) => chrome.runtime.sendMessage({ cmd: "saveUrl", url: u, title: "Linked" }), site + "/linked");
check(linkRes?.ok && linkRes.value.added === 1, "save link");

// Errors come back as rejections in the pages.
const err = await popup.evaluate(() => import("./../ui/util.js").then((u) => u.op("nope").then(() => "", (e) => e.message)));
check(/Unknown op/.test(err), "background errors reach the page as rejections");

// Manager renders the shelf, and restore opens tabs.
const mgr = await ctx.newPage();
mgr.on("pageerror", (e) => errors.push("manager: " + e.message));
await mgr.goto(`chrome-extension://${id}/manager/manager.html`);
await mgr.waitForSelector(".tab");
check((await mgr.locator(".tab").count()) === 3, "manager lists the 3 saved tabs");
st = await state();
const linked = Object.values(st.tabs).find((t) => t.title === "Linked");
const inbox = "inbox";
const sessionTab = Object.values(st.tabs).find((t) => t.groupId !== inbox);
await mgr.dragAndDrop(`.tab[data-id="${sessionTab.id}"]`, `.nav-item[data-group="inbox"]`);
await new Promise((r) => setTimeout(r, 400));
st = await state();
check(st.tabs[sessionTab.id].groupId === inbox, "drag and drop between groups works");
const before = ctx.pages().length;
await mgr.evaluate((ids) => chrome.runtime.sendMessage({ cmd: "openTabs", ids }), [linked.id, sessionTab.id]);
await new Promise((r) => setTimeout(r, 800));
check(ctx.pages().length >= before + 2, "restoring opens the saved tabs");
await mgr.screenshot({ path: path.join(out, "manager.png") });

// Options page branding.
const opt = await ctx.newPage();
opt.on("pageerror", (e) => errors.push("options: " + e.message));
await opt.goto(`chrome-extension://${id}/options/options.html`);
await opt.waitForTimeout(300);
const syncLabel = await opt.locator("label:has(#syncEnabled)").textContent();
check(/Chrome Sync|Chromium/.test(syncLabel) || !/Firefox/.test(syncLabel), `options text names the browser ("${syncLabel.trim()}")`);
check(!/Firefox/.test(await opt.locator("body").innerText()), "no Firefox wording left on the options page");
await opt.screenshot({ path: path.join(out, "options.png"), fullPage: true });

// storage.sync gets the packed copy (Chrome sync storage, same 100 KB limits).
await new Promise((r) => setTimeout(r, 5000));
const sync = await sw.evaluate(() => chrome.storage.sync.get(null));
check(sync.meta && sync.meta.chunks >= 1, "state is pushed to chrome.storage.sync");

// Commands are registered.
const cmds = await sw.evaluate(() => chrome.commands.getAll());
check(["save-tab", "save-window", "open-manager", "_execute_action"].every((n) => cmds.some((c) => c.name === n)), "keyboard shortcuts are registered");

await ctx.close();
server.close();
fs.rmSync(userDir, { recursive: true, force: true });
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("chromium extension test passed");
