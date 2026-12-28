<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Clip To Discourse

## Overview

[Clip To Discourse](https://clip.koloki.co/) converts web content to Markdown in the browser. Copying requires no connection. Posting sends the clip directly to the configured Discourse site with the user's credentials.

### Separation Of Concerns

- Frequent choices (clip style, destination) live in the popup
- Less frequently changed settings (API key, base URL, username) live in a settings page

## 3. Core User Experience

### 3.1 First clip

Open the popup from the extension icon, context menu or keyboard. Select a clip style, then optionally edit the Markdown and add a note. **Copy Markdown** works without a forum. With a connected profile, choose a new topic or an existing topic and press **Clip** to post. Neither action requires a bookmark.

## 4. UI Components

### 4.1 Extension Popup (Primary UI)

Displayed when the extension icon is clicked.

#### 4.1.0 Active Profile (frequently changed)

- Profile selector to switch between saved Discourse configurations.
- Selection immediately changes which Discourse instance and defaults are used.

#### 4.1.1 Clip Style (frequently changed)

Radio buttons or checkboxes (mutually exclusive):

- Title + URL only
- Title + URL + short excerpt
   - excerpt = first N lines or characters of visible text
- Full page text
   - extracted readable content (not raw HTML)
- Text selection
   - selected text and its Markdown structure
- Whole Discourse post (only for a selection within a single post)
- screenshot (future, not MVP)
- Link to Archive.org saved version of the page (possibly with automatic trigger to archive the page) (future, not MVP)

Only one clip style can be active per clip.

Defaults:

- MVP default: Title + URL
- Selection override: if a non-whitespace browser text selection exists when the popup opens, "Text Selection" is checked automatically, overriding the initially active profile's default. This happens once on open; it is not re-applied if the user selects another clip style or switches profiles. There is no per-profile opt-out. See [context-menu.md](context-menu.md) ("Automatic Clip Style Selection") for implementation details.

#### 4.1.2 Destination Mode (frequently changed)

Dropdown or radio buttons:

- Create new topic - requires a category selected by name, stored and sent as its Category ID
- Append to existing topic - accepts a positive numeric topic ID or an absolute topic link from the configured forum, including its base path. A post link selects its topic. The popup looks up the title on the saved forum. Settings saves only the ID.

When connected, category fields load the visible category tree from Discourse on first interaction and display names rather than requiring users to discover numeric IDs. The selected category ID remains the stored and transmitted value.

The popup must dynamically show/hide:

- CategoryId field (new topic mode)
- TopicId field (append mode)

#### 4.1.3 Optional per-clip metadata

- Tags: an optional, comma-separated field for new topics. The popup pre-fills it from the active profile and loads suggestions from that profile's Discourse site when the field is opened. Manual entry still works without suggestions. Per-clip edits do not change the profile. Entries are trimmed and deduplicated before sending; a blank field omits `tags`.

The optional preview shows editable Markdown and, for a new topic, an editable title. A note goes above the clip, separated by a blank line. Each style keeps its edits for the life of the popup; changing profiles clears all edits. Posting honours the length limit. Copy Markdown writes the full body, including the note, to the clipboard without creating a post. The clipboard belongs to the operating system and may be synced by its settings.

Selecting text within a single Discourse post offers a separate **Whole Discourse post** option. It captures the formatted body and a short post permalink, plus author and date where available. A featured link is opt-in for new topics after the site reports support in the chosen category. Replies omit it.

After successful posts, `chrome.storage.session` keeps the last five destination topic IDs and fingerprints of the last 50 exact source URLs per profile and connection. The popup warns about repeats and lets the user clear this history. Restarting the browser clears it too. Copying does not add entries.

### 4.1.4 Visual Style (MVP)

- Use the Lato font across popup and settings UI.
- Popup and settings use the Clip To Discourse semantic theme tokens, with System, Light, and Dark choices.
- The light theme retains the `#D6C9AA` outer background and `#577188` primary action color.

### 4.2 Settings Page (Infrequently changed)

Accessible via:

- Chrome Extensions → Extension Details → Options
or
- Popup → “Settings” link/button

The header and bottom of the form each have a **Save Settings** button. Both submit the same form. Disable both while saving or when the form matches the saved settings. Show **Settings saved.** beside both buttons on success and announce it once. Changing the theme saves it immediately.

Save global preferences independently of the forum profile. A preference change alone must work without a forum or a site permission prompt. If one storage write fails, keep only the outstanding edits pending for retry.

User API approval and revocation apply to the profile that started the operation, even if the popup switches to another profile. Keep other edits pending. Revoking a User API key must leave the profile disconnected until the user explicitly reconnects or chooses another authentication method. If another tab has changed the same profile, tell the user to reload Settings before saving so an older form cannot restore a revoked key.

#### 4.2.1 Required settings

- Forum address (HTTPS), e.g. `https://forum.example.com`, stored without a trailing slash
- Authentication method:
   - User API authorization through Discourse's device authorization flow, with the encrypted credential returned by polling and stored in `chrome.storage.local`; this is the preferred user-facing path and does not require an allowlisted callback URL
   - Redirect-based `/user-api-key/new` authorization as a compatibility fallback for older Discourse sites that do not advertise device authorization
   - Administrator-generated single-user API key and API username, entered manually as a fallback

#### 4.2.2 Optional settings

- Default clip style
- Default destination mode
- Default category / Topic ID
- Default tags: comma-separated, pre-fills the popup's Tags field for new topics. Settings offers suggestions when the saved profile has browser access to its Discourse site. Opening the field does not request access.
- Title template for new topics, e.g. Clip: {{title}} or Clip {{date}}: {{title}}

#### 4.2.3 Multiple profiles

- Users can save multiple Discourse configurations (profiles).
- Settings UI must allow creating, naming, deleting, and switching profiles.
- Popup must allow quick switching of the active profile.
- A global option allows using the destination site favicon for the extension toolbar icon.
- Changing a profile's forum clears the old credentials, category, topic, tags and cached favicon. Template and style preferences remain in the profile.

## 5. Clipping Behaviour

### 5.1 Content extraction rules

#### Full page text (implementation notes)

- Use Mozilla Readability to extract the primary article content (`charThreshold: 500`).
- Convert HTML to Markdown with Turndown + GFM tables/strikethrough.
- Apply get-md inspired cleanup defaults: aggressive noise removal, heading normalization, code block normalization, relative URL resolution, and post-processing to normalize spacing.
- Bundle these dependencies into the extension at build time (no runtime CDN imports).

#### User API credential encryption

- Request RSA-OAEP padding for User API authorization.
- Use SHA-1 as the OAEP digest because Discourse's OpenSSL implementation uses `PKCS1_OAEP_PADDING` with its default digest; the User API protocol version does not select a different OAEP digest.

#### Title + URL

- Title comes from `document.title`
- Trim whitespace sensibly, don't post a solid unformatted block of text
- Title Fallback: “{{datetime}} Clipped with Clip To Discourse” (most discourses will not allow topics to be created with identical titles)
- URL comes from `window.location.href`

Format as per the below block

```
### {{Title}}
{{URL}}

```

The above renders as a H3 header in Discourse, which is visually distinct without being too large. A bare URL on its own line triggers Oneboxing.

#### Short excerpt

- Extract visible text from page
- Truncate to configurable limit (e.g. 500–1000 characters)
- No attempt to summarise (pure truncation, there is no AI)

#### Full page

- Extract readable article content
- Exclude:
   - navigation
   - scripts
   - styles

Markdown output only for MVP (no raw HTML retention)

### 5.2 Discourse payload format

The extension limits the body to 50,000 UTF-16 code units before posting. Individual forums may impose lower limits.

New topic

POST /posts.json

Fields:

- title
- raw
- category (optional integer category ID, only used when creating a new topic)
- tags (optional array of names)
- featured_link (optional source URL, when enabled for this category)

Reply to topic

POST /posts.json

Fields:

- topic_id
- raw

### 5.3 Markdown structure (guideline)

All clip styles should produce predictable, searchable Markdown.

Example (Title + URL only):

### Example Page
https://example.com

Example (Excerpt):

### Example Page
https://example.com

> First few lines of content…
> truncated…

https://example.com

Example (Full page):

### Example Page
https://example.com

---

<full extracted text>

---

https://example.com

The final bare URL ensures Discourse Oneboxing.

## 6. Storage & State

### 6.1 Chrome storage

Use `chrome.storage.local` for profiles (including credentials) and `activeProfileId`.

Use `chrome.storage.sync` for `useFaviconForIcon` and the selected theme. Ignore the obsolete `allowHttp` preference.

There is no Clip To Discourse server. The extension must send clips and credentials directly to the selected forum and must not report data or usage to Koloki.

## 7. Permissions

The [manifest](../manifest.json) requests `storage`, `activeTab`, `scripting`, `identity` and `contextMenus`. Request optional HTTPS host access for the selected forum within a user action. Copying uses a clipboard write from a button click. No clipboard read or bookmarks access is needed.

## 8. Security Model (MVP)

* API key is stored client-side, never sent to any external service other than the user’s Discourse instance.
* All builds require HTTPS for forum requests, including authorisation and optional icons. Reject API and icon redirects. Treat saved HTTP profiles as disconnected and prompt the user to reconnect. Never upgrade a URL automatically or reuse its credentials at a different address. Users can still copy Markdown and clip from HTTP pages.

Documentation must suggest that users:

- use a specific Discourse user for the API key
- avoid admin keys, instead used a scoped key with permissions as appropriate

## 9. Explicit Non-Goals (MVP)

These are deliberately excluded from initial implementation:

- Automatic bookmarking sync
- Background scraping
- AI summarisation
- Cross-device sync beyond Chrome storage

## 10. Future Enhancements (Post-MVP)

- Bookmark-triggered clipping
- Daily log topic mode
- Highlight-to-clip
- Firefox / Safari ports
