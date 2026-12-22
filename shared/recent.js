// SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { AUTH_METHODS } from "./constants.js";

// Session storage is cleared on restart. Keep only fingerprints of the
// source URL and connection, plus IDs for the recent destination picker.
async function fingerprint(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function sessionKey(profile) {
  const credential = profile.authMethod === AUTH_METHODS.ADMIN_API_KEY
    ? [profile.apiUsername, profile.apiKey] : [profile.userApiKey, profile.userApiClientId];
  const account = await fingerprint(JSON.stringify([
    profile.id, profile.baseUrl, profile.authMethod, ...credential
  ]));
  return `recent-${account}`;
}

export async function recentClips(profile, url) {
  const key = await sessionKey(profile);
  const { [key]: history } = await chrome.storage.session.get(key);
  return {
    topics: history?.topics ?? [],
    duplicate: history?.pages.includes(await fingerprint(url)) ?? false
  };
}

function mostRecent(value, previous, limit) {
  return [value, ...previous.filter(item => item !== value)].slice(0, limit);
}

export async function rememberClip(profile, url, topicId) {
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

export async function clearRecent(profile) {
  await chrome.storage.session.remove(await sessionKey(profile));
}
