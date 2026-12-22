// SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { CLIP_STYLES, DESTINATIONS, MAX_PAYLOAD_LENGTH } from "../shared/constants.js";
import { getSettingsState, isProfileConnected, setActiveProfile } from "../shared/settings.js";
import { prepareDraft, withNote } from "./draft.js";
import { buildPayload, parseTags } from "../shared/payload.js";
import { createPost, getTopicTitle, listCategories, listTags } from "../shared/discourse.js";
import { positiveId, topicIdFromInput } from "../shared/destination.js";
import { updateActionIconForProfile } from "../shared/favicon.js";
import { attachTagAutocomplete } from "../shared/tag-autocomplete.js";
import { applyTheme } from "../shared/theme.js";
import { clearRecent, recentClips, rememberClip } from "../shared/recent.js";

// Popup UI entry point: collect page data, build post payload, and send to Discourse.
const form = document.getElementById("clip-form");
const statusEl = document.getElementById("status");
const categoryField = document.getElementById("category-field");
const topicField = document.getElementById("topic-field");
const categoryInput = document.getElementById("categoryId");
const topicInput = document.getElementById("topicId");
const topicStatus = document.getElementById("topic-status");
const tagsField = document.getElementById("tags-field");
const tagsInput = document.getElementById("tags");
const tagsDatalist = document.getElementById("tags-list");
const tagsStatus = document.getElementById("tags-status");
const submitButton = form.querySelector("button[type=submit]");
const profileSelect = document.getElementById("profileSelect");
const popupExtensionVersion = document.getElementById("popupExtensionVersion");
const connectionRequired = document.getElementById("connection-required");
const categoryStatus = document.getElementById("category-status");
const editor = document.getElementById("editor");
const editorSummary = editor.querySelector("summary");
const titleInput = document.getElementById("clip-title");
const noteInput = document.getElementById("note");
const markdownInput = document.getElementById("markdown");
const lengthStatus = document.getElementById("length");
const copyButton = document.getElementById("copy");
const featured = document.getElementById("featured");
const recent = document.getElementById("recent");
const recentTopics = document.getElementById("recent-topics");
const duplicate = document.getElementById("duplicate");

// Local UI state mirrors settings/profile selection.
let currentProfile = null;
let profiles = [];
let activeProfileId = "";
let useFaviconForIcon = false;
// Cached page snapshot from popup-open; the popup closes on focus loss so
// the page state is stable for the lifetime of the popup, and re-running the
// scripting injection on submit was duplicating work.
let cachedPageInfo = null;
let categoriesLoadedForProfileId = "";
let allowHttp = false;
let busy = false;
// Keep edits in this popup only, separate for each style. Discard all
// drafts on a profile switch so a private note cannot follow the user.
const drafts = new Map();

const resetTagSuggestions = attachTagAutocomplete({
  input: tagsInput,
  datalist: tagsDatalist,
  status: tagsStatus,
  getTags(signal) {
    if (!isProfileConnected(currentProfile)) {
      throw new Error("Connect a profile to load tag suggestions, or enter tags manually.");
    }
    if (/^http:/i.test(currentProfile.baseUrl) && !allowHttp) {
      throw new Error("Enable Allow HTTP in Settings to load tags from this site, or enter tags manually.");
    }
    return listTags({ ...currentProfile, signal });
  }
});

function setExtensionVersion() {
  if (!popupExtensionVersion) {
    return;
  }
  const version =
    typeof chrome !== "undefined" && chrome.runtime?.getManifest
      ? chrome.runtime.getManifest().version
      : "dev";
  popupExtensionVersion.textContent = version;
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("is-error", isError);
}

function setFormEnabled(enabled) {
  busy = !enabled;
  editorSummary.setAttribute("aria-disabled", String(busy));
  form.querySelectorAll("input, textarea, button, select").forEach((element) => {
    element.disabled = !enabled;
  });
  submitButton.disabled = !enabled || !isProfileConnected(currentProfile);
}

