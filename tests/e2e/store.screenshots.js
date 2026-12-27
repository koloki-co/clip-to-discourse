// SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { mkdir, writeFile } from "node:fs/promises";
import { connectedAdminProfile, expect, test } from "./extension-fixtures.js";
import { discussion, moon, perseids, swifts } from "./store/pages.js";

const screen = { width: 1280, height: 800 };
const output = new URL(process.env.CLIP_TEST_EDGE === "1" ? "../../.private/edge/" : "../../docs/images/", import.meta.url);
const forum = "https://forum.example.org";

async function saveScreenshot(name, png) {
  // PNG IHDR: dimensions, bit depth and colour type (2 = RGB, no alpha).
  expect(png.readUInt32BE(16)).toBe(screen.width);
  expect(png.readUInt32BE(20)).toBe(screen.height);
  expect([png[24], png[25]]).toEqual([8, 2]);
  await mkdir(output, { recursive: true });
  await writeFile(new URL(`${name}.png`, output), png);
}

async function openClip(page, extension, path, body) {
  const url = new URL(path, "https://fieldnotes.example").href;
  await page.route(url, route => route.fulfill({ contentType: "text/html", body }));
  await page.setViewportSize(screen);
  await page.goto(url);
  const passage = page.locator("#passage");
  const selection = await passage.count();
  if (selection) await passage.evaluate(element => window.getSelection().selectAllChildren(element));
  const popup = await extension.triggerAction(page);
  await expect(popup.getByLabel(selection ? "Text selection" : "Title + URL", { exact: true })).toBeChecked();
  await expect(popup.locator("#copy")).toBeEnabled();
  return popup;
}

// Render at the final pixel density so that zooming in on shorter forms
// preserves native text and controls. Leave the extension DOM and CSS intact.
async function zoomedScreenshot(page, width, height, deviceScaleFactor) {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false });
  await page.evaluate(() => document.fonts.ready);
  const { data } = await session.send("Page.captureScreenshot");
  await session.detach();
  return Buffer.from(data, "base64");
}

// A tab screenshot excludes browser popups. Place the actual popup capture
// over its source and keep the whole selection and all actions in view.
async function capture(page, popup, name, scale) {
  await popup.evaluate(() => document.fonts.ready);
  const { width, height } = await popup.locator("main").boundingBox();
  const png = await zoomedScreenshot(popup, width, Math.ceil(height), scale);
  const bounds = await page.evaluate(async base64 => {
    const overlay = new Image();
    overlay.src = `data:image/png;base64,${base64}`;
    overlay.style.cssText = "position:fixed;top:50%;right:40px;box-shadow:0 10px 36px #0c263c38";
    await overlay.decode();
    overlay.style.marginTop = `-${Math.round(overlay.height / 2)}px`;
    document.body.append(overlay);
    const passage = document.querySelector("#passage");
    if (passage) window.getSelection().selectAllChildren(passage);
    const { top, bottom, left } = overlay.getBoundingClientRect();
    return { top, bottom, left, contentRight: document.querySelector("main,article").getBoundingClientRect().right };
  }, png.toString("base64"));
  expect(bounds.top).toBeGreaterThan(10);
  expect(bounds.bottom).toBeLessThan(screen.height - 10);
  expect(bounds.left - bounds.contentRight).toBeGreaterThanOrEqual(32);
  await saveScreenshot(name, await page.screenshot());
}

test("post a selection with tags", async ({ page, extension, mockDiscourse }) => {
  const profile = connectedAdminProfile({
    name: "Night Sky Club", baseUrl: mockDiscourse.baseUrl, overrides: { defaultTags: "astronomy, reading-list" }
  });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id });
  const popup = await openClip(page, extension, "/perseids", perseids);
  const category = popup.getByLabel("Category", { exact: true });
  await category.focus();
  await category.selectOption({ label: "Community" });
  await category.blur();
  await expect(popup.getByLabel("Tags (optional)")).toHaveValue("astronomy, reading-list");
  await capture(page, popup, "post-selection", 1.16);
});

test("edit Markdown and add a note before connecting a forum", async ({ page, extension }) => {
  const popup = await openClip(page, extension, "/swifts", swifts);
  await popup.locator("summary").click();
  const markdown = popup.getByLabel("Clip Markdown");
  await expect(markdown).toHaveValue(/Swifts return in \*\*late April\*\*/);
  // Remove the duplicate source link in the default selection template.
  await markdown.fill((await markdown.inputValue()).replace(/\n\nhttps:.*$/, ""));
  await popup.getByLabel("Note (included above the clip)").fill("Check the old mill for nests.");
  await popup.locator("#note").blur();
  await expect(popup.getByRole("link", { name: "Connect a forum" })).toBeVisible();
  await capture(page, popup, "copy-markdown", 1);
});

test("reply to a topic by link in dark mode", async ({ page, extension, context, mockDiscourse }) => {
  // Use a stable example address in the visible field. Only the loopback
  // fixture receives the request, including the dummy profile's headers.
  await context.route(`${forum}/t/345.json`, async route => {
    // The API client is outside the browser's temporary certificate trust.
    const response = await context.request.get(`${mockDiscourse.baseUrl}/t/345.json`, {
      headers: route.request().headers(), ignoreHTTPSErrors: true, maxRedirects: 0
    });
    await route.fulfill({ response });
  });
  const profile = connectedAdminProfile({ name: "My notebook", baseUrl: forum });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id, theme: "dark" });
  const popup = await openClip(page, extension, "/craters", moon);
  await popup.getByLabel("Append to existing topic").check();
  const topic = popup.getByLabel("Topic link or ID");
  await topic.fill(`${forum}/t/journal/345`);
  await topic.blur();
  await expect(popup.locator("#topic-status")).toHaveText("#345: Research journal");
  await capture(page, popup, "reply-by-link", 1.25);
});

test("include the whole post with its author, date and permalink", async ({ page, extension }) => {
  const popup = await openClip(page, extension, `${forum}/t/perseids/42/2`, discussion);
  await popup.getByLabel("Whole Discourse post").check();
  await popup.locator("summary").click();
  await expect(popup.getByLabel("Clip Markdown")).toHaveValue(/\/p\/421\n\nSam, 2026-08-09:\n\n> Meet by the boathouse at \*\*10 pm\*\*\./);
  await capture(page, popup, "whole-post", 1);
});

test("connect a second forum with the User API", async ({ page, extension }) => {
  const profiles = [{ id: "notes", name: "My notebook" }, { id: "club", name: "Night Sky Club" }];
  await extension.setStorage({ profiles, activeProfileId: "club" });
  await page.goto(extension.optionsUrl);
  await page.getByLabel("Forum address (HTTPS)").fill(forum);
  await page.getByLabel("Forum address (HTTPS)").blur();
  await expect(page.getByRole("button", { name: "Authorize Clip To Discourse" })).toBeVisible();
  await saveScreenshot("connect-forum", await zoomedScreenshot(page, 856, 535, screen.width / 856));
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `test-results/settings-${width}.png` });
  }
});
