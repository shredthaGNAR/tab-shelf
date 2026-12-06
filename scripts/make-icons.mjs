// Renders src/icons/icon.svg to the PNG sizes Chromium needs (it does not
// accept SVG for extension or toolbar icons). Run once after changing the SVG:
//   node scripts/make-icons.mjs
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = path.resolve(import.meta.dirname, "..");
const svg = fs.readFileSync(path.join(root, "src/icons/icon.svg"), "utf8");
const outDir = path.join(root, "platform/chromium/icons");
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
for (const size of [16, 32, 48, 128]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.locator("svg").screenshot({ path: path.join(outDir, `icon-${size}.png`), omitBackground: true });
  console.log(`icon-${size}.png`);
}
await browser.close();
