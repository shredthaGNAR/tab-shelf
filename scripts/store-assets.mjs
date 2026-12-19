// Renders the store images for addons.mozilla.org and the Chrome Web Store
// into store/assets/ from the real extension pages, using the mocked browser
// API from test/smoke/ and a demo stash (no real browsing data).
//
//   node scripts/store-assets.mjs
//
// Output (exact sizes the stores ask for):
//   screenshot-1..5.png   1280x800  (both stores)
//   promo-small.png        440x280  (Chrome small promo tile)
//   promo-marquee.png     1400x560  (Chrome marquee tile)
//   icon-128.png           128x128  (Chrome store icon)
// It also refreshes the website's hero screenshots in site/src/assets/shots/.
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import * as ops from "../src/lib/ops.js";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "store/assets");
fs.mkdirSync(out, { recursive: true });

// ---- demo stash
const DAY = 864e5;
const now = Date.now();
const state = ops.emptyState(now - 30 * DAY);
const demo = [
  ["Inbox", null, [
    ["The Rust Programming Language", "https://doc.rust-lang.org/book/", ["rust", "docs"]],
    ["How HTTP/3 works, explained with diagrams", "https://blog.cloudflare.com/http3-the-past-present-and-future/", ["networking", "http"]],
    ["Hacker News", "https://news.ycombinator.com/", ["news"]],
  ]],
  ["Trip to Lisbon", "#f5a524", [
    ["Lisbon travel guide", "https://www.lonelyplanet.com/portugal/lisbon", ["travel", "lisbon"]],
    ["Tram 28 route and tips", "https://www.visitlisboa.com/en/tram-28", ["travel", "transport"]],
    ["Pastéis de Belém", "https://pasteisdebelem.pt/en/", ["food", "lisbon"]],
    ["Flights Berlin to Lisbon", "https://www.google.com/travel/flights", ["travel", "flights"]],
  ]],
  ["Recipes", "#e5484d", [
    ["The best weeknight pasta recipes", "https://www.seriouseats.com/pasta", ["recipes", "pasta"]],
    ["Sourdough for beginners", "https://www.kingarthurbaking.com/recipes/sourdough", ["recipes", "baking"]],
    ["Thai green curry", "https://www.bbcgoodfood.com/recipes/thai-green-curry", ["recipes", "thai"]],
  ]],
  ["Work: Q1 launch", "#8e4ec6", [
    ["Launch checklist", "https://linear.app/acme/project/q1-launch", ["work", "planning"]],
    ["web-ext: command line tool for extensions", "https://github.com/mozilla/web-ext", ["work", "tools"]],
    ["MDN Web Docs: WebExtensions", "https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions", ["docs", "extensions"]],
    ["Figma: launch page", "https://www.figma.com/file/launch-page", ["work", "design"]],
  ]],
  ["Reading list", "#30a46c", [
    ["The Pragmatic Programmer", "https://pragprog.com/titles/tpp20/", ["books", "programming"]],
    ["Why we sleep: the science", "https://www.nature.com/articles/sleep-science", ["science", "health"]],
  ]],
];
let order = 0;
let age = 1;
for (const [name, color, tabs] of demo) {
  const id = name === "Inbox" ? "inbox" : ops.addGroup(state, name, now - 20 * DAY).id;
  if (color) ops.updateGroup(state, id, { color });
  state.groups[id].order = order++;
  ops.addTabs(state, id, tabs.map(([title, url, tags]) => ({ title, url, tags, savedAt: now - (age++ * 7 + 3) * 3600e3 })), { now });
}

// ---- static server for src/ and the mock
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": types[path.extname(p)] || "application/octet-stream" }).end(fs.readFileSync(p));
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const mock = fs.readFileSync(path.join(root, "test/smoke/mock-browser.js"), "utf8");
const browser = await chromium.launch();

async function capture(file, { width, height, scheme = "light", setup, scale = 2, element, raw = false }) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, deviceScaleFactor: scale });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const p = await ctx.newPage();
  await p.addInitScript(mock);
  await p.addInitScript(`window.__bg = import("${base}/src/background.js").then(() => browser.runtime.onInstalled._fire({ reason: "update" }));`);
  await p.goto(`${base}/src/${file}`);
  await p.evaluate(() => window.__bg);
  await p.evaluate((s) => browser.storage.local.set({ state: s, settings: { theme: "auto" } }), state);
  await p.waitForTimeout(300);
  if (setup) await setup(p);
  await p.waitForTimeout(250);
  const buf = element ? await p.locator(element).screenshot() : await p.screenshot();
  await ctx.close();
  if (raw) return buf;
  return "data:image/png;base64," + buf.toString("base64");
}

