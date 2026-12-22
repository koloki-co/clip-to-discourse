<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Chrome Web Store listing

Use this copy with the release that adds Markdown copying. The short description matches `manifest.json`.

## Short description

Save links, articles and selected text to Discourse as topics or replies, or copy Markdown without an account.

## Detailed description

Keep a reading list in a Discourse topic, collect sources for a project or share a short passage with your community.

Highlight a paragraph on a web page and open Clip To Discourse. It picks up your selection and keeps formatting such as links and bold text. Add a note, edit the Markdown and copy it into your editor. You can try this without an account.

To post directly, connect your forum in Settings. Choose User API and approve access in Discourse. Your forum must allow User API keys and your account must have permission to post. If User API is unavailable, your administrator can provide a scoped, single-user API key.

For a new topic, choose a category, edit the title and add tags. You can feature the source link beside the title in categories that support it. For a reply, paste a topic link or pick a recent topic. Check the destination, then click Clip.

Choose a title and link, a short excerpt, readable article text or a selection. On Discourse you can also select text inside a post and clip the whole post with its permalink. Save different defaults and templates for each forum or account.

Ctrl+Shift+K opens the popup. Ctrl+Shift+L posts a link immediately when your active profile has Title + URL and a default destination. Use Command instead of Ctrl on macOS.

The extension converts content in your browser. Posting sends the clip directly to your chosen Discourse site. The extension stores credentials locally and keeps recent destinations and duplicate reminders for the browser session. Koloki receives no clips or usage analytics. Copying writes to your system clipboard.

Requires Chrome 127 or later.

## Listing fields

- Category: retain Tools. Language: English.
- Support: https://github.com/koloki-co/clip-to-discourse-chromium-extension/issues
- Privacy policy after merge: https://github.com/koloki-co/clip-to-discourse-chromium-extension/blob/main/docs/privacy.md
- Website after the guide is live: https://clip.koloki.co/
- [Privacy practices and permissions](privacy-permission-justification.md)

## Screenshots

Run `npm run screenshots` after the version and icon changes. The generator uses a local sample article with a real text selection, a test forum and the packaged extension. It places the captured popup over the article because a page screenshot excludes the browser's action popup. Upload the 1280 × 800 RGB PNGs in this order:

1. [Post a selection with tags](docs/images/post-selection.png)
2. [Preview, annotate and copy Markdown](docs/images/copy-markdown.png)
3. [Connect with the Discourse User API](docs/images/connect-forum.png)

Check the [public listing](https://chromewebstore.google.com/detail/clip-to-discourse/copdhiejkkdblhdcdjapcoalldkondhi) after approval. Replace the old screenshots together so the store no longer labels available features as coming soon.
