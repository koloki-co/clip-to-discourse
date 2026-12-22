// SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

export function positiveId(value, label) {
  const text = String(value).trim();
  const id = Number(text);
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(id) || id < 1) {
    throw new Error(`${label} must be a positive number.`);
  }
  return id;
}

// Parse locally. Never follow a pasted link or forward its query string.
export function topicIdFromInput(value, baseUrl) {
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
  // /t/123, /t/123/4, /t/slug/123 and /t/slug/123/4. The final
  // post number identifies a position in the thread, never the destination.
  const path = link.pathname.slice(prefix.length).replace(/\/$/, "");
  const match = path.match(/^(\d+)(?:\/\d+)?$/) || path.match(/^[^/]+\/(\d+)(?:\/\d+)?$/);
  if (!match) throw new Error(invalid);
  return positiveId(match[1], "Topic ID");
}