const managerLight = await capture("manager/manager.html", { width: 1180, height: 640 });
const managerSearch = await capture("manager/manager.html", {
  width: 1180, height: 640,
  setup: async (p) => { await p.fill("#q", "tag:travel"); },
});
const managerDark = await capture("manager/manager.html", {
  width: 1180, height: 640, scheme: "dark",
  setup: async (p) => {
    const boxes = p.locator("main .tab input[type=checkbox]");
    await boxes.nth(3).check();
    await boxes.nth(4).check();
    await p.mouse.move(0, 0);
  },
});
const popup = await capture("popup/popup.html", { width: 380, height: 560 });
// Only the AI section: it has no browser-specific wording, so it suits both stores.
const options = await capture("options/options.html", {
  width: 700, height: 1400,
  element: "section:has(#apiKey)",
  setup: async (p) => {
    await p.fill("#apiKey", "sk-proj-••••••••••••••••");
  },
});

// ---- website hero shots (2x, light and dark)
const shotsDir = path.join(root, "site/src/assets/shots");
for (const scheme of ["light", "dark"]) {
  fs.writeFileSync(path.join(shotsDir, `manager-${scheme}.png`), await capture("manager/manager.html", { width: 1280, height: 760, scheme, raw: true }));
  fs.writeFileSync(path.join(shotsDir, `popup-${scheme}.png`), await capture("popup/popup.html", { width: 380, height: 520, scheme, raw: true }));
  console.log(`wrote site/src/assets/shots/*-${scheme}.png`);
}

// ---- compose
const icon = fs.readFileSync(path.join(root, "src/icons/icon.svg"), "utf8");
const css = `
  * { box-sizing: border-box; margin: 0; }
  body { font: 16px/1.4 system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f1f28; overflow: hidden; }
  .stage { width: var(--w); height: var(--h); position: relative; overflow: hidden;
    background: radial-gradient(1200px 600px at 85% -10%, #cfeee7 0%, transparent 60%), radial-gradient(900px 500px at -10% 110%, #f6e9cf 0%, transparent 55%), #f4f7f5; }
  .stage.dark { color: #eef4f5; background: radial-gradient(1200px 600px at 85% -10%, #14505e 0%, transparent 60%), radial-gradient(900px 500px at -10% 110%, #3b3420 0%, transparent 55%), #0b1820; }
  .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 18px; letter-spacing: -0.01em; }
  .brand svg { width: 28px; height: 28px; }
  .brand span svg { width: 100%; height: 100%; }
  h1 { font-size: 40px; line-height: 1.1; letter-spacing: -0.03em; font-weight: 760; }
  p.sub { font-size: 19px; opacity: .72; margin-top: 10px; }
  .shot { border-radius: 14px; overflow: hidden; box-shadow: 0 30px 70px rgba(15,23,41,.22), 0 0 0 1px rgba(15,23,41,.08); background: #fff; }
  .dark .shot { box-shadow: 0 30px 70px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.08); }
  .shot img { display: block; width: 100%; }
  .bar { height: 30px; display: flex; align-items: center; gap: 7px; padding: 0 12px; background: #eef1f6; border-bottom: 1px solid #dde2ea; }
  .dark .bar { background: #1b2233; border-color: #2a3346; }
  .bar i { width: 10px; height: 10px; border-radius: 50%; background: #cfd6e2; }
  .dark .bar i { background: #3a4458; }
  .kbd { display: inline-block; font: 600 15px ui-monospace, Menlo, monospace; padding: 3px 8px; border-radius: 6px; background: #fff; box-shadow: 0 1px 0 #cfd6e2, 0 0 0 1px #dde2ea; }
`;
const brand = `<div class="brand">${icon}Stashmoor</div>`;
const shot = (src, style = "") => `<div class="shot" style="${style}"><div class="bar"><i></i><i></i><i></i></div><img src="${src}"></div>`;

