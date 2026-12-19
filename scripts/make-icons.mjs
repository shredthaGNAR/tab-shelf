// Renders src/icons/icon.svg (the Stashmoor mark) to PNG. Run after changing the SVG:
//   node scripts/make-icons.mjs
// - platform/chromium/icons/icon-{16,32,48,128}.png: Chromium does not accept
//   SVG for extension or toolbar icons.
// - brand/icon-{16..1024}.png: the brand kit (store forms, social, favicons).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(import.meta.dirname, "..");
const svg = fs.readFileSync(path.join(root, "src/icons/icon.svg"), "utf8");
const targets = [
  ["platform/chromium/icons", [16, 32, 48, 128]],
  ["brand", [16, 32, 48, 64, 96, 128, 256, 512, 1024]],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [dir, sizes] of targets) {
  const outDir = path.join(root, dir);
  fs.mkdirSync(outDir, { recursive: true });
  for (const size of sizes) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    await page.locator("svg").screenshot({ path: path.join(outDir, `icon-${size}.png`), omitBackground: true });
    console.log(`${dir}/icon-${size}.png`);
  }
}
fs.copyFileSync(path.join(root, "src/icons/icon.svg"), path.join(root, "brand/icon.svg"));
fs.copyFileSync(path.join(root, "src/icons/icon.svg"), path.join(root, "site/public/favicon.svg"));
await browser.close();
