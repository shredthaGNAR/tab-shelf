// Cross-browser glue. Firefox provides a promise-based `browser` global.
// Chromium (Chrome, Edge, Brave, Vivaldi, Opera) has `chrome`, whose MV3 APIs
// also return promises; recent Chrome also exposes it as `browser`, older
// versions do not, so we alias it. Import this module first in every entry
// point (it runs before the importing module's own code).

if (typeof globalThis.browser === "undefined" && typeof globalThis.chrome !== "undefined") globalThis.browser = globalThis.chrome;

// runtime.getBrowserInfo only exists in Firefox.
export const isChromium = typeof browser.runtime.getBrowserInfo !== "function";

// Context menus are `menus` in Firefox and `contextMenus` in Chromium.
export const menus = () => browser.menus || browser.contextMenus;

// Name to show in UI text ("Sync with Firefox Sync" vs "Sync with Chrome Sync").
export function browserName() {
  if (!isChromium) return "Firefox";
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return "Edge";
  if (navigator.brave) return "Brave";
  if (/OPR\//.test(ua)) return "Opera";
  if (/Vivaldi/.test(ua)) return "Vivaldi";
  return "Chrome";
}

// Chromium cannot take a returned promise from runtime.onMessage listeners, so
// replies go through sendResponse as { ok, value } / { error }. Works in both.
export function onMessage(handler) {
  browser.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    let result;
    try {
      result = handler(msg, sender);
    } catch (e) {
      sendResponse({ error: String(e?.message || e) });
      return false;
    }
    if (result === undefined) return false;
    Promise.resolve(result).then(
      (value) => sendResponse({ ok: true, value }),
      (e) => sendResponse({ error: String(e?.message || e) }),
    );
    return true;
  });
}

export async function sendMessage(msg) {
  const r = await browser.runtime.sendMessage(msg);
  if (r && r.error) throw new Error(r.error);
  return r?.value;
}

// Replace "Firefox" in elements marked data-browser-name with the real name.
export function brandPage(root = document) {
  const name = browserName();
  for (const n of root.querySelectorAll("[data-browser-name]")) n.textContent = n.textContent.replace(/Firefox/g, name);
  // Firefox Sync calls the data type "Add-ons"; Chromium browsers call it "Extensions".
  if (isChromium) for (const n of root.querySelectorAll("[data-browser-ext]")) n.textContent = "Extensions";
}
