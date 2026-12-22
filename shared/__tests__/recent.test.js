// SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { afterEach, expect, it, vi } from "vitest";
import { clearRecent, recentClips, rememberClip } from "../recent.js";

afterEach(() => vi.unstubAllGlobals());

const profile = { id: "profile", baseUrl: "https://forum.example", userApiKey: "dummy-key" };
const page = "https://private.example/reading";

function mockSession() {
  const store = {};
  const session = {
    get: async () => ({ ...store }),
    set: async values => Object.assign(store, values),
    remove: async key => delete store[key]
  };
  vi.stubGlobal("chrome", { storage: { session } });
  return { store, session };
}

it("preserves both topics and duplicate reminders across overlapping writes without Web Locks", async () => {
  vi.stubGlobal("navigator", {});
  const { session } = mockSession();
  const save = session.set;
  session.set = async values => {
    await new Promise(resolve => setTimeout(resolve, 10));
    return save(values);
  };
  await Promise.all([rememberClip(profile, page, 10), rememberClip(profile, `${page}/2`, 20)]);
  const history = await recentClips(profile, page);
  expect(history.topics.toSorted()).toEqual([10, 20]);
  expect(history.duplicate).toBe(true);
  expect((await recentClips(profile, `${page}/2`)).duplicate).toBe(true);
});

it("uses the same Web Lock for a connection's writes and clears, separate from other connections", async () => {
  const { session } = mockSession();
  let held;
  const request = vi.fn(async (name, task) => {
    held = name;
    try {
      return await task();
    } finally {
      held = undefined;
    }
  });
  vi.stubGlobal("navigator", { locks: { request } });
  for (const operation of ["get", "set", "remove"]) {
    const original = session[operation];
    session[operation] = async value => {
      expect(held).toBeTruthy();
      return original(value);
    };
  }
  await rememberClip(profile, page, 10);
  await clearRecent(profile);
  await rememberClip({ ...profile, userApiKey: "other-key" }, page, 20);
  const names = request.mock.calls.map(([name]) => name);
  expect(names).toHaveLength(3);
  expect(names[1]).toBe(names[0]);
  expect(names[2]).not.toBe(names[0]);
  expect(names.join()).not.toMatch(/private|dummy-key|other-key|forum\.example/);
});

it("bounds history, keeps accounts separate and avoids storing URLs and credentials", async () => {
  const { store } = mockSession();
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
