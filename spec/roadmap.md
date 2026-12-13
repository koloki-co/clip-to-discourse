<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Clip To Discourse Roadmap

This roadmap lists outstanding features and improvements for the extension. Completed work is recorded in [CHANGELOG.md](../CHANGELOG.md) and Git history, and is removed from this file once shipped rather than left checked off.

Legend: [ ] not started. Every item has a stable `Rxx` code; do not renumber or reuse codes. The next free code is R75.

---

## Active Development

### v1.0 Release Readiness

Gate items that must close before bumping to `1.0.0`.

- [ ] **R06 - Verify the Chrome Web Store Privacy practices form** against the released manifest and actual data handling. Review the [permission justifications](../privacy-permission-justification.md), then confirm or update the saved form in the Developer Dashboard.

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
