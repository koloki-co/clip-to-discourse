// shared/constants.js
var CLIP_STYLES = {
  TITLE_URL: "title_url",
  EXCERPT: "excerpt",
  FULL_TEXT: "full_text",
  TEXT_SELECTION: "text_selection"
};
var DESTINATIONS = {
  NEW_TOPIC: "new_topic",
  APPEND_TOPIC: "append_topic"
};
var AUTH_METHODS = {
  ADMIN_API_KEY: "admin_api_key",
  USER_API: "user_api"
};
var THEMES = {
  SYSTEM: "system",
  LIGHT: "light",
  DARK: "dark"
};
var MAX_PAYLOAD_LENGTH = 5e4;
var MAX_TITLE_LENGTH = 255;

// shared/payload.js
var TRUNCATION_NOTICE = "\n\n_(truncated by Clip to Discourse \u2014 original exceeded Discourse's 50,000 character post limit)_";
function truncateAtCodePointBoundary(value, maximumLength) {
  const truncated = value.slice(0, maximumLength);
  const finalCodeUnit = truncated.charCodeAt(truncated.length - 1);
  return finalCodeUnit >= 55296 && finalCodeUnit <= 56319 ? truncated.slice(0, -1) : truncated;
}
function truncateRaw(raw) {
  if (typeof raw !== "string") {
    return raw;
  }
  if (raw.length <= MAX_PAYLOAD_LENGTH) {
    return raw;
  }
  const noticeLength = TRUNCATION_NOTICE.length;
  return truncateAtCodePointBoundary(raw, MAX_PAYLOAD_LENGTH - noticeLength) + TRUNCATION_NOTICE;
}
function truncateTitle(title) {
  if (typeof title !== "string") {
    return title;
  }
  if (title.length <= MAX_TITLE_LENGTH) {
    return title;
  }
  return truncateAtCodePointBoundary(title, MAX_TITLE_LENGTH);
}
function parseTags(value) {
  if (typeof value !== "string" || !value.trim()) {
    return [];
  }
  const seen = /* @__PURE__ */ new Set();
  const tags = [];
  value.split(",").forEach((entry) => {
    const tag = entry.trim();
    if (tag && !seen.has(tag)) {
      seen.add(tag);
      tags.push(tag);
    }
  });
  return tags;
}
function buildPayload({ destination, title, categoryId, topicId, raw, tags, featuredLink }) {
  const trimmedRaw = truncateRaw(raw);
  const trimmedTitle = truncateTitle(title);
  if (destination === DESTINATIONS.NEW_TOPIC) {
    const payload = {
      title: trimmedTitle,
      raw: trimmedRaw
    };
    if (categoryId) {
      payload.category = Number(categoryId);
    }
    if (Array.isArray(tags) && tags.length > 0) {
      payload.tags = tags;
    }
    if (featuredLink) {
      const url = new URL(featuredLink);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
        throw new Error("Use a public HTTP or HTTPS URL as a featured link.");
      }
      payload.featured_link = url.href;
    }
    return payload;
  }
  if (destination === DESTINATIONS.APPEND_TOPIC) {
    return {
      topic_id: Number(topicId),
      raw: trimmedRaw
    };
  }
  throw new Error("Unsupported destination mode.");
}

