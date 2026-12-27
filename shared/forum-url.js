// SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

// This applies to a Discourse destination, never to the page being clipped.
// Older profiles may still contain HTTP addresses. Never upgrade one silently
// and send the stored credentials to a different origin.
export function isValidForumUrl(value) {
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