let topicRequest;
let topicTimer;
function updateTopicTitle() {
  clearTimeout(topicTimer);
  topicRequest?.abort();
  topicStatus.textContent = "";
  if (topicField.classList.contains("hidden") || !topicInput.value.trim() || !isProfileConnected(currentProfile)) return;
  const profile = currentProfile;
  if (/^http:/i.test(profile.baseUrl) && !allowHttp) return;
  let id;
  try {
    id = topicIdFromInput(topicInput.value, profile.baseUrl);
  } catch (error) {
    topicStatus.textContent = error.message;
    return;
  }
  topicRequest = new AbortController();
  const { signal } = topicRequest;
  topicStatus.textContent = `Checking topic ${id}…`;
  topicTimer = setTimeout(async () => {
    const title = await getTopicTitle(profile, id, signal).catch(() => "");
    if (!signal.aborted) topicStatus.textContent = title ? `#${id}: ${title}` : `Check topic ${id} on the forum. Title unavailable.`;
  }, 300);
}

function setCategoryOptions(categories, selectedId = "") {
  categoryInput.innerHTML = '<option value="">Select a category</option>';
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = String(category.id);
    option.textContent = category.name;
    if (category.allowsFeaturedLink) option.dataset.featured = "true";
    categoryInput.appendChild(option);
  });
  if (selectedId && !categories.some((category) => String(category.id) === String(selectedId))) {
    const option = document.createElement("option");
    option.value = String(selectedId);
    option.textContent = `Category ${selectedId}`;
    categoryInput.appendChild(option);
  }
  categoryInput.value = selectedId;
  updateFeatured();
}

function updateFeatured() {
  const allowed = categoryInput.selectedOptions[0]?.dataset.featured === "true";
  document.getElementById("featured-field").classList.toggle("hidden", !allowed);
  if (!allowed) featured.checked = false;
}

async function refreshRecent() {
  const profile = currentProfile;
  recent.classList.add("hidden");
  recentTopics.replaceChildren();
  duplicate.textContent = "";
  if (!cachedPageInfo || !isProfileConnected(profile) || !chrome.storage.session) return;
  const history = await recentClips(profile, cachedPageInfo.url).catch(() => null);
  if (profile !== currentProfile || !history) return;
  for (const id of history.topics) {
    const option = document.createElement("option");
    option.value = String(id);
    option.label = `Recent topic #${id}`;
    recentTopics.append(option);
  }
  if (history.duplicate) duplicate.textContent = "Already clipped to this profile in this browser session. ";
  recent.classList.toggle("hidden", !history.duplicate && !history.topics.length);
}

async function loadCategories() {
  if (!isProfileConnected(currentProfile) || categoriesLoadedForProfileId === currentProfile.id) {
    return;
  }
  if (/^http:/i.test(currentProfile.baseUrl) && !allowHttp) {
    categoryStatus.textContent = "HTTP is disabled. Use HTTPS or check Settings.";
    return;
  }

  // Capture the requesting profile so a response that arrives after a
  // profile switch cannot populate the new profile's form with the old
  // site's categories or mark them as loaded for the new profile.
  const requestProfile = currentProfile;
  categoriesLoadedForProfileId = requestProfile.id;
  categoryInput.disabled = true;
  categoryStatus.textContent = "Loading categories...";
  try {
    const selectedId = categoryInput.value || requestProfile.defaultCategoryId || "";
    const categories = await listCategories(requestProfile);
    if (currentProfile === requestProfile) {
      setCategoryOptions(categories, selectedId);
      categoriesLoadedForProfileId = requestProfile.id;
      categoryStatus.textContent = categories.length
        ? `${categories.length} available categories loaded.`
        : "No categories are available to this account.";
    }
  } catch (error) {
    if (currentProfile === requestProfile) {
      categoriesLoadedForProfileId = "";
      categoryStatus.textContent = error.message || "Categories could not be loaded.";
    }
  } finally {
    if (currentProfile === requestProfile) categoryInput.disabled = busy;
  }
}

// Swap destination-specific fields based on destination radio.
function toggleDestinationFields(destination) {
  featured.checked = false;
  document.getElementById("title-field").classList.toggle("hidden",
    !isProfileConnected(currentProfile) || destination !== DESTINATIONS.NEW_TOPIC);
  if (destination === DESTINATIONS.NEW_TOPIC) {
    categoryField.classList.remove("hidden");
    topicField.classList.add("hidden");
    tagsField.classList.remove("hidden");
  } else {
    categoryField.classList.add("hidden");
    topicField.classList.remove("hidden");
    tagsField.classList.add("hidden");
  }
  updateTopicTitle();
}

function getSelectedValue(name) {
  const input = form.querySelector(`input[name='${name}']:checked`);
  return input ? input.value : "";
}

