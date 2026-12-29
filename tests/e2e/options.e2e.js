// SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { connectedAdminProfile, expect, test } from "./extension-fixtures.js";

function saveButtons(page) {
  return page.getByRole("button", { name: "Save Settings", exact: true });
}

async function openDeviceApproval(page) {
  const activation = page.context().waitForEvent("page");
  await page.getByRole("button", { name: "Authorize Clip To Discourse" }).click();
  return activation;
}

async function revokeAuthorization(page) {
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Revoke authorization" }).click();
  await expect(page.locator("#status")).toContainText("authorization revoked");
}

test("both Save buttons track edits and confirm a save without scrolling away", async ({
  extension, mockDiscourse, page
}) => {
  const profile = connectedAdminProfile({ baseUrl: mockDiscourse.baseUrl });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id });
  await page.setViewportSize({ width: 1280, height: 640 });
  await page.goto(extension.optionsUrl);
  const buttons = saveButtons(page);
  const top = buttons.first();
  const bottom = buttons.last();
  await expect(page.locator("#baseUrl")).toHaveValue(profile.baseUrl);
  await expect(buttons).toHaveCount(2);
  await expect(top).toBeInViewport();
  await expect(top).toBeDisabled();
  await expect(bottom).toBeDisabled();

  const username = page.locator("#apiUsername");
  await username.fill("changed");
  await expect(top).toBeEnabled();
  await expect(bottom).toBeEnabled();
  await username.fill(profile.apiUsername);
  await expect(top).toBeDisabled();
  await expect(bottom).toBeDisabled();

  await username.fill("");
  await top.click();
  await expect(page.locator("#headerStatus")).toContainText("Fix the highlighted fields");
  await expect(top).toBeEnabled();
  await expect(bottom).toBeEnabled();
  await username.fill("new-user");
  await expect(page.locator("#apiUsernameError")).toBeEmpty();
  await top.press("Enter");
  await expect(page.locator("#headerStatus")).toHaveText("Settings saved.");
  await expect(page.locator("#headerStatus")).toBeInViewport();
  await expect(top).toBeDisabled();
  await expect(bottom).toBeDisabled();
  expect((await extension.getStorage()).profiles[0].apiUsername).toBe("new-user");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#textSelectionTemplate").fill("Quote: {{text-selection}}");
  await expect(page.locator("#headerStatus")).toBeEmpty();
  await expect(page.locator("#status")).toBeEmpty();
  await expect(top).toBeEnabled();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await bottom.click();
  await expect(page.locator("#status")).toHaveText("Settings saved.");
  await expect(page.locator("#status")).toBeInViewport({ ratio: 1 });
  await expect(top).toBeDisabled();
  await expect(bottom).toBeDisabled();
  await page.reload();
  await expect(page.locator("#textSelectionTemplate")).toHaveValue("Quote: {{text-selection}}");
  await expect(top).toBeDisabled();
  await expect(bottom).toBeDisabled();
});

test("a failed save keeps edits available for retry from either button", async ({ extension, mockDiscourse, page }) => {
  const profile = connectedAdminProfile({ baseUrl: mockDiscourse.baseUrl });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id });
  await page.goto(extension.optionsUrl);
  const buttons = saveButtons(page);
  await expect(page.locator("#apiUsername")).toHaveValue(profile.apiUsername);
  await page.locator("#apiUsername").fill("retry-user");
  await page.evaluate(() => {
    const original = chrome.storage.local.set;
    chrome.storage.local.set = async () => {
      chrome.storage.local.set = original;
      throw new Error("Test storage unavailable.");
    };
  });
  await buttons.first().click();
  await expect(page.locator("#headerStatus")).toHaveText("Test storage unavailable.");
  await expect(page.locator("#status")).toHaveText("Test storage unavailable.");
  await expect(buttons.first()).toBeEnabled();
  await expect(buttons.last()).toBeEnabled();
  expect((await extension.getStorage()).profiles[0].apiUsername).toBe(profile.apiUsername);
  await buttons.last().click();
  await expect(page.locator("#status")).toHaveText("Settings saved.");
  expect((await extension.getStorage()).profiles[0].apiUsername).toBe("retry-user");
  await expect(buttons.first()).toBeDisabled();
  await expect(buttons.last()).toBeDisabled();
});

