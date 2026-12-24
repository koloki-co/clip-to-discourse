<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Clip To Discourse Roadmap

This roadmap lists outstanding features and improvements for the extension. Completed work is recorded in [CHANGELOG.md](../CHANGELOG.md) and Git history, and is removed from this file once shipped rather than left checked off.

Legend: [ ] not started, [~] in progress. Every item has a stable `Rxx` code; do not renumber or reuse codes. The next free code is R90.

---

## Next priority: first clip and relaunch

Work in this order. Prepare public changes locally and get Marcus's approval before publishing, submitting to a store, changing repository settings or posting announcements.

- [~] **R82 - Verify the store installation**. The [Chrome Web Store](https://chromewebstore.google.com/detail/clip-to-discourse/copdhiejkkdblhdcdjapcoalldkondhi) serves v0.22.0 as of 24 December 2026. The downloaded files opened in a clean Chromium profile and the [GitHub ZIP](https://github.com/koloki-co/clip-to-discourse/releases/latest) worked unpacked in Brave and Edge. Check a native store installation and User API approval on a test forum.
- [~] **R89 - Connect the store listing to the guide**. Check the [listing fields](../chrome-web-store-listing.md#listing-fields) with R06. Website currently opens Koloki and both Support and Privacy use GitHub redirects. After approval, verify the public links to the [guide](https://clip.koloki.co/), help and privacy pages.
- [~] **R83 - Relaunch**. Koloki links to [clip.koloki.co](https://clip.koloki.co/). Link the guide from the notebook article and show a worked clip on the existing [Meta topic](https://meta.discourse.org/t/392335), the blog and Koloki channels.
- [~] **R84 - Verify Chromium distribution**. Fresh-profile tests pass in Brave, Edge and Opera. A separate Vivaldi smoke test posted a link. Check native installation and complete Vivaldi QA. Review the [Edge submission and Opera decision](../docs/development/distribution.md) before publication. Revisit Safari if demand justifies a separate app distribution.

## Active development

### v1.0 Release Readiness

Gate items that must close before bumping to `1.0.0`.

- [~] **R06 - Verify the Chrome Web Store Privacy practices form**. The policy URL and permission explanations are updated and all three limited-use certifications are ticked. Confirm the saved data usage categories against the [disclosure checklist](../privacy-permission-justification.md), [policy](https://clip.koloki.co/privacy/), release manifest and [Google's requirements](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq).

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