// Grab title/text from the active tab via an injected script.
async function fetchActiveTabInfo() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) {
    throw new Error("No active tab found.");
  }
  const [injectionResult] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const ogTitle = document
        .querySelector('meta[property="og:title"]')
        ?.getAttribute("content");
      const docTitle = (document.title || "").trim();
      const title = docTitle || (ogTitle ? ogTitle.trim() : "");
      const url = window.location.href;
      const article = document.querySelector("article") || document.querySelector("main") || document.body;
      const fullText = article ? article.innerText : "";
      const pageText = document.body ? document.body.innerText : fullText;
      const fullHtml = article ? article.innerHTML : "";
      const pageHtml = document.body ? document.body.innerHTML : fullHtml;
      const selection = window.getSelection ? window.getSelection() : null;
      let selectionText = "";
      let selectionHtml = "";
      let post = null;
      if (selection && selection.rangeCount > 0) {
        selectionText = selection.toString();
        const container = document.createElement("div");
        const range = selection.getRangeAt(0);
        container.appendChild(range.cloneContents());
        selectionHtml = container.innerHTML;
        // A post is an explicit extra choice only for a selection inside
        // one cooked post. Never guess from the first post on the page.
        const node = range.commonAncestorContainer;
        const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
        const article = element?.closest("article[data-post-id]");
        const cooked = article?.querySelector(".cooked");
        const topicPath = location.pathname.indexOf("/t/");
        if (selectionText.trim() && cooked?.contains(node) && topicPath >= 0 &&
            /^\d+$/.test(article.dataset.postId)) {
          const date = article.querySelector(".post-date [data-time], .post-date time");
          const timestamp = date?.dataset.time ? Number(date.dataset.time) : Date.parse(date?.dateTime);
          const author = article.querySelector(".names .username, .names .first")?.textContent.trim();
          post = {
            author: author?.replace(/[^\p{L}\p{N}_.-]/gu, ""),
            date: Number.isFinite(new Date(timestamp).getTime()) ? new Date(timestamp).toISOString().slice(0, 10) : "",
            url: `${location.origin}${location.pathname.slice(0, topicPath)}/p/${article.dataset.postId}`,
            html: cooked.innerHTML
          };
        }
      }
      return { title, url, fullText, pageText, fullHtml, pageHtml, selectionText, selectionHtml, post };
    }
  });
  if (!injectionResult?.result) {
    throw new Error("Could not read the page content. The tab may be a privileged page (chrome://, about:) or the page may have blocked content access.");
  }
  return injectionResult.result;
}

async function getActiveTabInfo() {
  if (!cachedPageInfo) {
    cachedPageInfo = await fetchActiveTabInfo();
  }
  return cachedPageInfo;
}

function updateLength() {
  const length = withNote(markdownInput.value, noteInput.value).length;
  const over = length > MAX_PAYLOAD_LENGTH;
  lengthStatus.classList.toggle("is-error", over);
  lengthStatus.textContent = over
    ? "Posting cuts this to 50,000 characters. Copy Markdown keeps the full text."
    : `${length.toLocaleString()} characters including your note`;
}

async function currentDraft() {
  const style = getSelectedValue("clipStyle");
  if (!drafts.has(style)) {
    const profile = currentProfile;
    const draft = await prepareDraft(await getActiveTabInfo(), profile, style);
    drafts.set(style, draft);
  }
  return drafts.get(style);
}

async function showPreview() {
  if (!editor.open) return;
  // A toggle can already be queued when a post or profile switch starts.
  if (busy) {
    editor.open = false;
    return;
  }
  const previousFocus = document.activeElement;
  setFormEnabled(false);
  setStatus("Preparing preview…");
  try {
    const draft = await currentDraft();
    titleInput.value = draft.title;
    markdownInput.value = draft.raw;
    updateLength();
    setStatus("");
  } catch (error) {
    editor.open = false;
    setStatus(error.message, true);
  } finally {
    setFormEnabled(true);
    if (document.activeElement === document.body) previousFocus?.focus();
  }
}

// The action icon is cosmetic; never let it break the clip form.
async function refreshActionIcon() {
  try {
    await updateActionIconForProfile(currentProfile, useFaviconForIcon, allowHttp);
  } catch (error) {
    console.error("Failed to update action icon:", error);
  }
}

function renderProfiles() {
  profileSelect.innerHTML = "";
  profiles.forEach((profile) => {
    const option = document.createElement("option");
    option.value = profile.id;
    option.textContent = profile.name || "Untitled";
    if (profile.id === activeProfileId) {
      option.selected = true;
    }
    profileSelect.appendChild(option);
  });
}

