<!-- SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Help with clipping

## I cannot see Copy Markdown

Check the version at the bottom of the popup. **Copy Markdown** needs v0.22.0 or later. If you [installed the ZIP](install.md#install-the-zip-from-github), update it manually. If clipboard access is blocked, open the preview and copy the text and any note manually.

## Which browsers can I use?

See [Install](install.md) for Chrome, Brave and Microsoft Edge. [Vivaldi](https://help.vivaldi.com/desktop/appearance-customization/extensions/) also supports Chrome Web Store installations. Browser support for a store does not guarantee every extension feature. See [the test results](development/distribution.md) for what has been checked. There is no signed Firefox release yet.

## No text appears

Try an ordinary article in a browser tab. Browser settings, extension stores, some PDFs and content inside frames may be inaccessible. Select the passage before opening the popup. If **Full page text** includes navigation or misses part of an article, switch to **Text selection**. Posting cuts long bodies to 50,000 characters including a truncation notice. Copying keeps the whole body.

## My forum will not connect

Use the final HTTPS address in your browser after redirects, including any forum subdirectory. Check browser site access for that host. In Settings choose **Check site support**. Keep the Settings tab open until approval completes.

If your saved address starts with `http://`, ask your forum administrator for its HTTPS address. Revoke the old key on the forum or ask the administrator to revoke it. Enter the new address in Settings, authorise again and choose your posting defaults. Changing the address clears the old credentials and destinations from the form. You can still clip HTTP pages and use **Copy Markdown** without connecting.

The forum administrator may need to allow your group to use User API keys with read and write scopes. Older sites may need the redirect URL under **Authorization details**. If User API is unavailable, ask for a restricted, single-user key and enter it with its username under **Admin API Key**. Avoid global administrator keys. Use **Test Connection** to check the account.

## The destination is missing

Check the selected profile and open the category list to load it. A topic link must start with your forum's address and use `/t/`. If you have a short `/p/` link, open it first and copy the resulting topic URL. Clear the reply field to see recent topic suggestions. If you cannot reply in Discourse itself, the extension cannot grant access.

## Discourse rejected my clip

Check required tags, title length, duplicate titles and posting permissions. A `401` usually means you need to reconnect. For `403`, check account access and API scopes. For `429`, wait before retrying. If the response was interrupted, first look on the forum to avoid posting twice.

## Get help

Ask a question on [Discourse Meta](https://meta.discourse.org/t/392335) or [report a bug on GitHub](https://github.com/koloki-co/clip-to-discourse/issues). Include the browser and extension versions, steps and a public example. Remove private links, API keys, device codes and account details. [Report a security issue privately](https://github.com/koloki-co/clip-to-discourse/security/policy).
