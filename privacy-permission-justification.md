<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Chrome Web Store privacy practices

Single purpose: turn a web page or selection into a Markdown clip that the user can copy or post directly to their chosen Discourse forum.

## Before submission (R06)

Compare the Developer Dashboard's saved answers with the [manifest](manifest.json), [privacy policy](docs/privacy.md) and [Google's user data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq). Google requires disclosure even for local processing. The public store summary cannot confirm the saved answers.

- Review website content (text, HTML, links and selected or extracted content), web history (page title, URL and session fingerprints), authentication information (API keys and device authorisation) and personally identifiable information (forum usernames, account and client identifiers). Consider personal communications if users clip private messages. Read the dashboard definitions before confirming each category.
- The extension reads a page on demand. It has no continuous activity tracking, advertising or analytics. It can process sensitive content on pages the user chooses. Avoid a blanket claim that no user data is handled.
- Confirm the limited-use statements, who receives the data, local storage, browser sync, session retention and optional HTTP risk. Verify the exact public policy URL in a signed-out browser. Record the reviewed release version and date without storing a dashboard export in Git.

## Permission explanations

### storage

Store forum profiles, templates, API credentials and cached site icons locally. Sync only theme, toolbar icon preference and HTTP opt-in through the browser. Session storage keeps up to five recent topic IDs and fingerprints of the last 50 clipped URLs per connection for duplicate reminders.

### activeTab

Read the active page when the user opens the extension or invokes a clipping shortcut. The extension needs its title, URL and content to prepare the requested clip.

### scripting

Run the extension's bundled page reader in the active tab to capture text, selection, HTML and available post metadata. Conversion to Markdown takes place locally. The extension loads no remote executable code.

### identity

Complete the browser redirect flow for User API authorisation on older Discourse sites. Current sites can use device approval. The extension has no separate account service.

### contextMenus

Offer a command on a page, link or text selection to open the clip popup.

### Optional host access

Users can choose their own hosted or self-hosted Discourse forum. Request browser access for its host to authorise, test or revoke access, fetch available categories, tags, topic titles and the optional toolbar icon, and submit posts. HTTPS is the default. Plaintext HTTP requires explicit opt-in.

### Clipboard

Copy Markdown writes the prepared body and note to the system clipboard after a button click. The extension never reads the clipboard. It requests no persistent clipboard permission.
