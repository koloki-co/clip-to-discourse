// SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { fileURLToPath } from "node:url";
import { connectedAdminProfile, expect, test } from "./extension-fixtures.js";

const screen = { width: 1280, height: 800 };
const output = process.env.CLIP_TEST_EDGE === "1" ? ".private/edge" : "docs/images";
const image = name => fileURLToPath(new URL(`../../${output}/${name}.png`, import.meta.url));
const source = "https://fieldnotes.example/night-sky";
const article = `<!doctype html><meta charset="utf-8"><title>How to spot the Perseids</title>
<style>
  body { margin:0; background:#f6f3ea; color:#223648; font:24px/1.52 Georgia,serif }
  article { width:680px; padding:86px 0 0 90px }
  header { font:bold 22px system-ui; border-bottom:2px solid; padding-bottom:20px }
  h1 { font-size:52px; line-height:1.1; letter-spacing:-1.4px; margin:56px 0 24px }
  h2 { font-size:30px; margin:34px 0 0 }
  ::selection { background:#afcee8 }
</style>
<article>
  <header>Field notes / Astronomy</header>
  <h1>How to spot the Perseids</h1>
  <p>Every August the Earth passes through a trail of dust left by Comet Swift-Tuttle. On a clear night you can see the dust grains burn up as streaks of light.</p>
  <h2>Give your eyes time to adjust</h2>
  <p id="passage">Find a dark spot away from street lights. Allow <strong>20 minutes</strong> for your eyes to adjust before looking for meteors.</p>
  <p>Take a blanket, lie back and look up. The more sky you can see, the better your chances.</p>
</article>`;

// Capture the real extension action on an isolated example article. The
// browser's headless page capture excludes native popups, so composite the
// unmodified popup capture over the article in the same corner.
async function capture({ page, context, extension }, connected) {
  await context.route(source, route => route.fulfill({ contentType: "text/html", body: article }));
  await page.setViewportSize(screen);
  await page.goto(source);
  await page.locator("#passage").evaluate(element => window.getSelection().selectAllChildren(element));
  const popup = await extension.triggerAction(page);
  await expect(popup.getByLabel("Text selection")).toBeChecked();
  if (connected) {
    await popup.getByLabel("Category", { exact: true }).focus();
    await popup.getByLabel("Category", { exact: true }).selectOption("1");
    await expect(popup.getByLabel("Tags (optional)")).toHaveValue("astronomy, reading-list");
  } else {
    await popup.locator("summary").click();
    await expect(popup.getByLabel("Clip Markdown")).toHaveValue(/\*\*20 minutes\*\*/);
    await popup.getByLabel("Note (included above the clip)").fill("Pack a blanket for Saturday night.");
    await popup.locator("#note").blur();
  }
  await popup.evaluate(() => document.fonts.ready);
  const form = popup.locator("main");
  expect((await form.boundingBox()).height).toBeLessThan(760);
  const png = await form.screenshot();
  await page.evaluate(async base64 => {
    const overlay = new Image();
    overlay.src = `data:image/png;base64,${base64}`;
    overlay.style.cssText = "position:fixed; top:24px; right:44px; box-shadow:0 8px 28px #22364830";
    await overlay.decode();
    document.body.append(overlay);
    window.getSelection().selectAllChildren(document.getElementById("passage"));
  }, png.toString("base64"));
  await page.screenshot({ path: image(connected ? "post-selection" : "copy-markdown") });
}

test("copy a selection before connecting a forum", async ({ page, context, extension }) => {
  await capture({ page, context, extension }, false);
});

test("post a selection with tags", async ({ page, context, extension, mockDiscourse }) => {
  const profile = connectedAdminProfile({
    name: "My notebook", baseUrl: mockDiscourse.baseUrl, overrides: { defaultTags: "astronomy, reading-list" }
  });
  await extension.setStorage({ profiles: [profile], activeProfileId: profile.id, allowHttp: true });
  await capture({ page, context, extension }, true);
});

test("connect a forum", async ({ page, extension }) => {
  await page.setViewportSize(screen);
  await page.goto(extension.optionsUrl);
  await page.getByLabel("Discourse BaseURL").fill("https://forum.example.org");
  await page.getByLabel("Discourse BaseURL").blur();
  await expect(page.getByRole("button", { name: "Authorize Clip To Discourse" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: image("connect-forum") });
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `test-results/settings-${width}.png` });
  }
});
