// SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { connectedAdminProfile, expect, test } from "./extension-fixtures.js";

test("the popup and Settings link to the packaged homepage and source", async ({ extension, page }) => {
  const homepage = await extension.serviceWorker.evaluate(() => chrome.runtime.getManifest().homepage_url);
  expect(homepage).toBe("https://clip.koloki.co/");
  for (const url of [extension.optionsUrl, extension.popupUrl]) {
    await page.goto(url);
    const footer = page.locator("footer");
    await expect(footer.getByRole("link", { name: "Clip To Discourse" })).toHaveAttribute("href", homepage);
    await expect(footer.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/koloki-co/clip-to-discourse");
    if (process.env.CLIP_TEST_EDGE === "1") {
      await expect(footer.getByRole("link", { name: "Support" })).toHaveAttribute("href", `${homepage}help/`);
    } else {
      await expect(footer.getByRole("link", { name: "Chrome Web Store" })).toHaveAttribute("href", /^https:\/\/chromewebstore\.google\.com\/detail\//);
    }
  }
});

test("creates, saves, switches, and persists distinct profiles with host access", async ({
  extension,
  mockDiscourse,
  page
}) => {
  await page.goto(extension.optionsUrl);
  await page.getByRole("button", { name: "New Profile" }).click();
  await page.getByRole("textbox", { name: "New profile name" }).fill("Forum A");
  await page.getByRole("button", { name: "Create Profile" }).click();
  await expect(page.getByRole("status").last()).toContainText('Profile "Forum A" created.');
  const forumAId = await extension.getStorage().then((storage) => storage.activeProfileId);

  await page.getByRole("tab", { name: "Admin API Key" }).click();
  await page.getByRole("textbox", { name: "Discourse BaseURL" }).fill(mockDiscourse.baseUrl);
  await page.getByRole("checkbox", { name: "Allow HTTP connections (advanced)" }).check();
  await page.getByRole("textbox", { name: "Discourse API Username" }).fill("e2e-user-a");
  await page.getByRole("textbox", { name: /Discourse API Key/ }).fill("e2e-not-a-secret-a");
  await page.getByRole("button", { name: "Save Settings" }).click();
  await expect(page.getByRole("status").last()).toContainText("Settings saved");
  await expect.poll(() => extension.hasHostPermission(mockDiscourse.baseUrl)).toBe(true);

  await page.getByRole("button", { name: "New Profile" }).click();
  await page.getByRole("textbox", { name: "New profile name" }).fill("Forum B");
  await page.getByRole("button", { name: "Create Profile" }).click();
  await expect(page.getByRole("status").last()).toContainText('Profile "Forum B" created.');
  const forumBId = await extension.getStorage().then((storage) => storage.activeProfileId);
  expect(forumBId).not.toBe(forumAId);

  await page.getByRole("tab", { name: "Admin API Key" }).click();
  await page.getByRole("textbox", { name: "Discourse BaseURL" }).fill(mockDiscourse.alternate.baseUrl);
  await page.getByRole("textbox", { name: "Discourse API Username" }).fill("e2e-user-b");
  await page.getByRole("textbox", { name: /Discourse API Key/ }).fill("e2e-not-a-secret-b");
  await page.getByRole("combobox", { name: "Default Clip Style" }).selectOption("full_text");
  await page.getByRole("combobox", { name: "Default Destination" }).selectOption("append_topic");
  await page.getByLabel("Default topic link or ID").fill(`${mockDiscourse.baseUrl}/t/research/345/2`);
  await page.getByRole("button", { name: "Save Settings" }).click();
  await expect(page.getByRole("status").last()).toContainText("switch profiles");
  await page.getByLabel("Default topic link or ID").fill(`${mockDiscourse.alternate.baseUrl}/t/research/345/2`);
  await page.locator("#titleTemplate").fill("Forum B: {{title}}");
  await page.getByRole("button", { name: "Save Settings" }).click();
  await expect(page.getByRole("status").last()).toContainText("Settings saved");

  await page.getByRole("option", { name: "Forum A" }).click();
  await expect(page.getByRole("textbox", { name: "Discourse BaseURL" })).toHaveValue(mockDiscourse.baseUrl);
  await expect.poll(async () => {
    const storage = await extension.getStorage();
    return storage.activeProfileId;
  }).toBe(forumAId);
  await page.reload();
  await expect(page.getByRole("option", { name: "Forum A" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("textbox", { name: /Discourse API Key/ })).toHaveValue("e2e-not-a-secret-a");

  await page.getByRole("option", { name: "Forum B" }).click();
  await expect(page.getByRole("textbox", { name: "Discourse BaseURL" })).toHaveValue(mockDiscourse.alternate.baseUrl);
  await expect(page.getByRole("combobox", { name: "Default Clip Style" })).toHaveValue("full_text");
  await expect(page.getByRole("combobox", { name: "Default Destination" })).toHaveValue("append_topic");
  await expect(page.getByLabel("Default topic link or ID")).toHaveValue("345");
  await expect(page.locator("#titleTemplate")).toHaveValue("Forum B: {{title}}");
  await expect.poll(async () => {
    const storage = await extension.getStorage();
    return storage.activeProfileId;
  }).toBe(forumBId);
  await page.reload();
  await expect(page.getByRole("option", { name: "Forum B" })).toHaveAttribute("aria-selected", "true");

  const storage = await extension.getStorage();
  const forumA = storage.profiles.find((profile) => profile.name === "Forum A");
  const forumB = storage.profiles.find((profile) => profile.name === "Forum B");
  expect(storage.activeProfileId).toBe(forumB.id);
  expect(forumA.apiKey).toBe("e2e-not-a-secret-a");
  expect(forumB.apiKey).toBe("e2e-not-a-secret-b");
  expect(forumB.defaultClipStyle).toBe("full_text");
  expect(forumB.defaultDestination).toBe("append_topic");
  expect(forumB.defaultTopicId).toBe("345");
  expect(forumB.titleTemplate).toBe("Forum B: {{title}}");
});

test("renames, duplicates, and confirms deletion of profiles", async ({ extension, mockDiscourse, page }) => {
  const profile = connectedAdminProfile({
    name: "Full page",
    baseUrl: mockDiscourse.baseUrl,
    overrides: { defaultClipStyle: "full_text" }
  });
  await extension.setStorage({
    profiles: [profile],
    activeProfileId: profile.id,
    useFaviconForIcon: false,
    allowHttp: true
  });
  await page.goto(extension.optionsUrl);

  await page.getByRole("button", { name: "Rename", exact: true }).click();
  await page.getByRole("textbox", { name: "Profile name" }).fill("Research archive");
  await page.getByRole("button", { name: "Save Name" }).click();
  await expect(page.getByRole("option", { name: "Research archive" })).toHaveAttribute("aria-selected", "true");

  await page.getByRole("button", { name: "Duplicate" }).click();
  await expect(page.getByRole("option", { name: "Research archive copy" })).toHaveAttribute("aria-selected", "true");
  let storage = await extension.getStorage();
  const duplicate = storage.profiles.find((candidate) => candidate.name === "Research archive copy");
  expect(duplicate.apiKey).toBe(profile.apiKey);
  expect(duplicate.apiUsername).toBe(profile.apiUsername);
  expect(duplicate.defaultClipStyle).toBe("full_text");

  await page.getByRole("button", { name: "Delete Profile..." }).click();
  await expect(page.getByText("Its connection credentials and defaults will be removed.")).toBeVisible();
  await page.getByRole("button", { name: "Delete Profile", exact: true }).click();
  await expect(page.getByRole("option", { name: "Research archive copy" })).toHaveCount(0);
  storage = await extension.getStorage();
  expect(storage.profiles).toHaveLength(1);
  expect(storage.profiles[0].name).toBe("Research archive");
});

test("connects a fresh profile with User API device approval", async ({ context, extension, mockDiscourse, page }) => {
  await page.goto(extension.optionsUrl);
  await page.getByLabel("Discourse BaseURL").fill(mockDiscourse.baseUrl);
  await page.locator("#allowHttp").check();
  const activation = context.waitForEvent("page");
  await page.getByRole("button", { name: "Authorize Clip To Discourse" }).click();
  await expect(page.locator("#userApiDeviceCode")).toHaveText("TEST-CODE");
  expect((await extension.getStorage()).profiles[0].userApiKey).toBeFalsy();
  const forum = await activation;
  await expect(forum).toHaveURL(`${mockDiscourse.baseUrl}/activate`);
  await forum.getByRole("button", { name: "Approve test device" }).click();
  await expect(page.locator("#userApiStatus")).toContainText("Connected as @e2e-user");
  const [profile] = (await extension.getStorage()).profiles;
  expect(profile).toMatchObject({ baseUrl: mockDiscourse.baseUrl, userApiKey: "test-only-user-key" });
  const verified = mockDiscourse.requests.find(({ path }) => path === "/session/current.json");
  expect(verified.headers["user-api-key"]).toBe(profile.userApiKey);
  expect(verified.headers["user-api-client-id"]).toBe(profile.userApiClientId);
});

test("loads visible categories and tests the configured connection", async ({
  extension,
  mockDiscourse,
  page
}) => {
  const profile = connectedAdminProfile({ baseUrl: mockDiscourse.baseUrl });
  await extension.setStorage({
    profiles: [profile],
    activeProfileId: profile.id,
    useFaviconForIcon: false,
    allowHttp: true
  });

  await page.goto(extension.optionsUrl);
  await page.getByRole("combobox", { name: /Default Category/ }).click();
  await expect(page.getByRole("option", { name: "Community / Support" })).toBeAttached();
  await page.getByRole("button", { name: "Test Connection" }).click();
  await expect(page.getByRole("status").last()).toContainText("authenticated as @e2e-user");

  expect(mockDiscourse.requests.some((request) => request.path === "/site.json")).toBe(true);
  const sessionRequest = mockDiscourse.requests.find((request) => request.path === "/session/current.json");
  expect(sessionRequest.headers["api-key"]).toBe("e2e-not-a-secret-a");
  expect(sessionRequest.headers["api-username"]).toBe("e2e-user-a");
});

test("suggests default tags only for the saved connection", async ({ extension, mockDiscourse, page }) => {
  const profile = connectedAdminProfile({ baseUrl: mockDiscourse.baseUrl });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id, allowHttp: true });
  await page.goto(extension.optionsUrl);

  const baseUrl = page.locator("#baseUrl");
  await expect(baseUrl).toHaveValue(profile.baseUrl);
  const tags = page.getByLabel("Default Tags", { exact: true });
  await tags.focus();
  await expect(page.locator("#defaultTagsStatus")).toHaveText("2 available tags loaded.");
  await expect(page.locator("#default-tags-list option")).toHaveCount(2);

  await baseUrl.fill(`${profile.baseUrl}/unsaved`);
  await tags.focus();
  await expect(page.locator("#defaultTagsStatus")).toContainText("Save a connected profile");
  await expect(page.locator("#default-tags-list option")).toHaveCount(0);
  await tags.fill("manual-tag");
  await expect(tags).toHaveValue("manual-tag");
  expect(mockDiscourse.requests.filter(({ path }) => path.endsWith("/tags.json"))).toHaveLength(1);
});

test("changing forum clears credentials and destinations in the form only", async ({ extension, mockDiscourse, page }) => {
  const profile = connectedAdminProfile({
    baseUrl: mockDiscourse.baseUrl, overrides: { defaultTopicId: "345", userApiKey: "test-only", defaultTags: "private" }
  });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id, allowHttp: true });
  await page.goto(extension.optionsUrl);
  await expect(page.locator("#apiKey")).toHaveValue(profile.apiKey);
  await page.locator("#baseUrl").fill(mockDiscourse.alternate.baseUrl);
  for (const id of ["apiKey", "userApiKey", "defaultTopicId", "defaultCategoryId", "defaultTags"]) {
    await expect(page.locator(`#${id}`)).toHaveValue("");
  }
  await page.getByRole("combobox", { name: /Default Category/ }).click();
  await page.getByRole("button", { name: "Test Connection" }).click();
  expect(mockDiscourse.alternate.requests).toHaveLength(0);
  // Unsaved credentials belong to the address they were entered against too.
  await page.locator("#apiUsername").fill("test-user");
  await page.locator("#apiKey").fill("temporary-key");
  await page.locator("#baseUrl").fill(profile.baseUrl);
  await expect(page.locator("#apiKey")).toHaveValue("");
  expect((await extension.getStorage()).profiles[0].apiKey).toBe(profile.apiKey);
});