// Apply profile defaults into the form.
function applyProfileDefaults(profile) {
  const defaultClipStyle = profile.defaultClipStyle || CLIP_STYLES.TITLE_URL;
  const defaultDestination = profile.defaultDestination || DESTINATIONS.NEW_TOPIC;

  // Do not skip disabled inputs: init() disables the whole form while
  // settings load, so a disabled check here would drop every default.
  const clipInput = form.querySelector(`input[name='clipStyle'][value='${defaultClipStyle}']`);
  if (clipInput) {
    clipInput.checked = true;
  }

  const destinationInput = form.querySelector(`input[name='destination'][value='${defaultDestination}']`);
  if (destinationInput) {
    destinationInput.checked = true;
  }

  setCategoryOptions([], profile.defaultCategoryId || "");
  topicInput.value = profile.defaultTopicId || "";
  tagsInput.value = profile.defaultTags || "";

  toggleDestinationFields(defaultDestination);
}

async function finishClip(copyOnly) {
  if (busy) return;
  setFormEnabled(false);
  setStatus(copyOnly ? "Copying…" : "Clipping…");
  try {
    const draft = await currentDraft();
    const raw = withNote(draft.raw, noteInput.value);
    if (!raw.trim()) throw new Error("Add some Markdown to your clip first.");
    if (copyOnly) {
      try {
        await navigator.clipboard.writeText(raw);
        setStatus("Markdown copied. Paste it into your editor.");
      } catch {
        setStatus("Clipboard unavailable. Open the preview and copy the text manually.", true);
      }
      return;
    }
    if (!isProfileConnected(currentProfile)) throw new Error("Connect a forum in Settings to post.");
    if (/^http:/i.test(currentProfile.baseUrl) && !allowHttp) {
      throw new Error("HTTP is disabled. Use HTTPS or check Settings.");
    }
    const destination = getSelectedValue("destination");
    const isNew = destination === DESTINATIONS.NEW_TOPIC;
    if (isNew && !draft.title.trim()) throw new Error("Enter a topic title in the preview.");
    if (isNew && !categoryInput.value) throw new Error("Choose a category for the new topic.");
    const categoryId = isNew ? positiveId(categoryInput.value, "Category ID") : undefined;
    const topicId = destination === DESTINATIONS.APPEND_TOPIC
      ? topicIdFromInput(topicInput.value, currentProfile.baseUrl) : undefined;

    const sourceUrl = getSelectedValue("clipStyle") === "discourse_post"
      ? cachedPageInfo.post.url : cachedPageInfo.url;
    const featureSource = isNew && featured.checked && categoryInput.selectedOptions[0]?.dataset.featured;
    const payload = buildPayload({
      destination,
      title: draft.title.trim(),
      categoryId,
      topicId,
      raw,
      tags: isNew ? parseTags(tagsInput.value) : [],
      featuredLink: featureSource ? sourceUrl : undefined
    });

    const response = await createPost({
      baseUrl: currentProfile.baseUrl,
      authMethod: currentProfile.authMethod,
      apiUsername: currentProfile.apiUsername,
      apiKey: currentProfile.apiKey,
      userApiKey: currentProfile.userApiKey,
      userApiClientId: currentProfile.userApiClientId,
      payload
    });

    const topicIdResult = response?.topic_id || topicId;
    if (chrome.storage.session) {
      await rememberClip(currentProfile, cachedPageInfo.url, topicIdResult).catch(() => {});
      await refreshRecent();
    }
    const slug = response?.topic_slug;
    if (topicIdResult && slug) {
      // The slug comes from the server response; build the link with DOM
      // APIs so it cannot inject markup into the extension page.
      setStatus("Clipped successfully. ");
      const link = document.createElement("a");
      link.href = `${currentProfile.baseUrl}/t/${encodeURIComponent(String(slug))}/${encodeURIComponent(String(topicIdResult))}`;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = "Open topic";
      statusEl.append(link, ".");
    } else {
      setStatus("Clipped successfully.");
    }
  } catch (error) {
    setStatus(error.message || "Failed to clip.", true);
  } finally {
    setFormEnabled(true);
    statusEl.scrollIntoView?.({ block: "nearest" });
  }
}