test("a global preference can be saved without setting up a forum", async ({ extension, page }) => {
  await page.goto(extension.optionsUrl);
  await expect(page.getByRole("option", { name: "Default", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.locator("#useFaviconForIcon").check();
  await saveButtons(page).first().click();
  await expect(page.locator("#headerStatus")).toHaveText("Settings saved.");
  await expect(saveButtons(page).last()).toBeDisabled();
  expect((await extension.getStorage()).useFaviconForIcon).toBe(true);
});

test("a sync failure leaves only the unsaved preference to retry", async ({ extension, mockDiscourse, page }) => {
  const profile = connectedAdminProfile({ baseUrl: mockDiscourse.baseUrl });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id });
  await page.goto(extension.optionsUrl);
  await expect(page.locator("#baseUrl")).toHaveValue(profile.baseUrl);
  await page.locator("#defaultTags").fill("books");
  await page.locator("#useFaviconForIcon").check();
  await page.evaluate(() => {
    const original = chrome.storage.sync.set;
    chrome.storage.sync.set = async () => {
      chrome.storage.sync.set = original;
      throw new Error("Sync unavailable.");
    };
  });
  await saveButtons(page).first().click();
  await expect(page.locator("#status")).toContainText("Sync unavailable.");
  expect((await extension.getStorage()).profiles[0].defaultTags).toBe("books");
  await page.locator("#useFaviconForIcon").uncheck();
  await expect(saveButtons(page).last()).toBeDisabled();

  // Retrying a preference must not overwrite a change made in another tab.
  await extension.setStorage({ profiles: [{ ...profile, defaultTags: "music" }], theme: "dark" });
  await page.locator("#useFaviconForIcon").check();
  await saveButtons(page).last().click();
  await expect(page.locator("#status")).toHaveText("Settings saved.");
  expect(await extension.getStorage()).toMatchObject({
    profiles: [{ defaultTags: "music" }], theme: "dark", useFaviconForIcon: true
  });
});

test("only unsaved settings enable Save, including changes to authentication tabs", async ({ extension, page }) => {
  await page.goto(extension.optionsUrl);
  const buttons = saveButtons(page);
  await page.getByRole("button", { name: "Rename", exact: true }).click();
  await page.locator("#profileName").fill("Unsaved name");
  await expect(buttons.first()).toBeDisabled();
  await page.locator("#cancelRenameProfile").click();
  await page.getByRole("tab", { name: "Admin API Key" }).click();
  await expect(buttons.first()).toBeEnabled();
  await page.getByRole("tab", { name: /User API/ }).click();
  await expect(buttons.first()).toBeDisabled();

  const icon = page.locator("#useFaviconForIcon");
  await icon.check();
  await page.locator("#theme").selectOption("dark");
  await expect.poll(async () => (await extension.getStorage()).theme).toBe("dark");
  await expect(buttons.last()).toBeEnabled();
  await icon.uncheck();
  await expect(buttons.last()).toBeDisabled();
  await page.locator("#defaultClipStyle").selectOption("full_text");
  await expect(buttons.first()).toBeEnabled();
  await page.locator("#defaultClipStyle").selectOption("title_url");
  await expect(buttons.first()).toBeDisabled();
});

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
  await page.getByRole("textbox", { name: "Forum address (HTTPS)" }).fill(mockDiscourse.baseUrl);
  await page.getByRole("textbox", { name: "Discourse API Username" }).fill("e2e-user-a");
  await page.getByRole("textbox", { name: /Discourse API Key/ }).fill("e2e-not-a-secret-a");
  await saveButtons(page).first().click();
  await expect(page.getByRole("status").last()).toContainText("Settings saved");
  await expect.poll(() => extension.hasHostPermission(mockDiscourse.baseUrl)).toBe(true);

  await page.getByRole("button", { name: "New Profile" }).click();
  await page.getByRole("textbox", { name: "New profile name" }).fill("Forum B");
  await page.getByRole("button", { name: "Create Profile" }).click();
  await expect(page.getByRole("status").last()).toContainText('Profile "Forum B" created.');
  const forumBId = await extension.getStorage().then((storage) => storage.activeProfileId);
  expect(forumBId).not.toBe(forumAId);

  await page.getByRole("tab", { name: "Admin API Key" }).click();
  await page.getByRole("textbox", { name: "Forum address (HTTPS)" }).fill(mockDiscourse.alternate.baseUrl);
  await page.getByRole("textbox", { name: "Discourse API Username" }).fill("e2e-user-b");
  await page.getByRole("textbox", { name: /Discourse API Key/ }).fill("e2e-not-a-secret-b");
  await page.getByRole("combobox", { name: "Default Clip Style" }).selectOption("full_text");
  await page.getByRole("combobox", { name: "Default Destination" }).selectOption("append_topic");
  await page.getByLabel("Default topic link or ID").fill(`${mockDiscourse.baseUrl}/t/research/345/2`);
  await saveButtons(page).last().click();
  await expect(page.getByRole("status").last()).toContainText("switch profiles");
  await page.getByLabel("Default topic link or ID").fill(`${mockDiscourse.alternate.baseUrl}/t/research/345/2`);
  await page.locator("#titleTemplate").fill("Forum B: {{title}}");
  await saveButtons(page).last().click();
  await expect(page.getByRole("status").last()).toContainText("Settings saved");

  await page.getByRole("option", { name: "Forum A" }).click();
  await expect(page.getByRole("textbox", { name: "Forum address (HTTPS)" })).toHaveValue(mockDiscourse.baseUrl);
  await expect.poll(async () => {
    const storage = await extension.getStorage();
    return storage.activeProfileId;
  }).toBe(forumAId);
  await page.reload();
  await expect(page.getByRole("option", { name: "Forum A" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("textbox", { name: /Discourse API Key/ })).toHaveValue("e2e-not-a-secret-a");

  await page.getByRole("option", { name: "Forum B" }).click();
  await expect(page.getByRole("textbox", { name: "Forum address (HTTPS)" })).toHaveValue(mockDiscourse.alternate.baseUrl);
  await expect(page.getByRole("combobox", { name: "Default Clip Style" })).toHaveValue("full_text");
  await expect(page.getByRole("combobox", { name: "Default Destination" })).toHaveValue("append_topic");
  await expect(page.getByLabel("Default topic link or ID")).toHaveValue("345");
  await expect(saveButtons(page).first()).toBeDisabled();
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
    useFaviconForIcon: false
  });
  await page.goto(extension.optionsUrl);

  await expect(page.locator("#defaultClipStyle")).toHaveValue("full_text");
  await page.locator("#defaultClipStyle").selectOption("excerpt");
  await page.getByRole("button", { name: "Rename", exact: true }).click();
  await page.getByRole("textbox", { name: "Profile name" }).fill("Research archive");
  await page.getByRole("button", { name: "Save Name" }).click();
  await expect(page.getByRole("option", { name: "Research archive" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#defaultClipStyle")).toHaveValue("excerpt");
  await expect(saveButtons(page).first()).toBeEnabled();
  await page.locator("#defaultClipStyle").selectOption("full_text");
  await expect(saveButtons(page).first()).toBeDisabled();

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

test("an old HTTP profile stays disconnected until the user reconnects over HTTPS", async ({
  extension, mockDiscourse, page, fixtureSite
}) => {
  const profile = connectedAdminProfile({
    baseUrl: mockDiscourse.baseUrl.replace("https:", "http:"),
    overrides: { authMethod: "user_api", userApiKey: "old-test-key", userApiClientId: "old-client" }
  });
  await extension.serviceWorker.evaluate(() => chrome.storage.sync.set({ allowHttp: true }));
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id, useFaviconForIcon: true });
  await page.goto(fixtureSite.url);
  const popup = await extension.triggerAction(page);
  await expect(popup.getByRole("link", { name: /Reconnect this forum over HTTPS/ })).toBeVisible();
  await expect(popup.getByRole("button", { name: "Clip", exact: true })).toBeHidden();
  await popup.bringToFront();
  await popup.getByRole("button", { name: "Copy Markdown" }).click();
  await expect(popup.locator("#status")).toContainText("Markdown copied");
  await popup.close();

  await page.goto(extension.optionsUrl);
  const address = page.getByLabel("Forum address (HTTPS)");
  await expect(address).toHaveValue(profile.baseUrl);
  await expect(address).toHaveAccessibleDescription(/HTTPS address and reconnect/);
  await expect(page.getByRole("button", { name: "Revoke authorization" })).toBeDisabled();
  await expect(page.locator("#allowHttp")).toHaveCount(0);
  await page.getByRole("button", { name: "Authorize Clip To Discourse" }).click();
  await expect(page.locator("#status")).toContainText("Fix the highlighted fields");
  await page.locator("#defaultTags").fill("unsaved");
  await saveButtons(page).first().click();
  await expect(page.locator("#headerStatus")).toContainText("Fix the highlighted fields");
  expect((await extension.getStorage()).profiles[0]).toMatchObject({ baseUrl: profile.baseUrl, userApiKey: profile.userApiKey });
  await address.fill(mockDiscourse.baseUrl);
  await expect(page.locator("#baseUrlError")).toBeEmpty();
  for (const id of ["apiKey", "userApiKey", "userApiClientId", "defaultCategoryId"]) {
    await expect(page.locator(`#${id}`)).toHaveValue("");
  }
  expect(mockDiscourse.requests).toHaveLength(0);
  await saveButtons(page).last().click();
  await expect(page.locator("#status")).toContainText("Settings saved");
  expect((await extension.getStorage()).profiles[0]).toMatchObject({
    baseUrl: mockDiscourse.baseUrl, userApiKey: "", apiKey: ""
  });
});

test("connects a fresh profile with User API device approval", async ({ extension, mockDiscourse, page }) => {
  await page.goto(extension.optionsUrl);
  await page.getByLabel("Forum address (HTTPS)").fill(mockDiscourse.baseUrl);
  await page.locator("#defaultTags").fill("unsaved");
  const forum = await openDeviceApproval(page);
  await expect(page.locator("#userApiDeviceCode")).toHaveText("TEST-CODE");
  await expect(saveButtons(page).first()).toBeDisabled();
  await expect(saveButtons(page).last()).toBeDisabled();
  expect((await extension.getStorage()).profiles[0].userApiKey).toBeFalsy();
  await expect(forum).toHaveURL(`${mockDiscourse.baseUrl}/activate`);
  await forum.getByRole("button", { name: "Approve test device" }).click();
  await expect(page.locator("#userApiStatus")).toContainText("Connected as @e2e-user");
  await expect(page.locator("#defaultTags")).toHaveValue("unsaved");
  await expect(saveButtons(page).first()).toBeEnabled();
  await page.locator("#defaultTags").clear();
  await expect(saveButtons(page).first()).toBeDisabled();
  await expect(saveButtons(page).last()).toBeDisabled();
  const [profile] = (await extension.getStorage()).profiles;
  expect(profile).toMatchObject({ baseUrl: mockDiscourse.baseUrl, userApiKey: "test-only-user-key", defaultTags: "" });
  const verified = mockDiscourse.requests.find(({ path }) => path === "/session/current.json");
  expect(verified.headers["user-api-key"]).toBe(profile.userApiKey);
  expect(verified.headers["user-api-client-id"]).toBe(profile.userApiClientId);

  await revokeAuthorization(page);
  await expect(saveButtons(page).first()).toBeDisabled();
  await expect(saveButtons(page).last()).toBeDisabled();
  expect((await extension.getStorage()).profiles[0].userApiKey).toBe("");
});

test("retries a temporary outage but reports an unreadable approval response immediately", async ({
  extension, mockDiscourse, page
}) => {
  let polls = 0;
  await page.route(`${mockDiscourse.baseUrl}/user-api-key/device/poll.json`, route => {
    polls++;
    if (polls === 1) return route.fulfill({ status: 503 });
    return route.fulfill({ contentType: "text/html", body: "<html>Sign in</html>" });
  });
  await page.goto(extension.optionsUrl);
  await page.getByLabel("Forum address (HTTPS)").fill(mockDiscourse.baseUrl);
  const forum = await openDeviceApproval(page);
  await expect(page.locator("#userApiStatus")).toContainText("while checking authorization");
  await expect(page.locator("#userApiDeviceCodePanel")).toBeHidden();
  await expect(page.getByRole("button", { name: "Authorize Clip To Discourse" })).toBeEnabled();
  expect(polls).toBe(2);
  expect((await extension.getStorage()).profiles[0].userApiKey).toBeFalsy();
  await forum.close();
});

test("keeps an approved key when the forum cannot confirm the account and allows a recheck", async ({
  extension, mockDiscourse, page
}) => {
  mockDiscourse.setConnectionResponse(200, { current_user: null });
  await page.goto(extension.optionsUrl);
  await page.getByLabel("Forum address (HTTPS)").fill(mockDiscourse.baseUrl);
  const forum = await openDeviceApproval(page);
  await forum.getByRole("button", { name: "Approve test device" }).click();
  await expect(page.locator("#userApiStatus")).toContainText("did not confirm your account");
  await expect(page.locator("#status")).toContainText("User API key saved, but verification failed");
  expect((await extension.getStorage()).profiles[0].userApiKey).toBe("test-only-user-key");

  mockDiscourse.setConnectionResponse(200, { current_user: { username: "e2e-user" } });
  await page.getByRole("button", { name: "Test Connection" }).click();
  await expect(page.locator("#status")).toContainText("authenticated as @e2e-user");
  await expect(page.locator("#userApiStatus")).toBeEmpty();
});

test("reconnecting an HTTP profile clears the old admin key and leaves no pending edits", async ({
  extension, mockDiscourse, page
}) => {
  const profile = connectedAdminProfile({ baseUrl: "http://forum.example" });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id });
  await page.goto(extension.optionsUrl);
  await expect(page.locator("#baseUrl")).toHaveValue(profile.baseUrl);
  await page.locator("#baseUrl").fill(mockDiscourse.baseUrl);
  await page.getByRole("tab", { name: /User API/ }).click();
  const forum = await openDeviceApproval(page);
  await forum.getByRole("button", { name: "Approve test device" }).click();
  await expect(page.locator("#status")).toContainText("credential is saved");
  expect((await extension.getStorage()).profiles[0]).toMatchObject({
    baseUrl: mockDiscourse.baseUrl, apiUsername: "", apiKey: "", userApiKey: "test-only-user-key"
  });
  await expect(saveButtons(page).first()).toBeDisabled();
  await expect(saveButtons(page).last()).toBeDisabled();
});

