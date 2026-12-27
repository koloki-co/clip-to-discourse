<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Clip To Discourse Roadmap

This roadmap lists outstanding features and improvements for the extension. Completed work is recorded in [CHANGELOG.md](../CHANGELOG.md) and Git history, and is removed from this file once shipped rather than left checked off.

Legend: [ ] not started, [~] in progress. Every item has a stable `Rxx` code; do not renumber or reuse codes. The next free code is R90.

---

## Next priority: first clip and relaunch

Work in this order. Prepare public changes locally and get Marcus's approval before publishing, submitting to a store, changing repository settings or posting announcements.

- [~] **R89 - Connect the store listing to the guide**. Support and Privacy now link to the guide. Verify that Website under Details on the [public Chrome Web Store listing](https://chromewebstore.google.com/detail/clip-to-discourse/copdhiejkkdblhdcdjapcoalldkondhi) opens [the guide](https://clip.koloki.co/). The verified publisher link should still open Koloki.
- [~] **R84 - Verify Chromium distribution**. Enrol Koloki Ltd and complete company verification before [Microsoft Edge Add-ons submission](../docs/development/distribution.md#microsoft-edge-add-ons). Check the HTTPS-only release ZIP and live privacy policy. After certification, verify installation, User API approval and posting from the published build. Add the store link to the guide. Track Vivaldi QA separately from the relaunch. Defer Opera and Safari listings until there is demand.
- [~] **R83 - Relaunch**. Once the Chrome links and Edge listing are verified, link the guide from the notebook article and show a worked clip on the existing [Meta topic](https://meta.discourse.org/t/392335), the blog and Koloki channels.

## Active development

### Security And Privacy

- [ ] **R67 - Offer opt-in passphrase protection for locally stored credentials** using a user-chosen passphrase, key derivation, authenticated encryption, a clear forgotten-passphrase warning, and a migration path for existing local credentials. This is for security-conscious users and must remain optional rather than blocking the default local-only credential flow.

---

## Future Enhancements

### User Experience

#### Enhanced Selection Clipping
- [ ] **R22 - Support clipping disjoint text ranges** where the browser supports [multi-range selections](https://developer.mozilla.org/en-US/docs/Web/API/Selection/rangeCount). The current Markdown extraction reads only the first range. Use Firefox to verify that formatting survives across ranges.

### Platform Expansion

#### Firefox Support
- [~] **R43 - Run full functional QA on Firefox** before submitting to AMO. [Initial checks](../docs/development/distribution.md#firefox-desktop-preview) cover both authorisation flows, native host permission, context-menu clipping, shortcuts, clipboard writes and replies. Check account-free pasting, profiles, tags and the bundled Readability warnings. Verify the declared minimum version and data consent on a clean install.

---

## Technical Debt And Maintenance

### Code Quality
- [ ] **R46 - Make connection errors consistent across the popup and Settings**. HTTP responses already use the shared Discourse error formatter; give network failures and unreadable responses actionable messages too.

### Performance
- [ ] **R51 - Measure template rendering during clipping**. Cache parsed templates only if profiling shows a measurable benefit for realistic profile templates.
