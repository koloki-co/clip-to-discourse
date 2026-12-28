<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Your first clip

Copy a passage as Markdown or post it straight to your Discourse forum as a topic or reply.

[![Available in the Chrome Web Store](images/chrome-web-store-badge.png)](https://chromewebstore.google.com/detail/clip-to-discourse/copdhiejkkdblhdcdjapcoalldkondhi){ .store-badge }
[Browser instructions and ZIP download](install.md)

**Your browser sends clips straight to your forum.** There is no Clip To Discourse server. The extension sends no data to Koloki. [How your data is handled](privacy.md)

## Copy a quote without an account

1. On an ordinary web page, highlight a paragraph. Click the extension icon or press `Ctrl+Shift+K` (`Command+Shift+K` on macOS).
2. The popup selects **Text selection**. Open **Preview, edit or add a note**. Add a reminder and check the text and source link.
3. Choose **Copy Markdown**. Paste into a text editor or the Discourse composer. Nothing has been posted.

![A passage about swifts, a note to check the old mill for nests and the editable Markdown with its source link](images/copy-markdown.png)

Want a link instead? Choose **Title + URL**. **Title + URL + excerpt** adds a short extract. **Full page text** tries to find the main article and preserve its formatting. The browser blocks clipping on some pages, including the Chrome Web Store.

## Connect your forum

1. Open **Settings** or **Connect a forum**. Enter your forum's HTTPS address, such as `https://forum.example.org`. Include any path where the forum is installed, such as `/community`. Leave off the topic path.
2. Choose **User API**, then **Authorize Clip To Discourse**. Allow browser access to your forum. Check the address before you sign in.
3. Keep Settings open. Approve access in Discourse, entering the code from Settings if asked. Check which account connected. If the site blocks User API keys, see [connection help](help.md).
4. Choose a default category for new topics or paste a topic link for replies. Choose **Save Settings** at the bottom of the page. In versions after v0.22.0 you can also save at the top right. Both buttons turn grey when there are no changes left to save.

![Settings with a sample Discourse address and the recommended User API option](images/connect-forum.png)

## Post a clip

Open the extension again on the page you want to clip. Check the profile. Choose **Create new topic** and a category, or **Append to existing topic** and paste the destination topic's link. For example, `https://forum.example.org/t/reading/345/8` selects topic `345`. The `8` is a position in the conversation. If the title is unavailable, check the destination yourself.

Check the audience before pressing **Clip**. A post can be public even if the source page was private. Editing the Markdown changes this clip only. Closing the popup or switching profiles discards your edits.

![A new topic in Community with astronomy and reading-list tags](images/post-selection.png)

Next: [set up a reading list](recipes.md), [solve a problem](help.md) or [review privacy](privacy.md).

For contributors: [architecture](development/architecture.md), [adding styles](development/extending-clip-styles.md), [development troubleshooting](development/troubleshooting.md), [browser builds](development/distribution.md), [releases](development/releasing.md) and [language choice](development/typescript-migration-decision.md).
