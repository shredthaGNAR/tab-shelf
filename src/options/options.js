import "../lib/browser.js";
import { ensureValid, sortedGroups } from "../lib/ops.js";
import { send, el, applyTheme, timeAgo } from "../ui/util.js";
import { DEFAULT_SETTINGS } from "../lib/store.js";

const $ = (id) => document.getElementById(id);
const CHECKS = ["closeAfterSave", "skipDuplicates", "restoreInNewWindow", "removeOnRestore", "syncEnabled"];

async function load() {
  const r = await browser.storage.local.get(["settings", "state", "status"]);
  const s = { ...DEFAULT_SETTINGS, ...(r.settings || {}) };
  const ai = { ...DEFAULT_SETTINGS.ai, ...(s.ai || {}) };
  const state = ensureValid(r.state);
  for (const k of CHECKS) $(k).checked = !!s[k];
  $("defaultGroupId").replaceChildren(...sortedGroups(state).map((g) => el("option", { value: g.id }, g.name)));
  $("defaultGroupId").value = state.groups[s.defaultGroupId] ? s.defaultGroupId : "inbox";
  $("theme").value = s.theme || "auto";
  $("apiKey").value = ai.apiKey;
  $("model").value = ai.model;
  $("baseUrl").value = ai.baseUrl;
  $("maxTags").value = String(ai.maxTags);
  $("autoTag").checked = !!ai.autoTag;
  showSync(r.status || {});
}

function showSync(st) {
  const n = $("syncStatus");
  n.className = st.syncError ? "err" : "muted";
  n.textContent = st.syncError
    ? `Error: ${st.syncError}`
    : st.syncedAt
      ? `Last synced ${timeAgo(st.syncedAt)}${st.syncPartial ? ` · ${st.syncCount} of ${st.syncTotal} tabs fit` : ""}`
      : "Not synced yet";
}

const save = (patch) => send("saveSettings", { patch });

for (const k of CHECKS) $(k).addEventListener("change", (e) => save({ [k]: e.target.checked }));
$("defaultGroupId").addEventListener("change", (e) => save({ defaultGroupId: e.target.value }));
$("theme").addEventListener("change", async (e) => {
  await save({ theme: e.target.value });
  applyTheme();
});
$("autoTag").addEventListener("change", (e) => save({ ai: { autoTag: e.target.checked } }));
$("maxTags").addEventListener("change", (e) => save({ ai: { maxTags: Number(e.target.value) } }));

function aiForm() {
  return {
    apiKey: $("apiKey").value.trim(),
    model: $("model").value.trim() || DEFAULT_SETTINGS.ai.model,
    baseUrl: ($("baseUrl").value.trim() || DEFAULT_SETTINGS.ai.baseUrl).replace(/\/+$/, ""),
    maxTags: Number($("maxTags").value),
    autoTag: $("autoTag").checked,
  };
}

// Firefox 140+ has built-in consent for data an extension sends out. AI
// tagging sends tab titles and URLs ("browsingActivity"), which the manifest
// declares as optional, so it is asked for together with the host permission.
// Chromium has no such API. Checked once at load: permissions.request has to be
// the first await in the click handler or Firefox loses the user gesture.
let dataConsent = false;
browser.permissions.getAll().then((p) => (dataConsent = Array.isArray(p?.data_collection)), () => {});

// Ask for permission to reach the API host (and, in Firefox, to send tab data).
async function ensureAiPermissions(baseUrl) {
  let origin;
  try {
    const u = new URL(baseUrl);
    origin = `${u.protocol}//${u.hostname}/*`;
  } catch {
    throw new Error("The API base URL is not a valid URL");
  }
  const req = { origins: [origin] };
  if (dataConsent) req.data_collection = ["browsingActivity"];
  const granted = await browser.permissions.request(req);
  if (!granted) throw new Error(dataConsent ? `Tab Shelf needs permission to reach ${origin} and send it tab titles and URLs` : `Permission to reach ${origin} was declined`);
}

function aiMsg(text, cls = "muted") {
  $("aiStatus").className = cls;
  $("aiStatus").textContent = text;
}

$("saveAi").addEventListener("click", async () => {
  const ai = aiForm();
  try {
    if (ai.apiKey) await ensureAiPermissions(ai.baseUrl);
    await save({ ai });
    aiMsg(ai.apiKey ? "Saved." : "Saved. AI tagging is off until you add a key.", "ok");
  } catch (e) {
    aiMsg(e.message, "err");
  }
});

$("testAi").addEventListener("click", async () => {
  const ai = aiForm();
  try {
    await ensureAiPermissions(ai.baseUrl);
    aiMsg("Testing…");
    const tags = await send("testAI", { ai });
    aiMsg(`Works. Sample tags: ${tags.map((t) => "#" + t).join(" ")}`, "ok");
  } catch (e) {
    aiMsg(String(e.message || e).replace(/^Error: /, ""), "err");
  }
});

$("syncNow").addEventListener("click", async () => {
  $("syncStatus").textContent = "Syncing…";
  try {
    await send("syncNow");
  } catch {}
});

browser.storage.onChanged.addListener((c, area) => {
  if (area === "local" && c.status) showSync(c.status.newValue || {});
});

applyTheme();
load();
