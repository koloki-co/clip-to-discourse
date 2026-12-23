<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Chrome Web Store privacy practices

The answers below are for the version that adds **Copy Markdown**. In the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole), open **Clip To Discourse** and choose **Privacy practices**. Each paragraph under a field heading can be pasted into the corresponding box.

## Single purpose description

Clip To Discourse lets users save material from a web page to a Discourse forum of their choice. They can clip a link, a passage they have highlighted or the text of an article, add a note and post it as a new topic or a reply. They can also copy the clip as Markdown and paste it elsewhere without connecting a forum account.

## Permission justifications

### storage

Clip To Discourse stores the user's forum address, API credentials and clipping preferences on their device so they don't have to enter them each time they save a clip. If the user chooses to display the forum's icon in the toolbar, the extension saves a local copy of the icon too. Chrome can sync the theme, the toolbar icon preference and the setting that allows HTTP connections. During a browser session, the extension remembers recent topic IDs so it can suggest where to post a reply. It also keeps a fingerprint of each recently clipped URL so it can warn the user before they post the same page twice.

### activeTab

Clip To Discourse uses temporary access to the active tab only when the user asks to clip a page. When the user opens the popup, the extension reads the page title, address, text and HTML, including any passage the user has highlighted. This lets the user choose how much of the page to save and include a link back to the source. The keyboard shortcut for posting a link reads only the title and address. The extension does not monitor the user's browsing.

### scripting

Clip To Discourse runs a script in the active tab when the user asks to clip a page. The script reads the page structure so the extension can preserve links and formatting, such as bold text in a highlighted passage. On a Discourse page, it can also identify the post containing the selection and include the author's name, the date and a link to that post. The script is packaged with the extension, and the conversion to Markdown takes place in the browser.

### identity

Clip To Discourse uses Chrome's Identity API to connect to Discourse forums that require a browser redirect for authorisation. Chrome provides a return address for the extension. When the user chooses to connect, Chrome opens the forum's approval page and passes the forum's response back to the extension. This lets the user grant access without having to copy an API key by hand. The user signs in to their own forum and does not need a separate Clip To Discourse account.

### contextMenus

Clip To Discourse adds a clipping option to the menu that appears when the user right-clicks a page, a link or a passage they have highlighted. Choosing the option opens the extension's popup with any selected text ready to clip. The user can then review the clip, copy it or post it to their forum. Opening the menu or choosing the option does not publish anything.

### Host permission justification

Users can connect Clip To Discourse to any Discourse forum, including one they host themselves. The extension cannot know the forum's address in advance, so it asks for access to the specific site the user enters in Settings. It connects directly to that forum to authorise, test or revoke access, look up categories, tags and topic titles, and send the clips the user chooses to post. It can also fetch the forum's icon for the toolbar. The extension requires HTTPS unless the user explicitly enables HTTP in Settings.

## Remote code

No. All the code that Clip To Discourse runs, including the libraries that extract article text and convert it to Markdown, is distributed with the extension.

## Privacy policy URL

https://github.com/koloki-co/clip-to-discourse-chromium-extension/blob/main/docs/privacy.md

## Before submission (R06)

Use this checklist to review the saved answers against the [manifest](manifest.json), [privacy policy](docs/privacy.md) and [Google's user data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq). The public listing shows only part of what the publisher has declared.

- **Data usage:** Disclose website content (text, HTML, selections and links), web history (page titles, URLs and recent clip fingerprints), authentication information (API keys and approval codes) and personally identifiable information (forum usernames and account identifiers). Include personal communications because the extension can read and clip private messages and emails. Google's FAQ includes data processed locally.
- **Storage:** For each connection, the extension keeps up to five recent topic IDs and fingerprints of up to 50 recently posted URLs. It uses a fingerprint of the profile and credentials to keep accounts separate. The user can clear these records from the popup or by restarting the browser.
- **Clipboard:** Clicking **Copy Markdown** writes the clip and any note to the system clipboard. It creates no entry in the recent clips list. The extension never reads the clipboard and requests no permanent clipboard access.
- **Limited use:** Check each certification against how the extension handles data. The user's chosen forum receives requests to connect and look up posting options even before the user posts a clip. Koloki receives no clips, credentials or usage analytics. Check that the policy explains the risks of enabling HTTP.
- **Final check:** Open the saved policy URL while signed out. Record the version and date once the dashboard review is complete. Keep dashboard exports out of Git.
