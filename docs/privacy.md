<!-- SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Clip To Discourse privacy policy

**There is no Clip To Discourse server.** Your browser converts the page to Markdown. If you post a clip, your browser sends it directly to the Discourse forum you choose. You can also copy Markdown without connecting to a forum.

The extension has no mechanism for sending data back to its developer, Koloki Ltd. We receive no clips, browsing history, account details or usage reports. The extension contains no analytics or advertising. We do not sell user data.

This policy covers Clip To Discourse in Microsoft Edge and all other supported browsers.

## What the extension reads

When you invoke the extension, it reads the active page's address, title and, in the popup, page text, HTML and selection. On a Discourse page this can include a post's text, author, date and link. The popup holds a snapshot and your edits in memory until it closes. The direct shortcut reads the title and address. The extension does not monitor other page visits.

**Copy Markdown** writes the body and note to your system clipboard. It does not post a clip or read your clipboard. Clipboard history, other apps and device sync may retain copies. Clear them through your operating system.

## What reaches your forum

You choose a Discourse address and grant browser access to its host. The extension contacts that forum to approve, check or revoke access, load categories, tags and topic titles, and optionally fetch a toolbar icon. These requests can happen without posting. Authentication uses your forum credentials, such as a User API key and client identifier or an API key and username. The extension never asks for your forum password. Sign in on the forum itself.

Pressing **Clip** or using the direct posting shortcut sends your chosen content, source links, notes and destination information to the selected forum. New topics can include a title, tags and a separate featured URL. Check for private details, including tokens in URLs. The forum controls visibility, link previews, storage and deletion. Its own privacy policy applies.

Forum connections require HTTPS in builds after v0.22.0. A saved HTTP profile stays disconnected until you [reconnect over HTTPS](help.md#my-forum-will-not-connect). You can still clip an HTTP page.

If you use v0.22.0 or an earlier version with an advanced HTTP option, leave it off. HTTP can expose your clips and credentials in transit. Your browser may sync that old preference. Later builds ignore it.

If you open the extension on a private message or email, it can read that correspondence as page content. The original conversation's access restrictions do not carry over to a new post. Check who can read the destination topic or category before posting.

## What stays in the browser

- Local extension storage holds profiles, credentials, templates, clipping defaults and cached icons. These stay on this device. The extension adds no passphrase protection. Protect access to your browser profile.
- Browser sync can carry the theme and toolbar icon preference across devices.
- Browser session storage keeps up to five recent destination topic IDs and fingerprints of up to 50 clipped URLs for each connection. It uses a fingerprint of the profile and credentials to separate accounts. These records support recent topic suggestions and duplicate reminders. Copying adds no record.

## Review or remove your data

Open **Settings** to review your profiles and preferences. Use **Clear recent clips** in the popup for the current connection or restart the browser to clear session records. Use **Revoke authorization** before removing a User API profile. Ask your administrator to revoke a manually issued key. Deleting a profile removes its saved settings and keys. Uninstalling clears local extension storage. Manage browser sync separately. Remove published clips on the forum itself.

In Microsoft Edge, open `edge://extensions` and choose **Details** for Clip To Discourse to review or remove site access.

## Visiting this guide

Opening this guide is a separate website visit. GitHub Pages hosts the guide and your browser may ask GitHub for repository statistics. These requests include your IP address. The extension does not load this guide or request these statistics when you clip or copy a page.

## Store policy and contact

Clip To Discourse uses and transfers user data in accordance with the Chrome Web Store User Data Policy, including its [Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use). It uses this data only to prepare your clips, manage your forum connections and send the posts you choose to publish.

For privacy enquiries contact [Koloki Ltd](mailto:info@koloki.co). [Report a security concern privately](https://github.com/koloki-co/clip-to-discourse/security/policy).