test("device approval keeps pending edits on the original profile if the popup switches forums", async ({
  extension, mockDiscourse, page
}) => {
  const original = connectedAdminProfile({ baseUrl: mockDiscourse.baseUrl });
  const other = connectedAdminProfile({ id: "other", name: "Other", baseUrl: mockDiscourse.alternate.baseUrl });
  await extension.setStorage({ profiles: [original, other], activeProfileId: original.id });
  await page.goto(extension.optionsUrl);
  await expect(page.locator("#apiUsername")).toHaveValue(original.apiUsername);
  await page.locator("#apiUsername").fill("pending-admin");
  await page.getByRole("tab", { name: /User API/ }).click();
  await page.locator("#defaultTags").fill("pending");
  await page.getByRole("button", { name: "New Profile" }).click();
  const forum = await openDeviceApproval(page);
  await expect(page.getByRole("button", { name: "Create Profile" })).toBeDisabled();
  await extension.setStorage({ activeProfileId: other.id });
  await forum.getByRole("button", { name: "Approve test device" }).click();
  await expect(page.locator("#status")).toContainText("credential is saved");
  const state = await extension.getStorage();
  expect(state.activeProfileId).toBe(other.id);
  expect(state.profiles[0]).toMatchObject({
    apiUsername: original.apiUsername, userApiKey: "test-only-user-key", defaultTags: ""
  });
  expect(state.profiles[1].userApiKey).toBe("");
  await expect(page.locator("#baseUrl")).toHaveValue(original.baseUrl);
  await expect(page.locator("#defaultTags")).toHaveValue("pending");
  await expect(page.locator("#apiUsername")).toHaveValue("pending-admin");
  await expect(saveButtons(page).first()).toBeEnabled();
});

