<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# s/

Tiny bash wrappers for repeated processes. Run from anywhere in the repo; each one `cd`s to the repo root itself.

- `s/lint` - run ESLint.
- `s/test` - run the unit and packaged-extension e2e test suites once.
- `s/build` - lint, test, bundle, and verify versions (`npm run build`).
- `s/export-icons` - render the extension and guide icons from `assets/images/clip-to-discourse-rim.svg` with `rsvg-convert` (librsvg). The original `clip-to-discourse-logo.svg` is retained for reference.
- `s/export-store` - rebuild the [Chrome Web Store artwork and screenshots](../chrome-web-store-listing.md#store-artwork) and collect the PNGs in `.private/chrome-web-store/`. Requires Playwright Chromium, `rsvg-convert` and ImageMagick 7.
- `s/docs` - preview the user guide with Zensical. Install `requirements.txt` first.
- `s/check-docs-nav` - check that every Markdown page in `docs/` appears in the guide navigation.
- `s/refresh-cws-token` - regenerate the Chrome Web Store API refresh token via Google's OAuth consent flow, writing it to the local `chrome-web-store.env` and the `chrome-web-store` GitHub Actions environment secret. Requires a browser step to approve the consent screen; see `scripts/refresh-cws-token.js` for details and the note on avoiding the 7-day Testing-mode expiry.
