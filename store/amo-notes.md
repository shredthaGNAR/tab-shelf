# addons.mozilla.org: reviewer notes, data collection and source code

## Source code

When AMO asks **"Do you need to submit source code?"**, answer **No**. The package is the source: plain ES modules from `src/`, zipped by `web-ext build`, with no bundler, minifier, transpiler or generated code. (The only generated file in the repo is the Chromium manifest, which is not in the Firefox package.)

## Data collection

The manifest declares:

```json
"data_collection_permissions": { "required": ["none"], "optional": ["browsingActivity"] }
```

AMO shows this on the listing and Firefox shows it at install. When AMO asks about a privacy policy, tick that data can leave the device and paste `store/privacy-policy.txt` (also at https://shredthagnar.github.io/tab-shelf/privacy/).

## Notes to reviewer

```
Tab Shelf saves tabs and windows into groups (manager page, popup, page action, context menus, keyboard shortcuts). No remote code, no bundler or minifier: the package is the source, also at https://github.com/shredthaGNAR/tab-shelf (tag v0.2.0).

Data: nothing leaves the browser by default. storage.sync is used for Firefox Sync of the user's own shelf (opt-out in settings).

Optional AI tagging: in Settings > AI tagging the user enters their own API key and an OpenAI-compatible base URL (default https://api.openai.com/v1). On "Save AI settings" the extension calls permissions.request({ origins: [<that host>], data_collection: ["browsingActivity"] }) from the click handler. Only after both are granted does it send the titles and URLs of saved tabs, plus existing tag names, to that endpoint (lib/ai.js). background.js checks permissions.getAll().data_collection before every AI request and refuses if browsingActivity has been withdrawn. The API key is kept in storage.local only; it is excluded from sync and exports.

To test without a key: save a few tabs (Alt+Shift+S or the toolbar popup), open the manager (Alt+Shift+M), drag tabs between groups, search with tag:/site: filters, Export > JSON, then Import it back.

Network: favicons of saved tabs are loaded as <img> from the URL the browser reported (referrerpolicy=no-referrer). No other requests.
```
