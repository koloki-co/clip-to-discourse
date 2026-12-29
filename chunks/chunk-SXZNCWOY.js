import {
  AUTH_METHODS,
  cacheProfileIcon,
  isProfileConnected,
  withStorageLock
} from "./chunk-4DI5V7YN.js";

// shared/favicon.js
var CACHE_KEY = "faviconCache";
var ICON_SIZES = [16, 32];
function createCanvas(size) {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(size, size);
  }
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return canvas;
}
function getCanvasContext(canvas) {
  return canvas.getContext("2d");
}
function isDecodableImageType(contentType) {
  if (!contentType) {
    return false;
  }
  const type = contentType.split(";")[0].trim().toLowerCase();
  if (!type.startsWith("image/")) {
    return false;
  }
  return type !== "image/svg+xml";
}
function isUsableImageBlob(blob) {
  return Boolean(blob) && blob.size > 0 && isDecodableImageType(blob.type);
}
async function loadImageFromBlob(blob) {
  return createImageBitmap(blob);
}
async function blobToImageDataMap(blob) {
  const img = await loadImageFromBlob(blob);
  const imageDataMap = {};
  ICON_SIZES.forEach((size) => {
    const canvas = createCanvas(size);
    const ctx = getCanvasContext(canvas);
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);
    imageDataMap[size] = ctx.getImageData(0, 0, size, size);
  });
  return imageDataMap;
}
async function dataUrlToImageDataMap(dataUrl) {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  return blobToImageDataMap(blob);
}
function restoreDefaultIcon() {
  const icons = chrome.runtime.getManifest().action.default_icon;
  const path = Object.fromEntries(Object.entries(icons).map(([size, file]) => [size, `/${file}`]));
  return chrome.action.setIcon({ path });
}
async function getCachedDataUrl(profile) {
  const data = await chrome.storage.local.get(CACHE_KEY);
  const entry = data[CACHE_KEY]?.[profile.id];
  return entry?.baseUrl === profile.baseUrl ? entry.dataUrl : void 0;
}
async function fetchFaviconBlob(baseUrl) {
  const normalized = baseUrl.replace(/\/+$/, "");
  const faviconUrl = `${normalized}/favicon.ico`;
  try {
    const response = await fetch(faviconUrl, { redirect: "error" });
    if (response.ok && isDecodableImageType(response.headers.get("content-type"))) {
      const blob = await response.blob();
      if (isUsableImageBlob(blob)) {
        return blob;
      }
    }
  } catch {
  }
  try {
    const response = await fetch(normalized, { redirect: "error" });
    if (!response.ok) return null;
    const html = await response.text();
    const match = html.match(/<link[^>]*rel=["'][^"']*\bicon\b[^"']*["'][^>]*>/i);
    if (!match) return null;
    const hrefMatch = match[0].match(/href=["']([^"']+)["']/i);
    if (!hrefMatch) return null;
    const href = hrefMatch[1];
    const iconUrl = new URL(href, `${normalized}/`);
    if (iconUrl.protocol !== "https:" || iconUrl.origin !== new URL(normalized).origin) return null;
    const iconResponse = await fetch(iconUrl, { redirect: "error" });
    if (!iconResponse.ok) return null;
    if (!isDecodableImageType(iconResponse.headers.get("content-type"))) return null;
    const iconBlob = await iconResponse.blob();
    return isUsableImageBlob(iconBlob) ? iconBlob : null;
  } catch {
    return null;
  }
}
async function blobToDataUrl(blob) {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  const base64 = btoa(binary);
  const mimeType = blob.type || "image/png";
  return `data:${mimeType};base64,${base64}`;
}
async function updateActionIconForProfile(profile, useFavicon) {
  if (!isProfileConnected(profile)) {
    await restoreDefaultIcon();
    await chrome.action.setTitle({ title: "Clip To Discourse - copy Markdown or connect a forum" });
    return;
  }
  await chrome.action.setTitle({ title: "Clip To Discourse" });
  if (!useFavicon) {
    return restoreDefaultIcon();
  }
  const cachedDataUrl = await getCachedDataUrl(profile);
  if (typeof cachedDataUrl === "string" && cachedDataUrl.startsWith("data:image/")) {
    try {
      const imageData2 = await dataUrlToImageDataMap(cachedDataUrl);
      await chrome.action.setIcon({ imageData: imageData2 });
      return;
    } catch {
    }
  }
  const blob = await fetchFaviconBlob(profile.baseUrl);
  if (!blob) {
    return restoreDefaultIcon();
  }
  let imageData;
  try {
    imageData = await blobToImageDataMap(blob);
  } catch {
    return restoreDefaultIcon();
  }
  await chrome.action.setIcon({ imageData });
  const dataUrl = await blobToDataUrl(blob);
  await cacheProfileIcon(profile, dataUrl);
}

// shared/recent.js
async function fingerprint(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
async function sessionKey(profile) {
  const credential = profile.authMethod === AUTH_METHODS.ADMIN_API_KEY ? [profile.apiUsername, profile.apiKey] : [profile.userApiKey, profile.userApiClientId];
  const account = await fingerprint(JSON.stringify([
    profile.id,
    profile.baseUrl,
    profile.authMethod,
    ...credential
  ]));
  return `recent-${account}`;
}
async function recentClips(profile, url) {
  const key = await sessionKey(profile);
  const { [key]: history } = await chrome.storage.session.get(key);
  return {
    topics: history?.topics ?? [],
    duplicate: history?.pages.includes(await fingerprint(url)) ?? false
  };
}
function mostRecent(value, previous, limit) {
  return [value, ...previous.filter((item) => item !== value)].slice(0, limit);
}
async function withHistoryLock(profile, task) {
  const key = await sessionKey(profile);
  return withStorageLock(`clip-to-discourse-${key}`, () => task(key));
}
function rememberClip(profile, url, topicId) {
  return withHistoryLock(profile, async (key) => {
    const page = await fingerprint(url);
    const { [key]: previous } = await chrome.storage.session.get(key);
    const topics = previous?.topics ?? [];
    await chrome.storage.session.set({
      [key]: {
        pages: mostRecent(page, previous?.pages ?? [], 50),
        topics: Number.isSafeInteger(topicId) && topicId > 0 ? mostRecent(topicId, topics, 5) : topics
      }
    });
  });
}
function clearRecent(profile) {
  return withHistoryLock(profile, (key) => chrome.storage.session.remove(key));
}

export {
  updateActionIconForProfile,
  recentClips,
  rememberClip,
  clearRecent
};
