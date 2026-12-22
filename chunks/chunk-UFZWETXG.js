import {
  AUTH_METHODS
} from "./chunk-37YLC7IY.js";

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
async function rememberClip(profile, url, topicId) {
  const key = await sessionKey(profile);
  const page = await fingerprint(url);
  const { [key]: previous } = await chrome.storage.session.get(key);
  const topics = previous?.topics ?? [];
  await chrome.storage.session.set({
    [key]: {
      pages: mostRecent(page, previous?.pages ?? [], 50),
      topics: Number.isSafeInteger(topicId) && topicId > 0 ? mostRecent(topicId, topics, 5) : topics
    }
  });
}
async function clearRecent(profile) {
  await chrome.storage.session.remove(await sessionKey(profile));
}

export {
  recentClips,
  rememberClip,
  clearRecent
};