// shared/forum-url.js
function isValidForumUrl(value) {
  if (typeof value !== "string" || !/^https:\/\/[^/]/i.test(value) || /[\\?#\s]/.test(value)) {
    return false;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.hostname.includes("*") && !url.username && !url.password;
  } catch {
    return false;
  }
}

// shared/theme.js
function normalizeTheme(value) {
  return Object.values(THEMES).includes(value) ? value : THEMES.SYSTEM;
}
function applyTheme(value) {
  document.documentElement.dataset.theme = normalizeTheme(value);
}

// shared/markdown.js
var DEFAULT_CLIP_TEMPLATES = {
  titleUrl: "### {{title}}\n{{url}}\n",
  excerpt: "### {{title}}\n{{url}}\n\n{{excerpt}}\n\n{{url}}",
  fullText: "### {{title}}\n{{url}}\n\n---\n\n{{full-text}}\n\n---\n\n{{url}}",
  textSelection: "### {{title}}\n{{url}}\n\n{{text-selection-markdown}}\n\n{{url}}"
};
function formatCodeBlock(text) {
  const trimmed = text ? text.trim() : "";
  if (!trimmed) {
    return "";
  }
  return `\`\`\`
${trimmed}
\`\`\``;
}
function normalizeToken(value) {
  return value.toLowerCase().replace(/_/g, "-");
}
function applyTemplate(template, data) {
  if (!template) {
    return "";
  }
  return template.replace(/\{\{\s*([a-zA-Z0-9_-]+)\s*\}\}/g, (match, token) => {
    const key = normalizeToken(token);
    if (!(key in data)) {
      return "";
    }
    return data[key] ?? "";
  });
}
function normalizeTitle(value) {
  return typeof value === "string" ? value.trim() : "";
}
function fallbackTitle() {
  const timestamp = (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
  return `${timestamp} Clipped with Clip To Discourse`;
}
function buildTemplateData({
  title,
  url,
  excerpt,
  excerptPlain,
  fullText,
  fullTextPlain,
  selectionText,
  selectionMarkdown
}) {
  const now = /* @__PURE__ */ new Date();
  const date = now.toISOString().slice(0, 10);
  const datetime = now.toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
  const safeUrl = url || "";
  const safeTitle = normalizeTitle(title) || fallbackTitle();
  const safeExcerpt = excerpt ? excerpt.trim() : "";
  const safeExcerptPlain = excerptPlain ? excerptPlain.trim() : "";
  const safeFullText = fullText ? fullText.trim() : "";
  const safeFullTextPlain = fullTextPlain ? fullTextPlain.trim() : "";
  const safeSelectionPlain = selectionText ? selectionText.trim() : "";
  const safeSelectionMarkdown = selectionMarkdown ? selectionMarkdown.trim() : "";
  return {
    title: safeTitle,
    url: safeUrl,
    date,
    datetime,
    excerpt: safeExcerpt,
    "excerpt-plain": safeExcerptPlain,
    "full-text": safeFullText,
    "full-text-markdown": formatCodeBlock(safeFullText),
    "full-text-plain": safeFullTextPlain,
    "text-selection": safeSelectionPlain,
    "text-selection-markdown": safeSelectionMarkdown || safeSelectionPlain
  };
}
function buildTitleTemplateData(title) {
  const now = /* @__PURE__ */ new Date();
  const date = now.toISOString().slice(0, 10);
  const datetime = now.toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC");
  return {
    title: normalizeTitle(title) || fallbackTitle(),
    date,
    datetime
  };
}
function applyTitleTemplate(template, title) {
  const safeTemplate = template && template.includes("{{title}}") ? template : "Clip: {{title}}";
  const result = applyTemplate(safeTemplate, buildTitleTemplateData(title));
  return truncateTitle(result);
}
function buildMarkdown({
  title,
  url,
  clipStyle,
  excerpt,
  excerptPlain,
  fullText,
  fullTextPlain,
  selectionText,
  selectionMarkdown,
  templates = {}
}) {
  const data = buildTemplateData({
    title,
    url,
    excerpt,
    excerptPlain,
    fullText,
    fullTextPlain,
    selectionText,
    selectionMarkdown
  });
  if (clipStyle === CLIP_STYLES.TITLE_URL) {
    const template = templates.titleUrl || DEFAULT_CLIP_TEMPLATES.titleUrl;
    return applyTemplate(template, data);
  }
  if (clipStyle === CLIP_STYLES.EXCERPT) {
    const template = templates.excerpt || DEFAULT_CLIP_TEMPLATES.excerpt;
    return applyTemplate(template, data);
  }
  if (clipStyle === CLIP_STYLES.FULL_TEXT) {
    const template = templates.fullText || DEFAULT_CLIP_TEMPLATES.fullText;
    return applyTemplate(template, data);
  }
  if (clipStyle === CLIP_STYLES.TEXT_SELECTION) {
    const template = templates.textSelection || DEFAULT_CLIP_TEMPLATES.textSelection;
    return applyTemplate(template, data);
  }
  throw new Error("Unsupported clip style.");
}

// shared/storage-lock.js
var queues = /* @__PURE__ */ new Map();
async function withStorageLock(name, task) {
  if (globalThis.navigator?.locks?.request) {
    return navigator.locks.request(name, task);
  }
  const previous = queues.get(name) ?? Promise.resolve();
  const run = previous.catch(() => {
  }).then(task);
  queues.set(name, run);
  try {
    return await run;
  } finally {
    if (queues.get(name) === run) queues.delete(name);
  }
}

// shared/settings.js
var EMPTY_FORUM_FIELDS = {
  apiUsername: "",
  apiKey: "",
  userApiKey: "",
  userApiClientId: "",
  defaultCategoryId: "",
  defaultTopicId: "",
  defaultTags: ""
};
var DEFAULT_PROFILE = {
  id: "",
  name: "Default",
  baseUrl: "",
  authMethod: AUTH_METHODS.USER_API,
  ...EMPTY_FORUM_FIELDS,
  defaultClipStyle: CLIP_STYLES.TITLE_URL,
  defaultDestination: DESTINATIONS.NEW_TOPIC,
  titleTemplate: "Clip: {{title}}",
  // Defaults must survive the same trimming as stored templates on re-read.
  titleUrlTemplate: DEFAULT_CLIP_TEMPLATES.titleUrl.trim(),
  excerptTemplate: DEFAULT_CLIP_TEMPLATES.excerpt.trim(),
  fullTextTemplate: DEFAULT_CLIP_TEMPLATES.fullText.trim(),
  textSelectionTemplate: DEFAULT_CLIP_TEMPLATES.textSelection.trim()
};
var DEFAULT_GLOBAL_SETTINGS = {
  useFaviconForIcon: false,
  theme: THEMES.SYSTEM
};
function isProfileConnected(profile) {
  if (!isValidForumUrl(profile?.baseUrl)) {
    return false;
  }
  if (profile.authMethod === AUTH_METHODS.USER_API) {
    return Boolean(profile.userApiKey);
  }
  return Boolean(profile.apiUsername && profile.apiKey);
}
var LEGACY_KEYS = [
  "baseUrl",
  "apiUsername",
  "apiKey",
  "defaultClipStyle",
  "defaultDestination",
  "defaultCategoryId",
  "defaultTopicId",
  "titleTemplate"
];
function generateId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `profile_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}
function normalizeBaseUrl(value) {
  if (!value) {
    return "";
  }
  const trimmed = value.trim();
  return trimmed.replace(/\/+$/, "");
}
function normalizeString(value) {
  return typeof value === "string" ? value.trim() : "";
}
function normalizeAuthMethod(profile) {
  if (profile.authMethod === AUTH_METHODS.ADMIN_API_KEY || profile.authMethod === AUTH_METHODS.USER_API) {
    return profile.authMethod;
  }
  if (normalizeString(profile.userApiKey)) {
    return AUTH_METHODS.USER_API;
  }
  if (normalizeString(profile.apiUsername) || normalizeString(profile.apiKey)) {
    return AUTH_METHODS.ADMIN_API_KEY;
  }
  return DEFAULT_PROFILE.authMethod;
}
function normalizeProfile(profile) {
  return {
    ...DEFAULT_PROFILE,
    ...profile,
    id: profile.id || generateId(),
    name: normalizeString(profile.name) || DEFAULT_PROFILE.name,
    baseUrl: normalizeBaseUrl(profile.baseUrl),
    authMethod: normalizeAuthMethod(profile),
    apiUsername: normalizeString(profile.apiUsername),
    apiKey: normalizeString(profile.apiKey),
    userApiKey: normalizeString(profile.userApiKey),
    userApiClientId: normalizeString(profile.userApiClientId),
    defaultClipStyle: profile.defaultClipStyle || DEFAULT_PROFILE.defaultClipStyle,
    defaultDestination: profile.defaultDestination || DEFAULT_PROFILE.defaultDestination,
    defaultCategoryId: normalizeString(profile.defaultCategoryId),
    defaultTopicId: normalizeString(profile.defaultTopicId),
    defaultTags: normalizeString(profile.defaultTags),
    titleTemplate: normalizeString(profile.titleTemplate) || DEFAULT_PROFILE.titleTemplate,
    titleUrlTemplate: normalizeString(profile.titleUrlTemplate) || DEFAULT_PROFILE.titleUrlTemplate,
    excerptTemplate: normalizeString(profile.excerptTemplate) || DEFAULT_PROFILE.excerptTemplate,
    fullTextTemplate: normalizeString(profile.fullTextTemplate) || DEFAULT_PROFILE.fullTextTemplate,
    textSelectionTemplate: normalizeString(profile.textSelectionTemplate) || DEFAULT_PROFILE.textSelectionTemplate
  };
}
function createProfile(overrides = {}) {
  return normalizeProfile({
    ...overrides,
    id: overrides.id || generateId()
  });
}
function withProfilesLock(task) {
  return withStorageLock("clip-to-discourse-profiles", task);
}
async function readState() {
  const localData = await chrome.storage.local.get(null);
  const syncData = await chrome.storage.sync.get(null);
  const useFaviconForIcon = typeof syncData.useFaviconForIcon === "boolean" ? syncData.useFaviconForIcon : DEFAULT_GLOBAL_SETTINGS.useFaviconForIcon;
  const theme = normalizeTheme(syncData.theme);
  if (Array.isArray(localData.profiles) && localData.profiles.length > 0) {
    const profiles = localData.profiles.map(normalizeProfile);
    const authMethodsChanged = profiles.some((profile, index) => profile.authMethod !== localData.profiles[index].authMethod);
    const activeProfileId = profiles.some((profile) => profile.id === localData.activeProfileId) ? localData.activeProfileId : profiles[0].id;
    const needsRepair = activeProfileId !== localData.activeProfileId || syncData.useFaviconForIcon === void 0 || syncData.theme !== theme || authMethodsChanged;
    return { source: "local", syncData, profiles, activeProfileId, useFaviconForIcon, theme, needsRepair };
  }
  if (Array.isArray(syncData.profiles) && syncData.profiles.length > 0) {
    const profiles = syncData.profiles.map(normalizeProfile);
    const activeProfileId = profiles.some((profile) => profile.id === syncData.activeProfileId) ? syncData.activeProfileId : profiles[0].id;
    return { source: "sync-migrate", syncData, profiles, activeProfileId, useFaviconForIcon, theme, needsRepair: true };
  }
  return { source: "legacy-migrate", syncData, profiles: null, activeProfileId: "", useFaviconForIcon, theme, needsRepair: true };
}
function getGlobalSettingsRepairs(syncData, useFaviconForIcon, theme) {
  const updates = {};
  if (syncData.useFaviconForIcon === void 0) {
    updates.useFaviconForIcon = useFaviconForIcon;
  }
  if (syncData.theme !== theme) {
    updates.theme = theme;
  }
  return updates;
}
async function loadStateLocked() {
  const state = await readState();
  const { useFaviconForIcon, theme } = state;
  if (state.source === "local") {
    if (state.needsRepair) {
      await chrome.storage.local.set({
        profiles: state.profiles,
        activeProfileId: state.activeProfileId
      });
      const globalRepairs2 = getGlobalSettingsRepairs(state.syncData, useFaviconForIcon, theme);
      if (Object.keys(globalRepairs2).length > 0) {
        await chrome.storage.sync.set(globalRepairs2);
      }
    }
    return { profiles: state.profiles, activeProfileId: state.activeProfileId, useFaviconForIcon, theme };
  }
  if (state.source === "sync-migrate") {
    await chrome.storage.local.set({
      profiles: state.profiles,
      activeProfileId: state.activeProfileId
    });
    await chrome.storage.sync.remove(["profiles", "activeProfileId"]);
    const globalRepairs2 = getGlobalSettingsRepairs(state.syncData, useFaviconForIcon, theme);
    if (Object.keys(globalRepairs2).length > 0) {
      await chrome.storage.sync.set(globalRepairs2);
    }
    return { profiles: state.profiles, activeProfileId: state.activeProfileId, useFaviconForIcon, theme };
  }
  const legacyProfile = createProfile({
    name: "Default",
    baseUrl: state.syncData.baseUrl,
    apiUsername: state.syncData.apiUsername,
    apiKey: state.syncData.apiKey,
    defaultClipStyle: state.syncData.defaultClipStyle,
    defaultDestination: state.syncData.defaultDestination,
    defaultCategoryId: state.syncData.defaultCategoryId,
    defaultTopicId: state.syncData.defaultTopicId,
    titleTemplate: state.syncData.titleTemplate
  });
  const profiles = [legacyProfile];
  const activeProfileId = legacyProfile.id;
  await chrome.storage.local.set({ profiles, activeProfileId });
  await chrome.storage.sync.remove(LEGACY_KEYS);
  const globalRepairs = getGlobalSettingsRepairs(state.syncData, useFaviconForIcon, theme);
  if (Object.keys(globalRepairs).length > 0) {
    await chrome.storage.sync.set(globalRepairs);
  }
  return { profiles, activeProfileId, useFaviconForIcon, theme };
}
async function loadState() {
  const state = await readState();
  if (state.profiles && !state.needsRepair) {
    return { profiles: state.profiles, activeProfileId: state.activeProfileId, useFaviconForIcon: state.useFaviconForIcon, theme: state.theme };
  }
  return withProfilesLock(loadStateLocked);
}
async function getSettingsState() {
  const state = await loadState();
  const activeProfile = state.profiles.find((profile) => profile.id === state.activeProfileId);
  return {
    ...state,
    activeProfile
  };
}
async function saveGlobalSettings(partial) {
  const updates = {};
  if (typeof partial.useFaviconForIcon === "boolean") {
    updates.useFaviconForIcon = partial.useFaviconForIcon;
  }
  if (typeof partial.theme === "string") {
    updates.theme = normalizeTheme(partial.theme);
  }
  if (Object.keys(updates).length > 0) {
    await chrome.storage.sync.set(updates);
  }
}
async function setActiveProfile(profileId) {
  await withProfilesLock(async () => {
    const state = await loadStateLocked();
    const exists = state.profiles.some((profile) => profile.id === profileId);
    if (!exists) {
      throw new Error("Selected profile does not exist.");
    }
    await chrome.storage.local.set({ activeProfileId: profileId });
  });
}
async function cacheProfileIcon(profile, dataUrl) {
  await withProfilesLock(async () => {
    const { profiles, faviconCache = {} } = await chrome.storage.local.get(["profiles", "faviconCache"]);
    if (!profiles?.some(({ id, baseUrl }) => id === profile.id && baseUrl === profile.baseUrl)) return;
    faviconCache[profile.id] = { baseUrl: profile.baseUrl, dataUrl };
    await chrome.storage.local.set({ faviconCache });
  });
}
async function withoutProfileIcon(profileId) {
  const { faviconCache = {} } = await chrome.storage.local.get("faviconCache");
  delete faviconCache[profileId];
  return faviconCache;
}
async function writeProfileUpdate(state, profileId, partial, expected) {
  const index = state.profiles.findIndex(({ id }) => id === profileId);
  if (index === -1) throw new Error("Profile no longer exists.");
  const current = state.profiles[index];
  if (expected && Object.keys(DEFAULT_PROFILE).some((key) => current[key] !== expected[key])) {
    throw new Error("This profile changed in another tab. Reload Settings before saving.");
  }
  const changedForum = Object.hasOwn(partial, "baseUrl") && normalizeBaseUrl(partial.baseUrl) !== current.baseUrl;
  const saved = normalizeProfile({
    ...current,
    ...changedForum ? EMPTY_FORUM_FIELDS : {},
    ...partial,
    id: profileId
  });
  const updates = { profiles: state.profiles.with(index, saved) };
  if (changedForum) updates.faviconCache = await withoutProfileIcon(profileId);
  await chrome.storage.local.set(updates);
  return saved;
}
async function saveProfile(profileId, partial, expected) {
  return withProfilesLock(async () => {
    const state = await loadStateLocked();
    return writeProfileUpdate(state, profileId, partial, expected);
  });
}
async function addProfile(partial = {}) {
  return withProfilesLock(async () => {
    const state = await loadStateLocked();
    const profile = createProfile(partial);
    const profiles = [...state.profiles, profile];
    await chrome.storage.local.set({ profiles, activeProfileId: profile.id });
    return profile;
  });
}
async function duplicateProfile(profileId) {
  return withProfilesLock(async () => {
    const state = await loadStateLocked();
    const source = state.profiles.find((profile2) => profile2.id === profileId);
    if (!source) {
      throw new Error("Profile no longer exists.");
    }
    const profile = createProfile({
      ...source,
      id: "",
      name: `${source.name} copy`
    });
    const profiles = [...state.profiles, profile];
    await chrome.storage.local.set({ profiles, activeProfileId: profile.id });
    return profile;
  });
}
async function deleteProfile(profileId) {
  await withProfilesLock(async () => {
    const state = await loadStateLocked();
    if (state.profiles.length <= 1) {
      throw new Error("At least one profile is required.");
    }
    const profiles = state.profiles.filter((profile) => profile.id !== profileId);
    const activeProfileId = profiles.some((profile) => profile.id === state.activeProfileId) ? state.activeProfileId : profiles[0].id;
    const faviconCache = await withoutProfileIcon(profileId);
    await chrome.storage.local.set({ profiles, activeProfileId, faviconCache });
  });
}

// shared/destination.js
function positiveId(value, label) {
  const text = String(value).trim();
  const id = Number(text);
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(id) || id < 1) {
    throw new Error(`${label} must be a positive number.`);
  }
  return id;
}
function topicIdFromInput(value, baseUrl) {
  const text = value.trim();
  if (/^\d+$/.test(text)) return positiveId(text, "Topic ID");
  const invalid = "Enter a topic ID or paste a Discourse topic link.";
  if (!/^https?:\/\//i.test(text) || /[\s\\]/.test(text)) throw new Error(invalid);
  let link;
  let site;
  try {
    link = new URL(text);
    site = new URL(baseUrl);
  } catch {
    throw new Error(invalid);
  }
  const basePath = site.pathname.replace(/\/+$/, "");
  const prefix = `${basePath}/t/`;
  if (link.origin !== site.origin || link.username || link.password || !link.pathname.startsWith(prefix)) {
    throw new Error(`Use a topic link from ${site.host}${basePath} or switch profiles.`);
  }
  const path = link.pathname.slice(prefix.length).replace(/\/$/, "");
  const match = path.match(/^(\d+)(?:\/\d+)?$/) || path.match(/^[^/]+\/(\d+)(?:\/\d+)?$/);
  if (!match) throw new Error(invalid);
  return positiveId(match[1], "Topic ID");
}

// shared/discourse.js
var TransientForumError = class extends Error {
};
async function forumRequest(baseUrl, path, options) {
  if (!isValidForumUrl(baseUrl)) {
    throw new Error("Enter a valid HTTPS forum address in Settings and reconnect.");
  }
  try {
    return await fetch(`${baseUrl}${path}`, { ...options, redirect: "error" });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new TransientForumError(
      "Could not reach the forum. Check your network connection and the forum address in Settings. If the site redirects, use its final HTTPS address.",
      { cause: error }
    );
  }
}
async function readForumObject(response, operation) {
  await checkResponse(response, operation);
  let data;
  try {
    data = await response.json();
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    if (error instanceof TypeError) {
      throw new TransientForumError(`Could not finish ${operation}. Check your network connection.`, { cause: error });
    }
    throw unreadableResponse(operation, error);
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw unreadableResponse(operation);
  return data;
}
function unreadableResponse(operation, cause) {
  return new Error(
    `Could not read the forum response while ${operation}. Check the forum address in Settings. A login page or proxy may be blocking access.`,
    { cause }
  );
}
async function getTopicTitle(profile, topicId, signal) {
  const id = positiveId(topicId, "Topic ID");
  const response = await forumRequest(profile.baseUrl, `/t/${id}.json`, {
    headers: buildAuthHeaders(profile),
    signal
  });
  if (!response.ok) return "";
  const topic = await readForumObject(response, "looking up the topic");
  return topic.id === id && typeof topic.title === "string" ? topic.title : "";
}
function buildAuthHeaders({ authMethod, apiUsername, apiKey, userApiKey, userApiClientId }) {
  const effectiveAuthMethod = authMethod || (userApiKey ? AUTH_METHODS.USER_API : AUTH_METHODS.ADMIN_API_KEY);
  if (effectiveAuthMethod === AUTH_METHODS.USER_API) {
    if (!userApiKey) {
      throw new Error("Missing User API key. Update settings first.");
    }
    const headers = {
      "User-Api-Key": userApiKey
    };
    if (userApiClientId) {
      headers["User-Api-Client-Id"] = userApiClientId;
    }
    return headers;
  }
  if (!apiKey) {
    throw new Error("Missing API key. Update settings first.");
  }
  if (!apiUsername) {
    throw new Error("Missing API username. Update settings first.");
  }
  return {
    "Api-Key": apiKey,
    "Api-Username": apiUsername
  };
}
async function extractErrorMessage(response) {
  try {
    const data = await response.json();
    const errors = data?.errors || data?.error;
    if (typeof errors === "string") return errors;
    if (Array.isArray(errors)) return errors.filter((message) => typeof message === "string").join(", ");
  } catch (error) {
    if (error?.name === "AbortError") throw error;
  }
  return response.statusText || "";
}
async function checkResponse(response, context) {
  if (response.ok) return;
  const detail = await extractErrorMessage(response);
  const normalized = detail.toLowerCase();
  let guidance;
  if (normalized.includes("scope") || normalized.includes("not permitted")) {
    guidance = "The available User API scopes are insufficient. Ask the site administrator to enable both read and write in 'allow user API key scopes', then authorize again.";
  } else if (normalized.includes("unable to issue user api keys") || normalized.includes("trust level") || normalized.includes("allowed group")) {
    guidance = "This account is not allowed to create User API keys. Ask the site administrator to enable User API keys and include your group in 'user API key allowed groups'.";
  } else if (normalized.includes("redirect")) {
    guidance = "The site rejected the authorization callback. Current sites should use device authorization; on older sites an administrator must allow the redirect URL shown in Authorization details.";
  } else if (normalized.includes("expired") || response.status === 410) {
    guidance = "The authorization or credential has expired. Start authorization again.";
  } else if (response.status === 401) {
    guidance = "Discourse rejected the stored credential. It may have been revoked or expired; authorize this profile again.";
  } else if (response.status === 403) {
    guidance = context === "posting" ? "Discourse accepted the credential but refused this action. Check that the account can post to the selected category or topic and that write scope is enabled." : "Discourse refused this authorization request. Check User API scopes, allowed groups, and the account's site permissions.";
  } else if (response.status === 404) {
    guidance = "The expected Discourse API endpoint was not found. Check the forum address in Settings and confirm the site supports this request.";
  } else if (response.status === 429) {
    guidance = "Discourse is rate-limiting requests. Wait a few minutes before trying again.";
  } else if (response.status >= 500) {
    guidance = "The Discourse site encountered a server error. Retry later or ask the site administrator to inspect the server logs.";
  } else {
    guidance = "Discourse rejected the request. Check the forum address in Settings, authentication method, account permissions, and selected destination.";
  }
  const message = `${guidance} Server response: ${detail || `HTTP ${response.status}`}`;
  if (response.status === 408 || response.status === 429 || response.status >= 500) {
    throw new TransientForumError(message);
  }
  throw new Error(message);
}
async function createPost({
  baseUrl,
  authMethod,
  apiUsername,
  apiKey,
  userApiKey,
  userApiClientId,
  payload
}) {
  const response = await forumRequest(baseUrl, "/posts.json", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...buildAuthHeaders({ authMethod, apiUsername, apiKey, userApiKey, userApiClientId })
    },
    body: JSON.stringify(payload)
  });
  await checkResponse(response, "posting");
  try {
    return await response.json() ?? {};
  } catch {
    return {};
  }
}
async function testConnection({
  baseUrl,
  authMethod,
  apiUsername,
  apiKey,
  userApiKey,
  userApiClientId
}) {
  const response = await forumRequest(baseUrl, "/session/current.json", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...buildAuthHeaders({ authMethod, apiUsername, apiKey, userApiKey, userApiClientId })
    }
  });
  const data = await readForumObject(response, "testing the connection");
  const username = data.current_user?.username || data.user?.username;
  return { data, username: typeof username === "string" ? username.trim() : "" };
}
async function listCategories({
  baseUrl,
  authMethod,
  apiUsername,
  apiKey,
  userApiKey,
  userApiClientId
}) {
  const response = await forumRequest(baseUrl, "/site.json", {
    method: "GET",
    headers: {
      "Accept": "application/json",
      ...buildAuthHeaders({ authMethod, apiUsername, apiKey, userApiKey, userApiClientId })
    }
  });
  const data = await readForumObject(response, "loading categories");
  const entries = Array.isArray(data.categories) ? data.categories : data.category_list?.categories;
  if (!Array.isArray(entries)) {
    throw new Error("Discourse returned an unexpected category response. The site may need to be updated.");
  }
  const categories = entries.filter(
    (category) => Number.isSafeInteger(category?.id) && category.id > 0 && typeof category.name === "string" && category.name.trim()
  );
  const namesById = new Map(categories.map((category) => [category.id, category.name]));
  const featured = new Set(Array.isArray(data.topic_featured_link_allowed_category_ids) ? data.topic_featured_link_allowed_category_ids : []);
  return categories.map((category) => ({
    id: category.id,
    ...featured.has(category.id) ? { allowsFeaturedLink: true } : {},
    name: category.parent_category_id && namesById.has(category.parent_category_id) ? `${namesById.get(category.parent_category_id)} / ${category.name}` : category.name
  })).sort((left, right) => left.name.localeCompare(right.name));
}
async function listTags({
  baseUrl,
  authMethod,
  apiUsername,
  apiKey,
  userApiKey,
  userApiClientId,
  signal
}) {
  const response = await forumRequest(baseUrl, "/tags.json", {
    method: "GET",
    signal,
    headers: {
      "Accept": "application/json",
      ...buildAuthHeaders({ authMethod, apiUsername, apiKey, userApiKey, userApiClientId })
    }
  });
  const data = await readForumObject(response, "loading tags");
  if (!Array.isArray(data.tags)) {
    throw new Error("Discourse returned an unexpected tag response. The site may need to be updated.");
  }
  const countByName = /* @__PURE__ */ new Map();
  function addTags(tags) {
    if (!Array.isArray(tags)) return;
    for (const tag of tags) {
      if (tag?.pm_only) continue;
      const name = [tag?.name, tag?.text, tag?.id].find((value) => typeof value === "string" && value.trim())?.trim();
      if (!name || name.includes(",")) continue;
      const count = Number.isFinite(tag.count) ? tag.count : 0;
      countByName.set(name, Math.max(countByName.get(name) ?? 0, count));
    }
  }
  addTags(data.tags);
  for (const groups of [data.extras?.tag_groups, data.extras?.categories]) {
    if (Array.isArray(groups)) {
      for (const group of groups) addTags(group?.tags);
    }
  }
  return Array.from(countByName.entries()).sort(([leftName, leftCount], [rightName, rightCount]) => rightCount - leftCount || leftName.localeCompare(rightName)).map(([name]) => name);
}
async function checkUserApiVersion({ baseUrl }) {
  const response = await forumRequest(baseUrl, "/user-api-key/new", { method: "HEAD" });
  if (response.status === 404) {
    throw new Error(
      "This Discourse instance does not support the User API key flow. Use an Admin API key instead."
    );
  }
  await checkResponse(response, "support check");
  return {
    version: response.headers.get("Auth-Api-Version") || response.headers.get("auth-api-version") || "",
    supportsDeviceCode: response.headers.get("Auth-Api-Device-Code")?.toLowerCase() === "true"
  };
}
async function createUserApiDeviceRequest({
  baseUrl,
  applicationName,
  clientId,
  scopes,
  nonce,
  publicKey,
  expiresInSeconds
}) {
  const response = await forumRequest(baseUrl, "/user-api-key/device.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      application_name: applicationName,
      client_id: clientId,
      scopes,
      nonce,
      public_key: publicKey,
      padding: "oaep",
      ...expiresInSeconds ? { expires_in_seconds: expiresInSeconds } : {}
    })
  });
  const data = await readForumObject(response, "starting authorization");
  const required = [data.device_code, data.user_code, data.verification_uri];
  const timings = [data.interval, data.expires_in];
  const validDelay = (seconds) => seconds == null || Number.isFinite(seconds) && seconds > 0 && seconds * 1e3 <= 2 ** 31 - 1;
  if (!required.every((value) => typeof value === "string" && value.trim()) || !timings.every(validDelay)) {
    throw new Error("Discourse returned invalid device authorization details. Check the forum address in Settings.");
  }
  return data;
}
async function pollUserApiDeviceRequest({ baseUrl, deviceCode }) {
  const response = await forumRequest(baseUrl, "/user-api-key/device/poll.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ device_code: deviceCode })
  });
  const data = await readForumObject(response, "checking authorization");
  if (typeof data.status !== "string" || !data.status) {
    throw new Error("Discourse did not return an authorization status. Try authorizing again.");
  }
  if (data.status === "authorized" && (typeof data.payload !== "string" || !data.payload)) {
    throw new Error("Discourse approved access but did not return a credential. Try authorizing again.");
  }
  return data;
}
async function revokeUserApiKey({ baseUrl, userApiKey, userApiClientId }) {
  if (!userApiKey) {
    throw new Error("Missing User API key.");
  }
  const headers = {
    "Content-Type": "application/json",
    "User-Api-Key": userApiKey
  };
  if (userApiClientId) {
    headers["User-Api-Client-Id"] = userApiClientId;
  }
  const response = await forumRequest(baseUrl, "/user-api-key/revoke", {
    method: "POST",
    headers
  });
  await checkResponse(response, "revocation");
}

export {
  CLIP_STYLES,
  DESTINATIONS,
  AUTH_METHODS,
  MAX_PAYLOAD_LENGTH,
  parseTags,
  buildPayload,
  normalizeTitle,
  fallbackTitle,
  applyTitleTemplate,
  buildMarkdown,
  isValidForumUrl,
  withStorageLock,
  applyTheme,
  EMPTY_FORUM_FIELDS,
  isProfileConnected,
  normalizeBaseUrl,
  getSettingsState,
  saveGlobalSettings,
  setActiveProfile,
  cacheProfileIcon,
  saveProfile,
  addProfile,
  duplicateProfile,
  deleteProfile,
  positiveId,
  topicIdFromInput,
  TransientForumError,
  getTopicTitle,
  createPost,
  testConnection,
  listCategories,
  listTags,
  checkUserApiVersion,
  createUserApiDeviceRequest,
  pollUserApiDeviceRequest,
  revokeUserApiKey
};
