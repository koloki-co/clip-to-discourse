<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Architecture

Clip To Discourse is a Manifest V3 Chromium extension. It sends a user-requested clip directly from the browser to the configured Discourse instance. It has no relay service.

## Runtime Entry Points

`manifest.json` declares three extension entry points:

| Surface | Source | Responsibility |
| --- | --- | --- |
| Action popup | `popup/popup.js` | Read the active page, choose a clip style and destination, build a post, and submit it. |
| Options page | `options/options.js` | Manage profiles, credentials, defaults, optional host access, connection checks, and User API authorization. |
| Service worker | `background.js` | Create context menus, handle the direct posting shortcut and refresh the toolbar icon when relevant settings change. |

`scripts/bundle.js` bundles those sources with esbuild into `popup/popup.bundle.js`, `options/options.bundle.js`, and `background.bundle.js`. The bundles are generated artifacts: edit source files, run `npm run bundle`, and reload the extension instead of editing a bundle.

## Clip Flow

```text
Active browser tab
  -> popup/popup.js injects a read-only page snapshot
  -> shared/extract.js transforms only the selected clip style's content
  -> shared/markdown.js applies the profile template
  -> popup/draft.js prepares the editable body and optional note
  -> Copy Markdown writes the body to the clipboard, or:
  -> shared/destination.js validates the destination
  -> shared/payload.js applies length limits for posts
  -> shared/discourse.js sends JSON directly to the configured Discourse API
```

The popup takes one snapshot when it opens and reuses it for submission. The injected function reads the page title, URL, article or main content, page content, and any text selection. It never sends this snapshot to the service worker or another server.

### Extraction By Clip Style

| Clip style | Input | Processing |
| --- | --- | --- |
| Title + URL | Page title and URL | No extraction pipeline. |
| Excerpt | Page text and HTML | Plain and Markdown excerpts are capped by `buildExcerpt()`. |
| Full page text | Article, main, or body HTML | Mozilla Readability, cleanup, Turndown with GFM support, relative URL resolution, and Markdown post-processing. |
| Text selection | Selected text and cloned selection HTML | Normalized plain text and Markdown conversion. |
| Whole Discourse post | Single selected post's `.cooked` body | Markdown blockquote, permalink and available author and date. |

`shared/markdown.js` chooses the profile template and expands tokens such as `{{title}}`, `{{url}}`, `{{excerpt}}`, `{{full-text}}`, and `{{text-selection-markdown}}`. `shared/payload.js` then creates either a new-topic payload (`title`, `raw`, optional `category`) or reply payload (`topic_id`, `raw`). It limits post bodies to 50,000 UTF-16 code units without splitting a Unicode surrogate pair and titles to 255 code units.

## Discourse API Boundary

`shared/discourse.js` handles the Discourse API. It sends posts, checks the connection and loads categories, tags and topic titles from the selected profile's base URL. New topics can include tags and a featured link if the selected category allows it. The two authentication schemes are:

- Admin API key: `Api-Key` and `Api-Username` headers.
- User API: `User-Api-Key` and optional `User-Api-Client-Id` headers.

Responses are converted to specific, actionable errors before the UI displays them. The service worker does not proxy API requests, and credentials must never be logged.

## Profiles And Storage

Profiles, their active identifier, and credentials are held in `chrome.storage.local`. They stay on the current browser device and are not synchronised through the user's browser account. `shared/settings.js` normalizes profiles, migrates pre-profile and pre-local-storage layouts, and serializes profile read-modify-write operations with the Web Locks API when available.

The toolbar favicon setting and theme choice live in `chrome.storage.sync`. Favicon data is cached locally against a profile ID and forum address. Changing the forum or deleting the profile clears its cached icon. A partial update to a different forum must never inherit the previous site's credentials, category, topic or tags.

`shared/recent.js` keeps five destination IDs and fingerprints of 50 exact source URLs per connection in `chrome.storage.session`. Only successful posts add entries. Drafts stay in the popup and are discarded when switching profiles or closing it.

## Permissions And Trust Boundaries

The extension has `activeTab` and `scripting` permissions so a user opening the popup can clip the current page without permanent access to every site. Access to a Discourse instance is requested as optional host permission from the options page when the user saves, tests, or authorizes that profile.

All builds require HTTPS for the destination forum. `shared/forum-url.js` validates addresses in Settings, when checking saved profiles and before each Discourse API request. The manifest limits optional host access to HTTPS. API and icon requests reject redirects. Older HTTP profiles remain available for editing, but the extension ignores the old opt-in and never upgrades an address or transfers its keys automatically. The source page can still use HTTP.

## User API Authorization

The options page checks the site's User API capabilities first. Modern Discourse instances use device authorization; older compatible instances use the Chrome identity redirect flow. In both cases the page creates an ephemeral RSA-OAEP key pair, decrypts the returned payload in memory, verifies its nonce, and stores only the resulting User API credential in the selected local profile. The private key is never persisted.

## Testing Boundaries

Unit tests cover pure extraction, Markdown, payload, settings, and API behavior. Playwright E2E tests load a copied unpacked extension in a fresh temporary Chromium profile, use loopback-only fixture servers and dummy credentials, and exercise the real popup, options page, service worker, and extension APIs. See [Troubleshooting](troubleshooting.md#browser-extension-tests) for the headless host-permission accommodation.
