<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Clip To Discourse Roadmap

This roadmap lists outstanding features and improvements for the extension. Completed work is recorded in [CHANGELOG.md](../CHANGELOG.md) and Git history, and is removed from this file once shipped rather than left checked off.

Legend: [ ] not started, [~] in progress. Every item has a stable `Rxx` code; do not renumber or reuse codes. The next free code is R90.

---

## Next priority: first clip and relaunch

Work in this order. Prepare public changes locally and get Marcus's approval before publishing, submitting to a store, changing repository settings or posting announcements.

- [ ] **R75 - Refresh the Chrome Web Store listing**. Show a real selection, the resulting Markdown and User API setup. Generate distinct store-sized screenshots and check the published description, privacy URL and support links.
- [ ] **R76 - Accept topic links in the popup and Settings**. Keep numeric IDs, validate the forum and show the destination title when available. Include links to individual replies.
- [ ] **R77 - Add a note and edit the topic title** for a single clip without changing the profile's templates.
- [ ] **R78 - Preview and edit the Markdown** before sending. Show truncation and keep the fast posting path.
- [ ] **R79 - Copy Markdown without a connection**. Allow all clip styles before account setup and keep copied content on the device.
- [ ] **R80 - Reduce the release archive**. Package runtime assets only, use a smaller logo and check the resulting size and contents.
- [ ] **R81 - Write the first-clip guide**. Lead the README with installation and a worked example. Cover keyboard shortcuts, tags, account requirements, troubleshooting, reading lists, research and shared excerpts. Prepare a user guide for `clip.koloki.co`.
- [ ] **R82 - Prepare and verify a release**. Include profile tag defaults, suggestions and lazy extraction. Check R06, run a clean profile test, review release notes and verify the version available after publication.
- [ ] **R83 - Relaunch**. Correct GitHub topics and description, link the install page from Koloki and the notebook article, and share a short demonstration on the existing [Meta topic](https://meta.discourse.org/t/392335), the blog and Koloki channels.
- [~] **R84 - Verify Chromium distribution**. Marcus confirms Brave works in daily use. Test Edge, Vivaldi and Opera with fresh profiles. Document verified install routes, prepare Edge Add-ons submission and assess the Opera catalogue. Follow with Firefox (R37-R43). Revisit Safari if demand justifies a separate app distribution.

### After the first clip

- [ ] **R85 - Offer a featured link** on new topics where the category permits it, as [requested on Meta](https://meta.discourse.org/t/392335/3).
- [ ] **R86 - Offer recent reply destinations** scoped to the chosen account, with a way to clear them.
- [ ] **R87 - Warn about duplicate clips** on the same forum without sending browsing history to a search service or preventing deliberate repeats.
- [ ] **R88 - Clip an individual Discourse post** with its author, date, permalink and formatted text.
- [ ] **R89 - Publish the user guide** on GitHub Pages with HTTPS and verify links from the store and repository.

## Active development

### v1.0 Release Readiness

Gate items that must close before bumping to `1.0.0`.

- [ ] **R06 - Verify the Chrome Web Store Privacy practices form** against the released manifest and actual data handling. Check local credential storage, HTTP opt-in, clipboard use and [Google's current requirements](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq). Review the [permission justifications](../privacy-permission-justification.md), then confirm or update the saved form in the Developer Dashboard.

### Security And Privacy

- [ ] **R67 - Offer opt-in passphrase protection for locally stored credentials** using a user-chosen passphrase, key derivation, authenticated encryption, a clear forgotten-passphrase warning, and a migration path for existing local credentials. This is for security-conscious users and must remain optional rather than blocking the default local-only credential flow.

---

## Future Enhancements

### User Experience

#### Enhanced Selection Clipping
- [ ] **R22 - Support clipping disjoint text ranges** where the browser supports [multi-range selections](https://developer.mozilla.org/en-US/docs/Web/API/Selection/rangeCount). The current Markdown extraction reads only the first range. Use Firefox to verify that formatting survives across ranges.

### Platform Expansion

#### Firefox Support
- [ ] **R37 - Verify Firefox Manifest V3 API compatibility** for `scripting.executeScript`, `action.openPopup`, `storage.sync`, and the `identity` redirect flow for older Discourse sites. Test optional host access separately in R40.
- [ ] **R38 - Add Firefox-specific manifest settings** for the [background event page](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/background#cross-browser_manifest_v3_background_scripts), extension ID, minimum Firefox version and [required data collection declaration](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/browser_specific_settings#data_collection_permissions).
- [ ] **R39 - Decide whether to retain `chrome.*` or adopt `browser.*` with a polyfill**
- [ ] **R40 - Verify the optional host permissions flow on Firefox**
- [ ] **R41 - Add a Firefox build target using `web-ext build`**
- [ ] **R42 - Document AMO signing and upload**
- [ ] **R43 - Run full functional QA on Firefox**

---

## Technical Debt And Maintenance

### Code Quality
- [ ] **R45 - Share destination ID validation between clipping paths**. The popup and keyboard shortcut currently parse category and topic IDs separately. Cover missing and invalid IDs for both new topics and replies with focused tests.
- [ ] **R46 - Make connection errors consistent across the popup and Settings**. HTTP responses already use the shared Discourse error formatter; give network failures and unreadable responses actionable messages too.

### Performance
- [ ] **R51 - Measure template rendering during clipping**. Cache parsed templates only if profiling shows a measurable benefit for realistic profile templates.