test("shows an actionable error when Discourse rejects the connection test", async ({
  extension,
  mockDiscourse,
  page
}) => {
  const profile = connectedAdminProfile({ baseUrl: mockDiscourse.baseUrl });
  mockDiscourse.setConnectionResponse(401, { errors: ["Test credential was rejected."] });
  await extension.setStorage({
    profiles: [profile],
    activeProfileId: profile.id,
    useFaviconForIcon: false,
    allowHttp: true
  });

  await page.goto(extension.optionsUrl);
  await page.getByRole("button", { name: "Test Connection" }).click();
  await expect(page.getByRole("status").last()).toContainText("Discourse rejected the stored credential");
  await expect(page.getByRole("status").last()).toContainText("Test credential was rejected.");
});

test("caches the destination favicon when the toolbar setting is enabled", async ({
  extension,
  mockDiscourse,
  page
}) => {
  const profile = connectedAdminProfile({ baseUrl: mockDiscourse.baseUrl });
  await extension.setStorage({
    profiles: [profile],
    activeProfileId: profile.id,
    useFaviconForIcon: false,
    allowHttp: true
  });

  await page.goto(extension.optionsUrl);
  const useFavicon = page.getByRole("checkbox", { name: "Use destination site favicon for the toolbar icon" });
  await useFavicon.check();
  await page.getByRole("button", { name: "Save Settings" }).click();
  await expect(page.getByRole("status").last()).toContainText("Settings saved");
  await expect.poll(async () => {
    const storage = await extension.getStorage();
    return storage.faviconCache?.[profile.id]?.dataUrl || "";
  }).toMatch(/^data:image\/png;base64,/);

  expect(mockDiscourse.requests.some((request) => request.path === "/favicon.ico")).toBe(true);
  expect(await extension.getActionTitle()).toBe("Clip To Discourse");

  await useFavicon.uncheck();
  await page.getByRole("button", { name: "Save Settings" }).click();
  await expect.poll(async () => (await extension.getStorage()).useFaviconForIcon).toBe(false);
  await expect(page.getByRole("status").last()).toContainText("Settings saved");
});
