import {
  AUTH_METHODS,
  withStorageLock
} from "./chunk-UQUPL6SO.js";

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
  recentClips,
  rememberClip,
  clearRecent
};
