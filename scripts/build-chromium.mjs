// Builds the Chromium (Chrome, Edge, Brave, Vivaldi, Opera) version of Tab
// Shelf into dist/chromium from the same src/ as the Firefox build.
//
// The code is shared; only the manifest differs. It is generated from
// src/manifest.json so the version, permissions and shortcuts stay in step:
//   - background runs as a module service worker
//   - "menus" becomes "contextMenus", no page_action, no gecko settings
//   - PNG icons (Chromium does not take SVG for these)
//
//   node scripts/build-chromium.mjs          # unpacked build in dist/chromium
//   node scripts/build-chromium.mjs --zip    # also dist/tab-shelf-chromium-<version>.zip
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = path.resolve(import.meta.dirname, "..");
const src = path.join(root, "src");
const out = path.join(root, "dist/chromium");

export function chromiumManifest(m) {
  const icons = { 16: "icons/icon-16.png", 32: "icons/icon-32.png", 48: "icons/icon-48.png", 128: "icons/icon-128.png" };
  const c = structuredClone(m);
  delete c.browser_specific_settings;
  delete c.page_action;
  c.description = c.description.replace("Firefox Sync", "browser sync");
  c.minimum_chrome_version = "121";
  c.icons = icons;
  c.permissions = c.permissions.map((p) => (p === "menus" ? "contextMenus" : p));
  c.background = { service_worker: m.background.scripts[0], type: "module" };
  c.action = { ...c.action, default_icon: icons };
  return c;
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  const manifest = JSON.parse(fs.readFileSync(path.join(src, "manifest.json"), "utf8"));
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(src, out, { recursive: true });
  fs.cpSync(path.join(root, "platform/chromium"), out, { recursive: true });
  // The page action icons are Firefox only.
  for (const f of ["save.svg", "saved.svg"]) fs.rmSync(path.join(out, "icons", f), { force: true });
  fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(chromiumManifest(manifest), null, 2) + "\n");
  console.log(`Built ${path.relative(root, out)} (v${manifest.version})`);

  if (process.argv.includes("--zip")) {
    const zip = path.join(root, "dist", `tab-shelf-chromium-${manifest.version}.zip`);
    fs.rmSync(zip, { force: true });
    // Files at the zip root, as the Chrome Web Store expects.
    execFileSync("zip", ["-r", "-X", "-q", zip, "."], { cwd: out });
    console.log(`Packed ${path.relative(root, zip)}`);
  }
}
