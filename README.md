<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Clip To Discourse

Save a link, article or selection as a Discourse topic or reply. You can also copy the Markdown without connecting an account.

[<img src="docs/images/chrome-web-store-badge.png" alt="Available in the Chrome Web Store" width="204">](https://chromewebstore.google.com/detail/clip-to-discourse/copdhiejkkdblhdcdjapcoalldkondhi)

[clip.koloki.co](https://clip.koloki.co/) · [Recipes](https://clip.koloki.co/recipes/) · [Troubleshooting](https://clip.koloki.co/help/)

Use desktop Chrome 127+, Brave or Microsoft Edge. The [installation guide](https://clip.koloki.co/install/) covers the store and the [GitHub release ZIP](https://github.com/koloki-co/clip-to-discourse/releases/latest).

![A selected paragraph on an astronomy page and the Clip To Discourse popup with a category and two tags chosen](docs/images/post-selection.png)

## Try it on this page

1. Highlight the first sentence of this README and open the extension. It selects **Text selection** for you.
2. Open **Preview, edit or add a note**. Type `Try this with our reading group.` and choose **Copy Markdown**. Paste into an editor to see the note, page title, link and selection.
3. To publish directly, open **Settings**, enter your forum's HTTPS address and choose **Authorize Clip To Discourse** under **User API**. Approve access on your forum. You need an account that can post there.
4. Reopen the extension on a page. For a new topic choose a category and optional tags. For a reply, choose **Append to existing topic** and paste a topic link. Check the destination and press **Clip**.

Use `Ctrl+Shift+K` to open the popup. `Ctrl+Shift+L` posts immediately with a configured **Title + URL** profile. On macOS use `Command` instead of `Ctrl`. See [profiles, templates and shortcuts](https://clip.koloki.co/recipes/).

## Privacy

**There is no Clip To Discourse server.** The extension has no mechanism for sending data back to [Koloki](https://koloki.co). It reads the active page when you invoke it and converts the content to Markdown in your browser. Copying writes to your clipboard. When you post, your browser sends the clip and credentials directly to the Discourse forum you choose.

Profiles and keys stay in local extension storage. Recent topic IDs and fingerprints of clipped URLs last for the browser session. Your browser may sync the theme and toolbar icon preference. [Read the privacy policy](https://clip.koloki.co/privacy/) for site requests, retention and how to clear your data.

## Help and development

- [Ask on Discourse Meta](https://meta.discourse.org/t/392335) or [report a bug](https://github.com/koloki-co/clip-to-discourse/issues). [Report security concerns privately](SECURITY.md).
- [Contribute](CONTRIBUTING.md) · [How clipping works](https://clip.koloki.co/development/architecture/) · [Browser builds](https://clip.koloki.co/development/distribution/) · [Specification](spec/README.md) · [Roadmap](spec/roadmap.md) · [Changes](CHANGELOG.md)
- Developed by [Koloki](https://koloki.co). [Sponsor the project](https://github.com/sponsors/koloki-co).

Copyright Marcus Baw / Koloki Ltd. [GPL-3.0-only](LICENSE.md).