function slideTop(title, sub, img, { dark = false } = {}) {
  return `<div class="stage ${dark ? "dark" : ""}" style="--w:1280px;--h:800px">
    <div style="position:absolute;left:64px;top:44px;right:64px;display:flex;justify-content:space-between;align-items:flex-start">
      <div><h1>${title}</h1><p class="sub">${sub}</p></div>${brand}
    </div>
    ${shot(img, "position:absolute;left:50px;right:50px;top:186px")}
  </div>`;
}
function slideSide(title, sub, img, imgWidth, extra = "") {
  return `<div class="stage" style="--w:1280px;--h:800px">
    <div style="position:absolute;left:72px;top:0;bottom:0;width:470px;display:flex;flex-direction:column;justify-content:center;gap:4px">
      ${brand}<div style="height:28px"></div><h1>${title}</h1><p class="sub">${sub}</p>${extra}
    </div>
    ${shot(img, `position:absolute;right:80px;top:50%;transform:translateY(-50%);width:${imgWidth}px`)}
  </div>`;
}

const slides = [
  ["screenshot-1.png", slideTop("Save tabs now. Find them later.", "Groups, sessions, tags and notes, in one tidy manager page.", managerLight)],
  ["screenshot-2.png", slideSide("One click, or Alt+Shift+S.", "Save this tab, all selected tabs, or the whole window as a session. Duplicates are skipped for you.", popup, 400,
    `<p style="margin-top:28px;display:grid;gap:12px;font-size:16px"><span><span class="kbd">Alt+Shift+S</span>&nbsp; save tab</span><span><span class="kbd">Alt+Shift+W</span>&nbsp; save window</span><span><span class="kbd">Alt+Shift+M</span>&nbsp; open manager</span></p>`)],
  ["screenshot-3.png", slideTop("Find any tab in a second.", "Search titles, URLs, notes and tags. Filters like tag:, group: and site:.", managerSearch)],
  ["screenshot-4.png", slideTop("Organise with drag and drop.", "Select tabs and drag them to any group. Reorder, recolour, restore. Light and dark themes.", managerDark, { dark: true })],
  ["screenshot-5.png", slideSide("AI tags, with your own key.", "Point it at OpenAI or any compatible API, even a local model. Only titles and URLs are sent, and only after you say OK.", options, 580)],
];

const promoSmall = `<div class="stage" style="--w:440px;--h:280px">
  <div style="position:absolute;left:34px;top:0;bottom:0;right:30px;display:flex;flex-direction:column;justify-content:center">
    <div class="brand" style="font-size:26px"><span style="display:inline-flex;width:40px;height:40px">${icon}</span>Stashmoor</div>
    <p style="font-size:24px;line-height:1.2;font-weight:700;letter-spacing:-0.02em;margin-top:18px">Save tabs and sessions.<br>Find them later.</p>
    <p class="sub" style="font-size:15px;margin-top:10px">Groups · search · sync · AI tags</p>
  </div>
</div>`;
const promoMarquee = `<div class="stage" style="--w:1400px;--h:560px">
  <div style="position:absolute;left:80px;top:0;bottom:0;width:520px;display:flex;flex-direction:column;justify-content:center">
    <div class="brand" style="font-size:30px"><span style="display:inline-flex;width:46px;height:46px">${icon}</span>Stashmoor</div>
    <h1 style="font-size:50px;margin-top:26px">Save tabs and sessions for later.</h1>
    <p class="sub" style="font-size:21px">Groups, drag and drop, search, duplicate removal, sync and AI tags.</p>
  </div>
  ${shot(managerLight, "position:absolute;left:660px;top:70px;width:820px")}
</div>`;
const storeIcon = `<div style="width:128px;height:128px;display:flex;align-items:center;justify-content:center"><span style="display:block;width:112px;height:112px">${icon}</span></div>`;

async function render(name, html, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>${css} svg{width:100%;height:100%}</style>${html}`);
  await p.waitForTimeout(150);
  await p.screenshot({ path: path.join(out, name), omitBackground: name.startsWith("icon") });
  await ctx.close();
  console.log("wrote store/assets/" + name);
}
for (const [name, html] of slides) await render(name, html, 1280, 800);
await render("promo-small.png", promoSmall, 440, 280);
await render("promo-marquee.png", promoMarquee, 1400, 560);
await render("icon-128.png", storeIcon, 128, 128);

await browser.close();
server.close();
