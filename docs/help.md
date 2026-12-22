<!-- SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Help with clipping

## I cannot see Copy Markdown

Check the version in the popup. The [store listing](https://chromewebstore.google.com/detail/clip-to-discourse/copdhiejkkdblhdcdjapcoalldkondhi) may still show an older version during review. If clipboard access is blocked, open the preview and copy the text and any note manually.

## Which browsers can I use?

Use the [Chrome Web Store](https://chromewebstore.google.com/detail/clip-to-discourse/copdhiejkkdblhdcdjapcoalldkondhi) in Chrome or Brave on desktop. [Edge](https://support.microsoft.com/en-us/microsoft-edge/add-turn-off-or-remove-extensions-in-microsoft-edge-9c0ec68c-2fbc-2f2c-9ff0-bdc76f46b026) may ask you to allow extensions from other stores. [Vivaldi](https://help.vivaldi.com/desktop/appearance-customization/extensions/) also supports Chrome Web Store installations. Browser support for a store does not guarantee every extension feature. See [the test results](development/distribution.md) for what has been checked. There is no signed Firefox release yet.

## No text appears

Try an ordinary article in a browser tab. Browser settings, extension stores, some PDFs and content inside frames may be inaccessible. Select the passage before opening the popup. If **Full page text** includes navigation or misses part of an article, switch to **Text selection**. Posting cuts long bodies to 50,000 characters including a truncation notice. Copying keeps the whole body.

## My forum will not connect

Use the final HTTPS address in your browser after redirects, including any forum subdirectory. Check browser site access for that host. In Settings choose **Check site support**. Keep the Settings tab open until approval completes.

The forum administrator may need to allow your group to use User API keys with read and write scopes. Older sites may need the redirect URL under **Authorization details**. If User API is unavailable, ask for a restricted, single-user key and enter it with its username under **Admin API Key**. Avoid global administrator keys. Use **Test Connection** to check the account.

## The destination is missing

Check the selected profile and open the category list to load it. A topic link must start with your forum's address and use `/t/`. If you have a short `/p/` link, open it first and copy the resulting topic URL. Clear the reply field to see recent topic suggestions. If you cannot reply in Discourse itself, the extension cannot grant access.

## Discourse rejected my clip

Check required tags, title length, duplicate titles and posting permissions. A `401` usually means you need to reconnect. For `403`, check account access and API scopes. For `429`, wait before retrying. If the response was interrupted, first look on the forum to avoid posting twice.

Still stuck? [Open an issue](https://github.com/koloki-co/clip-to-discourse-chromium-extension/issues) with the browser and extension versions, steps and a public example. Remove private links, API keys, device codes and account details. [Report a security issue privately](https://github.com/koloki-co/clip-to-discourse-chromium-extension/security/advisories/new).
