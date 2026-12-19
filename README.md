# Stashmoor

A Manifest V3 extension for saving tabs and whole sessions for later. Built for Firefox (Nightly-friendly), with a Chromium build for Chrome, Edge, Brave, Vivaldi and Opera from the same code.

_Formerly **Tab Shelf**. Version 0.2.0 has a new add-on ID (`stashmoor@shredthagnar.github.io`), so Firefox treats it as a new add-on: if you sideloaded Tab Shelf, export a JSON backup from its manager first and import it into Stashmoor. Brand assets are in [`brand/`](brand/)._

**Website:** https://shredthagnar.github.io/stashmoor/

- **Groups.** Save into any group, or save a whole window as a dated "Session" group. Rename, recolour, reorder (drag in the sidebar), restore or delete groups.
- **Drag and drop.** Drag saved tabs between groups, onto a group in the sidebar, or above another tab to reorder. Select several (Shift-click for a range) and drag them together. You can also drag a link or tab from Firefox onto a group to save it.
- **Find things fast.** Search title, URL, notes, tags and group names. Filters: `tag:recipes`, `#recipes`, `group:work`, `site:github`, `-exclude`, `"exact phrase"`. Tag cloud in the sidebar. Press `/` to jump to search.
- **Duplicate removal.** Duplicates are skipped on save (tracking params, `www.`, `#fragments` and trailing slashes are ignored). The Duplicates button cleans up existing ones and merges their tags.
- **Address bar icon.** A Stashmoor icon in the urlbar saves the page in one click. It turns teal when the page is already saved, and clicking it then shows the page in the manager.
- **Keyboard shortcuts.** `Alt+Shift+S` save tab (or all selected tabs), `Alt+Shift+W` save window as session, `Alt+Shift+M` open manager, `Alt+Shift+T` open popup. Change them at `about:addons` › ⚙ › *Manage Extension Shortcuts*.
- **Context menus.** Right-click a page, link or tab to save it.
- **Import / export.** Stashmoor JSON (full backup), bookmarks HTML (import into/export from any browser), OneTab text, or any pasted list of URLs.
- **Firefox Sync.** Uses `storage.sync`, so it rides on your Firefox account with no extra server.
- **AI tagging.** Tags tabs with an OpenAI-compatible chat API using your own key, automatically on save or on demand.

## Install in Firefox

Needs Firefox 140 or newer. Once the addons.mozilla.org listing is live, install it from there in any Firefox edition. Until then, or to run the latest `main` in Nightly:


1. Download or clone this repo.
2. Open `about:debugging#/runtime/this-firefox` and click **Load Temporary Add-on…**.
3. Pick `src/manifest.json`.

Temporary add-ons are removed when Firefox restarts. To keep it installed in Nightly (or Developer Edition):

1. In `about:config`, set `xpinstall.signatures.required` to `false`.
2. Run `npm install && npm run build` to make `dist/stashmoor-0.2.0.zip`.
3. Open `about:addons`, click ⚙ › **Install Add-on From File…**, and pick the zip.

Or run `npm start` to launch Nightly with the extension loaded via `web-ext`.

After installing, the urlbar icon may sit behind the `…` page actions menu. Right-click it there and choose **Pin to Address Bar**.

## Install in Chrome, Edge or Brave

Once the Chrome Web Store listing is live, install it from there. Until then, load it unpacked:


1. Get the Chromium build: download `stashmoor-chromium.zip` from the website, or run `npm install && npm run build:chromium` to make `dist/stashmoor-chromium-0.2.0.zip` (and the unpacked folder `dist/chromium`).
2. Unzip it into a folder you will keep.
3. Open `chrome://extensions` (`edge://extensions` in Edge, `brave://extensions` in Brave) and turn on **Developer mode**.
4. Click **Load unpacked** and pick the unzipped folder (the one with `manifest.json` in it).

Needs Chrome 121 or newer. Click the puzzle icon in the toolbar and pin Stashmoor to keep it visible.

What differs from Firefox:

- **No address bar icon.** Chromium has no page actions, so the toolbar button does that job: it shows a teal ✓ on pages already in your stash (hover it to see which group), and clicking it opens the popup with **Save this tab**.
- **Sync** uses Chrome Sync (or Edge/Brave sync) through the same `storage.sync`, with the same 100 KB limit. Turn on **Extensions** in your browser's sync settings. Chrome only syncs data between copies with the same extension ID. Every Chrome Web Store install shares one ID, so store installs sync across devices (Edge and Brave can install from the Chrome Web Store too). A copy loaded unpacked gets its ID from its folder path, so it won't sync with other devices; to move to the store version, export a JSON backup, install from the store and import it. (The Web Store rejects packages with a `key` in the manifest, so the build doesn't add one.)
- **Context menus** offer save page, link and window from the page, but not from the tab strip (Chromium has no tab context menu for extensions).
- **Restoring a big group** loads the tabs straight away; Chromium cannot open them unloaded like Firefox does.
- **Shortcuts** can be changed at `chrome://extensions/shortcuts`.

## Sync

Stashmoor keeps everything in `storage.local` on each device and mirrors a compact copy into `storage.sync`. Changes merge record by record (the newest edit wins; deletions are carried as tombstones), so two devices editing at once do not clobber each other.

To turn it on, sign in to Firefox and make sure **Add-ons** is ticked in Settings › Sync on every device. Note that the add-on ID has to stay the same across devices for Firefox to sync its data, so install the same build everywhere.

Firefox gives extensions about 100 KB of sync space (8 KB per item). That holds roughly 600 to 1,500 tabs, depending on URL and title length. If you save more, titles are shortened first, then only the most recently changed tabs are synced. The rest stay on the device that has them, and the sidebar footer says how many fit. Favicons are not synced.

## AI tagging

Open the extension's settings, paste your OpenAI API key, and click **Save AI settings**. Firefox asks once for permission to reach the API host. **Test** checks the key works.

- Model defaults to `gpt-5-mini`. Change it to any chat model your account has.
- **API base URL** lets you point at any OpenAI-compatible service, for example OpenRouter, Azure OpenAI, or a local Ollama (`http://localhost:11434/v1`) or LM Studio server.
- Only each tab's title and URL are sent, 20 tabs per request. Existing tags are sent too so the model reuses your vocabulary.
- The key is stored in `storage.local` on this device only. It is never synced, never exported, and never committed.

Use **AI tag** in the manager to tag everything untagged (or everything in the selected group), or select tabs and use **AI tag** in the selection bar.

## Development

```
npm install
npm test            # unit tests for the data model, sync packing, import/export and AI client
npm run lint        # web-ext lint
npm start           # run in Firefox Nightly with live reload
npm run build       # Firefox zip for installing
npm run build:chromium    # Chromium build: dist/chromium and dist/stashmoor-chromium-<version>.zip
node test/smoke/run.mjs   # loads the real pages in Chromium with a mocked Firefox API and clicks through the main flows
node test/smoke/run.mjs --chromium   # the same with a Chromium-shaped API
npm run test:chromium     # loads dist/chromium as a real extension in Chromium and checks it end to end
```

Layout:

```
src/
  manifest.json      Firefox manifest; the Chromium one is generated from it
  background.js      saving, restoring, menus, shortcuts, page action, sync, AI queue
  lib/ops.js         pure data model: groups, tabs, duplicates, search, merge
  lib/syncpack.js    packs state into storage.sync-sized chunks
  lib/io.js          import/export formats
  lib/ai.js          OpenAI-compatible tagging client
  lib/store.js       storage.local wrapper with a serialised write queue
  lib/browser.js     cross-browser glue: chrome/browser alias, messaging, menus, browser name
  popup/  manager/  options/  ui/
platform/chromium/   Chromium-only files (PNG icons) laid over src/ by the build
scripts/
  build-chromium.mjs builds dist/chromium from src/ with a Chromium manifest
  make-icons.mjs     renders src/icons/icon.svg to the PNG sizes Chromium needs
```

Both builds run the same code. The Chromium manifest swaps the background script for a module service worker, `menus` for `contextMenus`, SVG icons for PNG, and drops `page_action` and the Gecko settings. `lib/browser.js` handles the few runtime differences.

Only the background script writes state. Pages send it messages and re-render on `storage.onChanged`.

## Website

The project site lives in `site/` (Astro) and deploys to GitHub Pages from `.github/workflows/site.yml`. See `site/README.md`.

## Store listings

Everything for addons.mozilla.org and the Chrome Web Store lives in [`store/`](store/): listing copy, permission justifications, privacy answers, reviewer notes, images and the step-by-step submission guide. `npm run store:assets` re-renders the screenshots and promo tiles from the real pages; `npm run store:package` builds both upload files into `dist/`.

AI tagging is the only feature that sends anything out (tab titles and URLs, to the API you configure). The Firefox manifest declares that as optional `browsingActivity` data collection, and the settings page asks for it, together with access to the API host, when you save a key. Tagging stops if you withdraw it in `about:addons`.