test("revoking User API access never enables a stored admin key", async ({ extension, mockDiscourse, page }) => {
  const profile = connectedAdminProfile({
    baseUrl: mockDiscourse.baseUrl, overrides: { authMethod: "user_api", userApiKey: "test-only-user-key" }
  });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id });
  await page.goto(extension.optionsUrl);
  await revokeAuthorization(page);
  expect((await extension.getStorage()).profiles[0]).toMatchObject({
    authMethod: "user_api", userApiKey: "", apiKey: profile.apiKey
  });
  await expect(page.locator("#userApiConnectionState")).toHaveText("Not authorized");
  await expect(saveButtons(page).first()).toBeDisabled();
});

test("a stale Settings tab cannot restore a revoked key by saving defaults", async ({ context, extension, mockDiscourse, page }) => {
  const profile = connectedAdminProfile({
    baseUrl: mockDiscourse.baseUrl, overrides: { authMethod: "user_api", userApiKey: "test-only-user-key" }
  });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id });
  await page.goto(extension.optionsUrl);
  await expect(page.locator("#userApiConnectionState")).toHaveText("Authorized");
  await page.locator("#defaultTags").fill("books");

  const otherTab = await context.newPage();
  await otherTab.goto(extension.optionsUrl);
  await revokeAuthorization(otherTab);
  await otherTab.close();

  await saveButtons(page).first().click();
  await expect(page.locator("#headerStatus")).toContainText("Reload Settings");
  await expect(page.locator("#defaultTags")).toHaveValue("books");
  expect((await extension.getStorage()).profiles[0].userApiKey).toBe("");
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
    useFaviconForIcon: false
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
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id });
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
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id });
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
    useFaviconForIcon: false
  });

  await page.goto(extension.optionsUrl);
  await page.getByRole("button", { name: "Test Connection" }).click();
  await expect(page.getByRole("status").last()).toContainText("Discourse rejected the stored credential");
  await expect(page.getByRole("status").last()).toContainText("Test credential was rejected.");
});

