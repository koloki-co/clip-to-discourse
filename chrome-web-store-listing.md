<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Chrome Web Store listing

The short description matches `manifest.json`. The [public listing](https://chromewebstore.google.com/detail/clip-to-discourse/copdhiejkkdblhdcdjapcoalldkondhi) offers v0.22.0 as of 24 December 2026.

## Short description

Save links, articles and selected text to Discourse as topics or replies, or copy Markdown without an account.

## Detailed description

Keep a reading list in a Discourse topic, collect sources for a project or share a short passage with your community.

Highlight a paragraph on a web page and open Clip To Discourse. It picks up your selection and keeps formatting such as links and bold text. Add a note, edit the Markdown and copy it into your editor. You can try this without an account.

Your browser converts the page to Markdown. When you post, your browser sends the clip directly to your chosen Discourse forum. There is no Clip To Discourse server. The extension sends no data to Koloki and includes no analytics.

To post directly, enter your forum's HTTPS address in Settings. Choose User API and approve access in Discourse. Your forum must allow User API keys and your account must have permission to post. If User API is unavailable, your administrator can provide a scoped, single-user API key.

For a new topic, choose a category, edit the title and add tags. You can feature the source link beside the title in categories that support it. For a reply, paste a topic link or pick a recent topic. Check the destination, then click Clip.

Choose a title and link, a short excerpt, readable article text or a selection. On Discourse you can also select text inside a post and clip the whole post with its permalink. Save different defaults and templates for each forum or account.

Ctrl+Shift+K opens the popup. Ctrl+Shift+L posts a link immediately when your active profile has Title + URL and a default destination. Use Command instead of Ctrl on macOS.

The extension stores credentials locally and keeps recent destinations and duplicate reminders for the browser session. Copying writes to your system clipboard.

Requires Chrome 127 or later.

## Listing fields

- Category: retain Tools. Language: English.
- Official URL: https://koloki.co/ (verified publisher under the title)
- Homepage URL: https://clip.koloki.co/ (Website under Details)
- Support URL: https://clip.koloki.co/help/
- Privacy policy: https://clip.koloki.co/privacy/
- [Privacy practices and permissions](privacy-permission-justification.md)

Use the [dedicated URL fields](https://developer.chrome.com/docs/webstore/cws-dashboard-listing#additional-fields) for clickable links. The guide URL in the description appears as plain text. Check each destination on the public listing after changes are approved.

## Store artwork

Run `s/export-store` after the release version changes. It builds the extension, captures the screenshots and puts all eight PNGs in `.private/chrome-web-store/`. Open `.private/chrome-web-store-preview.png` to check the icon on light and dark backgrounds and the screenshots at half size. The command needs the [development tools](CONTRIBUTING.md#prerequisites), `rsvg-convert` and ImageMagick 7. It doesn't upload anything.

In the [Developer Dashboard](https://chrome.google.com/webstore/devconsole), open **Clip To Discourse** and choose **Store listing**. Use these files for the [image fields](https://developer.chrome.com/docs/webstore/images):

| Field | File | Size |
| --- | --- | --- |
| Store icon | [clip-to-discourse-128.png](assets/images/clip-to-discourse-store-128.png) | 128 × 128, transparent |
| Small promotional tile | [small-440x280.png](assets/images/clip-to-discourse-store-small.png) | 440 × 280 |
| Marquee promotional tile | [marquee-1400x560.png](assets/images/clip-to-discourse-store-marquee.png) | 1400 × 560 |

The store icon has transparent space around the [Rim logo](assets/images/clip-to-discourse-rim.svg). The toolbar icons keep their full size. The [promotional artwork](assets/images/clip-to-discourse-store.svg) uses the same logo and [landscape](assets/images/field-notes.svg) as the first screenshot. Keep the three SVGs together when editing them.

## Screenshots

The screenshots show the packaged extension with fictional articles, a sample discussion and a local test forum. A tab screenshot omits the browser popup, so the [generator](tests/e2e/store.screenshots.js) captures the popup separately and places it over the source page. Check the version in the popup footer before uploading the five 1280 × 800 RGB PNGs in this order:

1. [Post a selection with tags](docs/images/post-selection.png)
2. [Preview, annotate and copy Markdown](docs/images/copy-markdown.png)
3. [Reply by topic link in dark mode](docs/images/reply-by-link.png)
4. [Copy a whole Discourse post with attribution](docs/images/whole-post.png)
5. [Set up a second profile with the Discourse User API](docs/images/connect-forum.png)

After approval, check the screenshots and version on the public listing.