// Switch active profile and refresh the UI + icon.
async function handleProfileChange() {
  const selectedId = profileSelect.value;
  if (!selectedId || selectedId === activeProfileId) {
    return;
  }
  setFormEnabled(false);
  setStatus("Switching profile...");
  try {
    await setActiveProfile(selectedId);
    await loadSettings();
    await refreshRecent();
    void refreshActionIcon();
    setStatus("");
  } catch {
    setStatus("Could not switch profiles. Reopen the popup and try again.", true);
    return;
  }
  setFormEnabled(true);
}

// Load settings and normalize profile defaults for the UI.
async function loadSettings() {
  const state = await getSettingsState();
  applyTheme(state.theme);
  profiles = state.profiles || [];
  activeProfileId = state.activeProfileId;
  currentProfile = state.activeProfile;
  useFaviconForIcon = state.useFaviconForIcon;
  allowHttp = state.allowHttp;
  categoriesLoadedForProfileId = "";
  categoryStatus.textContent = "";
  setCategoryOptions([], currentProfile.defaultCategoryId || "");
  resetTagSuggestions();
  editor.open = false;
  drafts.clear();
  noteInput.value = titleInput.value = markdownInput.value = "";
  renderProfiles();
  applyProfileDefaults(currentProfile);
  const connected = isProfileConnected(currentProfile);
  connectionRequired.classList.toggle("hidden", connected);
  form.classList.remove("hidden");
  document.getElementById("profile-section").classList.toggle("hidden", !connected && profiles.length === 1);
  document.getElementById("destination-section").classList.toggle("hidden", !connected);
  submitButton.classList.toggle("hidden", !connected);
  copyButton.classList.toggle("primary", !connected);
}

// Wire up the popup once settings are available.
async function init() {
  setFormEnabled(false);
  // <summary> has no native disabled state. Guard activation even while
  // the first snapshot is loading, before the other listeners are ready.
  editorSummary.addEventListener("click", (event) => {
    if (busy) event.preventDefault();
  });
  setExtensionVersion();
  setStatus("Loading settings...");
  await loadSettings();
  void refreshActionIcon();

  // Check for selected text and show indicator
  try {
    const pageInfo = await getActiveTabInfo();
    document.getElementById("post-style").classList.toggle("hidden", !pageInfo.post);
    await refreshRecent();
    if (pageInfo.selectionText && pageInfo.selectionText.trim().length > 0) {
      const selectionIndicator = document.getElementById("selection-indicator");
      const selectionInfo = document.getElementById("selection-info");
      const charCount = pageInfo.selectionText.trim().length;
      const wordCount = pageInfo.selectionText.trim().split(/\s+/).length;
      selectionInfo.textContent = `Selection detected: ${charCount} characters, ${wordCount} words`;
      selectionIndicator.classList.remove("hidden");
      
      // Auto-select the "Text Selection" clip style
      const textSelectionRadio = document.querySelector('input[name="clipStyle"][value="text_selection"]');
      if (textSelectionRadio) {
        textSelectionRadio.checked = true;
      }
    }
  } catch {
    // Keep account setup available even on a restricted browser page.
    setStatus("Open a web page to clip it. The browser blocks access to this tab.", true);
    return;
  }

  form.addEventListener("change", (event) => {
    if (event.target.name === "destination") {
      toggleDestinationFields(event.target.value);
    }
    if (event.target.name === "clipStyle") showPreview();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    finishClip(false);
  });
  copyButton.addEventListener("click", () => finishClip(true));
  editor.addEventListener("toggle", showPreview);
  editor.addEventListener("input", (event) => {
    const draft = drafts.get(getSelectedValue("clipStyle"));
    if (!draft || busy) return;
    if (event.target === titleInput) draft.title = titleInput.value;
    if (event.target === markdownInput) draft.raw = markdownInput.value;
    updateLength();
  });
  topicInput.addEventListener("input", updateTopicTitle);
  categoryInput.addEventListener("change", updateFeatured);
  document.getElementById("clear-recent").addEventListener("click", async () => {
    try {
      await clearRecent(currentProfile);
      await refreshRecent();
      setStatus("Recent topics and duplicate reminders cleared for this profile.");
    } catch {
      setStatus("Could not clear recent clips. Restart the browser to clear the session.", true);
    }
  });
  profileSelect.addEventListener("change", handleProfileChange);
  categoryInput.addEventListener("focus", loadCategories);
  categoryInput.addEventListener("pointerdown", loadCategories);
  setFormEnabled(true);
  setStatus("");
}

init().catch((error) => {
  setStatus(error.message || "Failed to load settings.", true);
});
