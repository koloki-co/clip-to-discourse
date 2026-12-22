// SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { afterEach, expect, it, vi } from "vitest";
import { clearRecent, recentClips, rememberClip } from "../recent.js";

afterEach(() => vi.unstubAllGlobals());

it("bounds history, keeps accounts separate and avoids storing URLs and credentials", async () => {
  const store = {};
  vi.stubGlobal("chrome", { storage: { session: {
    get: async () => store,
    set: async values => Object.assign(store, values),
    remove: async key => delete store[key]
  } } });
  const profile = { id: "profile", baseUrl: "https://forum.example", userApiKey: "dummy-key" };
  const page = "https://private.example/reading";
  for (let id = 1; id <= 51; id++) await rememberClip(profile, `${page}/${id}`, id);
  await rememberClip(profile, page, 49);
  expect(JSON.stringify(store)).not.toMatch(/private|dummy-key|forum\.example/);
  expect(await recentClips(profile, page)).toEqual({ topics: [49, 51, 50, 48, 47], duplicate: true });
  expect((await recentClips(profile, `${page}/1`)).duplicate).toBe(false);
  expect(await recentClips({ ...profile, userApiKey: "different" }, page)).toEqual({ topics: [], duplicate: false });
  const admin = { ...profile, authMethod: "admin_api_key", apiUsername: "demo", apiKey: "first" };
  await rememberClip(admin, page, 98);
  expect(await recentClips({ ...admin, apiKey: "second" }, page)).toEqual({ topics: [], duplicate: false });
  await clearRecent(profile);
  expect(await recentClips(profile, page)).toEqual({ topics: [], duplicate: false });
});