test("Test Connection distinguishes a login page from a verified account", async ({ extension, mockDiscourse, page }) => {
  const profile = connectedAdminProfile({ baseUrl: mockDiscourse.baseUrl });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id });
  await page.route(`${profile.baseUrl}/session/current.json`, route =>
    route.fulfill({ contentType: "text/html", body: "<html>Sign in</html>" }), { times: 1 });
  await page.goto(extension.optionsUrl);
  const check = page.getByRole("button", { name: "Test Connection" });
  await check.click();
  await expect(page.locator("#status")).toContainText("Check the forum address in Settings");
  mockDiscourse.setConnectionResponse(200, { current_user: null });
  await check.click();
  await expect(page.locator("#status")).toContainText("did not confirm your account");
  mockDiscourse.setConnectionResponse(200, { current_user: { username: "e2e-user" } });
  await check.click();
  await expect(page.locator("#status")).toContainText("authenticated as @e2e-user");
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
    useFaviconForIcon: false
  });

  await page.goto(extension.optionsUrl);
  const useFavicon = page.getByRole("checkbox", { name: "Use destination site favicon for the toolbar icon" });
  await useFavicon.check();
  await saveButtons(page).first().click();
  await expect(page.getByRole("status").last()).toContainText("Settings saved");
  await expect.poll(async () => {
    const storage = await extension.getStorage();
    return storage.faviconCache?.[profile.id]?.dataUrl || "";
  }).toMatch(/^data:image\/png;base64,/);

  expect(mockDiscourse.requests.some((request) => request.path === "/favicon.ico")).toBe(true);
  expect(await extension.getActionTitle()).toBe("Clip To Discourse");

  await useFavicon.uncheck();
  await saveButtons(page).last().click();
  await expect.poll(async () => (await extension.getStorage()).useFaviconForIcon).toBe(false);
  await expect(page.getByRole("status").last()).toContainText("Settings saved");
});
