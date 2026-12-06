# Chrome Web Store: Privacy practices tab

Copy each answer into the matching field of the item's **Privacy** tab in the developer dashboard.

## Single purpose description

```
Tab Shelf lets you save open browser tabs and windows into groups so you can close them and find, organise and reopen them later.
```

## Permission justifications

**tabs**
```
Needed to read the title, URL and favicon of the tabs the user chooses to save (current tab, selected tabs or a whole window), to reopen saved tabs, to show a ✓ badge on pages that are already saved, and to close tabs after saving when the user turns that option on.
```

**storage**
```
Stores the user's saved tabs, groups and settings locally (chrome.storage.local), and mirrors a compact copy into chrome.storage.sync so the shelf follows the user across their own devices through browser sync.
```

**unlimitedStorage**
```
Users can save thousands of tabs with notes and tags, plus favicons. Without it, large shelves can hit the default 10 MB limit of chrome.storage.local and new saves would fail.
```

**contextMenus**
```
Adds "Save page", "Save link" and "Save window" items to the right-click menu, so the user can save a page or link without opening the popup.
```

**Host permissions (optional_host_permissions: https://*/*, http://localhost/*, http://127.0.0.1/*)**
```
Optional, and requested at runtime only for the single API address the user types into settings for AI tagging (for example https://api.openai.com/*, or http://localhost for a local model). The extension never asks for access to all sites at once and never reads or changes web page content. The wildcard pattern exists only because the API address is chosen by the user.
```

## Remote code

Select **No, I am not using remote code.**
```
All JavaScript is in the package. The extension only sends JSON requests to the user's own configured AI API and reads JSON replies; it never loads or runs code from the network.
```

## Data usage

Tick only:

- **Web history** (list of web pages the user has visited, with titles and URLs).
  Reason: when the user turns on optional AI tagging, the titles and URLs of the tabs they saved are sent to the AI API address they entered, to get tag suggestions.

Leave the other categories unticked. Nothing is collected by the developer: there is no server, account, analytics or telemetry. The API key the user types is stored on their device and sent only to the service it belongs to, as its own login; it is never collected by the developer. If a reviewer pushes back, also ticking **Authentication information** is the conservative fallback.

Then tick all three certifications:

- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

## Privacy policy URL

```
https://shredthagnar.github.io/tab-shelf/privacy/
```
