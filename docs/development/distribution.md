<!-- SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Browser distribution

See [Install](../install.md) for the Chrome Web Store and the unpacked GitHub release. Only submit to an additional store after checking the release archive in its browser and agreeing who will maintain updates. The commands here only build or test local files.

## Chromium tests

Install OpenSSL, then run `npm ci` and `npx playwright install chromium`. The tests use a fresh unpacked copy of the ZIP, temporary profiles and an HTTPS loopback Discourse fixture:

```sh
npm run test:e2e
CLIP_TEST_BROWSER=/path/to/browser npx playwright test
```

On 27 December 2026 the HTTPS-only development build passed all 22 tests in Chromium, Brave 159.1.101.68 and Edge 159.0.4402.72 on Linux. The suite covers copying, editing, User API device approval, posting with dummy credentials, profiles, tags and themes. It also checks that a saved HTTP profile stays disconnected while the user can still copy Markdown from an HTTP page. The tests pregrant the HTTPS loopback host in the temporary copy. Check store installation, permission prompts and approval on a test forum separately before announcing support.

In a separate check with temporary profiles on a virtual display, the pinned Chromium and Brave toolbar icons showed the extension logo before connection. Turning on the forum favicon in Settings showed the fixture's icon. Turning it off restored the original 16 × 16 pixels in both browsers.

Vivaldi 8.3.4191.64 timed out before Playwright could establish a browser context. A separate headless smoke test used a temporary profile, an instrumented copy of the extension and a loopback host grant. Its popup captured the test page title and URL, posted them to the expected category and showed **Clipped successfully**. The full suite and native installation still need checking.

## Microsoft Edge Add-ons

Edge users can already install from the Chrome Web Store or load the GitHub ZIP unpacked. The following steps prepare a separate Microsoft Edge Add-ons submission.

```sh
npm run package:edge
CLIP_TEST_EDGE=1 CLIP_TEST_BROWSER=/path/to/msedge npx playwright test
CLIP_TEST_EDGE=1 CLIP_SCREENSHOTS=1 CLIP_TEST_BROWSER=/path/to/msedge npx playwright test
```

The Edge ZIP uses the same runtime with a Support link in place of the Chrome Web Store link. The manifest has no `update_url`. The last command writes five 1280 × 800 screenshots to `.private/edge/`. Microsoft recommends a 300 × 300 px listing logo and accepts 128 × 128 px as a minimum. The promotional tiles are optional.

On 27 December a separate check loaded the unmodified development ZIP contents in a fresh Edge profile. Edge initially granted no host access. Accepting the native permission prompt granted access only to the HTTPS loopback host. User API device approval, a new topic, a reply and revocation succeeded against the mock forum.

Before submission, check the [Edge developer policies](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies) against the package and the published [privacy policy](../privacy.md). Sections 1.2 and 1.5.5 require secure transmission of sensitive data. Verify that the release ZIP requests optional HTTPS access only and that a saved HTTP profile cannot post.

1. Load the extracted `clip-to-discourse-edge.zip` through Developer mode in `edge://extensions`. Exercise the first clip and both posting destinations. Record the results against the exact release version.
2. Complete [company enrolment and verification](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/create-dev-account) for Koloki Ltd. In [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview), create a listing for Clip To Discourse. Use the manifest summary and the [store copy](https://github.com/koloki-co/clip-to-discourse/blob/main/chrome-web-store-listing.md), omitting the Chrome requirement. Provide the support and privacy URLs, language, category and data handling answers.
3. Reviewer instructions: open an ordinary article, select a paragraph, open the extension, preview and copy. For posting, provide a disposable test forum via the store's private reviewer field. Include the forum address, a restricted test account and a writable category. Never include production credentials or an API key in the ZIP.
4. Check [Microsoft's porting guide](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/developer-guide/port-chrome-extension) and [submission fields](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/publish-extension). Obtain approval before uploading or submitting. After certification, check the public version and repeat the install test.

## Opera

Defer a separate catalogue entry until users request it. Opera 142.0.6098.63 passed the earlier 17-test suite on 22 December 2026. An extra listing adds another submission and update cycle. [Opera's guidelines](https://help.opera.com/en/extensions/publishing-guidelines/) prefer 612 × 408 screenshots, up to 800 × 600, so a submission would need its own captures. Check the install route on the target desktop version before advertising it.

## Firefox desktop preview

Run `npm run package:firefox`. This runs the pinned Mozilla `web-ext` CLI via `npx` for lint and build. It adds no dependency to the runtime or the Chromium release. The output is an unsigned `clip-to-discourse-firefox.zip` for local testing. Use `about:debugging`, **This Firefox**, **Load Temporary Add-on**. Restarting Firefox removes it.

The generated manifest uses a module event page, the proposed ID `clip-to-discourse@koloki.co` and a Firefox 142 minimum for built-in data declarations. Keep the existing `chrome.*` calls while the compatibility APIs work. Firefox needs the permission request directly in the click handler.

In a fresh Firefox 162.0.1 profile on Linux, a temporary installation passed these checks with a local mock forum and dummy credentials:

1. Load the event page, save a theme with `storage.sync`, accept the native site permission prompt and test the connection.
2. Complete both device approval and the older `identity.launchWebAuthFlow` redirect, including verification of the returned User API key.
3. Select text, use the context menu to open the popup, check the Markdown and post a new topic. Confirm the mock received the selection and the intended category.
4. Press `Ctrl+Shift+L` and check the resulting title and URL.
5. Open the popup with `Alt+Shift+K`. Firefox reserves `Ctrl+Shift+K` for its [Web Console](https://firefox-source-docs.mozilla.org/devtools-user/keyboard_shortcuts/) on Linux and Windows. The macOS shortcut remains `Command+Shift+K`.
6. Open the popup page as an extension tab with the test article selected. Click **Copy Markdown** and check that the clipboard write succeeds. Paste a link ending in `/t/example/345/3` into the reply field and confirm the mock receives `topic_id: 345`.

These checks used Selenium and a temporary installation. The clipboard check verified the browser's reported write result. Check the pasted text from the native popup and an account-free profile before release.

`web-ext lint` reported zero errors and two dynamic `innerHTML` warnings in Mozilla Readability's bundled `Readability.js`. Review the detached document handling when updating that dependency. The extension must never render extracted HTML directly in the popup.

### Signing and AMO upload

1. Complete R43. Confirm the permanent extension ID with Koloki before first signing. Review the [data declarations](https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/) for authorisation, URLs and website content, including the account-free path.
2. From the release tag, run `npm ci` and `npm run package:firefox`. Prepare a separate source archive from the tag with `git archive --format=zip --output=clip-to-discourse-source.zip HEAD`. Check it contains the lockfile and sources. Give reviewers the Node version, npm commands and required `zip` utility.
3. After approval, use [AMO Developer Hub](https://addons.mozilla.org/developers/) to submit the extension ZIP for listed distribution, then upload the source archive and build instructions. Include the privacy policy, reviewer steps and Firefox screenshots. Keep signing credentials out of Git.
4. Mozilla signs the accepted build. Install the signed XPI from the public listing in a fresh profile, check the version and repeat the smoke tests before linking it. See [Mozilla's signing guide](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/).
