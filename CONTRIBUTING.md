<!-- SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd -->
<!-- SPDX-License-Identifier: GPL-3.0-only -->

# Contributing

Thanks for helping improve Clip to Discourse! This guide covers local setup, testing, and release flow.

## Prerequisites

- Node.js 22.12+ and npm, plus `zip`, `unzip` and OpenSSL 1.1.1 or later for the browser tests.
- Playwright Chromium, installed once with `npx playwright install chromium`.

## Local setup

- Clone the repository: `git clone https://github.com/koloki-co/clip-to-discourse.git`
- Open the checkout: `cd clip-to-discourse`
- Install dependencies: `npm ci`
- Run lint: `s/lint`
- Run unit and Playwright extension tests: `s/test`
- Run core-logic coverage thresholds: `npm run test:coverage`
- Run the complete build: `s/build`
- Package for the Chrome Web Store: `npm run package`
- After editing [the Rim logo](assets/images/clip-to-discourse-rim.svg), run `s/export-icons` with `rsvg-convert` installed.
- Rebuild just the screenshots with `npm run screenshots` or prepare [all the store images](chrome-web-store-listing.md#store-artwork) with `s/export-store`.
- [Additional browser builds and checks](docs/development/distribution.md)

## Extension development

1. Open `chrome://extensions` and enable Developer mode.
2. Click "Load unpacked" and select this repository folder.
3. Run `npm run dev` to rebuild on changes, then click "Reload" for the extension.

## User guide

Install `requirements.txt` in a Python 3.11+ virtual environment. Run `s/docs` to preview on the first available localhost port from 8000 to 8030. Run `s/check-docs-nav` and `zensical build --clean --strict` before committing documentation changes. With uv, use `uv run --no-project --with-requirements requirements.txt s/docs`.

Only enable publishing after approval. In GitHub Pages, select GitHub Actions as the source and configure `clip.koloki.co`. Verify domain ownership, point its CNAME at `koloki-co.github.io`, enable HTTPS and set the repository variable `CLIP_DOCS_ENABLED` to `true`. Dispatch the User guide workflow on `main`. Verify the guide, screenshots, policy and sitemap over HTTPS before updating public links.

## Browser Extension Tests

`npm run test:e2e` loads the packaged extension into a temporary Chromium profile. The source article uses HTTP and the mock forum uses HTTPS. Both servers run on loopback with dummy data. Each test worker generates a short-lived certificate with OpenSSL and tells the isolated browser to trust its public key. No system trust settings change. Headless Chromium cannot accept extension host-access prompts, so the tests check the package requests only optional HTTPS access and grant the mock forum host in a temporary manifest copy.

The release and Chrome Web Store publishing workflows install Chromium and run this suite before creating or uploading a release package.

### Native Toolbar Favicon Check

Playwright verifies favicon fetching, caching, and the action title, but Chromium does not expose native toolbar pixels to automation. Before a release, load the unpacked extension in Chromium, enable “Use destination site favicon for the toolbar icon” in Settings, save, and confirm the toolbar uses the destination favicon. Disable the setting and confirm the fallback Clip To Discourse icon returns.

## Versioning and releases

- Ensure `manifest.json` and `package.json` stay in sync (CI enforces this).
- Preview release output: `npm run release:dry`
- Create a release commit and tag: `npm run release`
- Push the tag to trigger the release workflow.
