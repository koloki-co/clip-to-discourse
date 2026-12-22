// SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { cp, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = process.argv[2] ?? "extension";
if (!["extension", "firefox", "edge"].includes(target)) throw new Error("Unknown package target");
const filename = `clip-to-discourse-${target}.zip`;
const archivePath = path.join(rootDir, filename);

const chunkFiles = JSON.parse(await readFile(path.join(rootDir, "node_modules/.cache/clip-chunks.json"), "utf8"));
if (!chunkFiles.length || !chunkFiles.every((file) => /^chunks\/[\w-]+\.js$/.test(file))) {
  throw new Error("Invalid bundle outputs. Run npm run bundle before packaging.");
}

const runtimeFiles = [
  "manifest.json",
  "LICENSE.md",
  "THIRD-PARTY-NOTICES.md",
  "background.bundle.js",
  "popup/popup.html",
  "popup/popup.css",
  "popup/popup.bundle.js",
  "options/options.html",
  "options/options.css",
  "options/options.bundle.js",
  "shared/theme.css",
  "assets/fonts/Lato-Regular.ttf",
  "assets/fonts/Lato-Bold.ttf",
  "assets/fonts/OFL.txt",
  ...[16, 32, 48, 128].map(size => `assets/images/clip-to-discourse-logo-${size}.png`),
  ...chunkFiles
];

const stagingDir = await mkdtemp(path.join(tmpdir(), "clip-to-discourse-package-"));

async function packageFirefox() {
  // Generate an event page manifest in staging only. Never change the
  // Chromium service worker or permissions for a Firefox build.
  const pathToManifest = path.join(stagingDir, "manifest.json");
  const manifest = JSON.parse(await readFile(pathToManifest, "utf8"));
  delete manifest.minimum_chrome_version;
  manifest.background = { scripts: [manifest.background.service_worker], type: "module" };
  // Firefox reserves Ctrl+Shift+K for its Web Console on Linux and Windows.
  manifest.commands._execute_action.suggested_key.default = "Alt+Shift+K";
  manifest.browser_specific_settings = {
    gecko: {
      id: "clip-to-discourse@koloki.co",
      strict_min_version: "142.0",
      data_collection_permissions: {
        required: ["authenticationInfo", "websiteContent", "browsingActivity"]
      }
    }
  };
  await writeFile(pathToManifest, `${JSON.stringify(manifest, null, 2)}\n`);
  // Mozilla's CLI is needed only when explicitly building for Firefox.
  for (const command of [["lint"], ["build", "-a", rootDir, "-n", filename]]) {
    const { stdout } = await execFileAsync("npx", ["--yes", "web-ext@10.10.0", ...command, "-s", stagingDir]);
    console.log(stdout.trim());
  }
}

try {
  await Promise.all(runtimeFiles.map((file) => cp(
    path.join(rootDir, file),
    path.join(stagingDir, file)
  )));
  if (target !== "extension") {
    for (const file of ["popup/popup.html", "options/options.html"]) {
      const page = path.join(stagingDir, file);
      const html = await readFile(page, "utf8");
      const updated = html.replace(/https:\/\/chromewebstore\.google\.com\/detail\/[^"]+/g,
        "https://github.com/koloki-co/clip-to-discourse-chromium-extension/issues")
        .replaceAll("Chrome Web Store", "Support");
      if (updated.includes("chromewebstore.google.com")) throw new Error(`Check the store link in ${file}`);
      await writeFile(page, updated);
    }
  }
  await rm(archivePath, { force: true });
  if (target === "firefox") await packageFirefox();
  else await execFileAsync("zip", ["-qr", archivePath, "."], { cwd: stagingDir });
  const { size } = await stat(archivePath);
  console.log(`Extension archive: ${Math.ceil(size / 1024)} KiB`);
  if (size > 512 * 1024) {
    throw new Error("Archive exceeds 512 KiB. Check for accidental assets or duplicate chunks.");
  }
} finally {
  await rm(stagingDir, { recursive: true, force: true });
}
