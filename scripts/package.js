// SPDX-FileCopyrightText: 2025 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { cp, mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const archivePath = path.join(rootDir, "clip-to-discourse-extension.zip");

const chunkFiles = JSON.parse(await readFile(path.join(rootDir, ".cache/clip-chunks.json"), "utf8"));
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
  "assets/images/clip-to-discourse-logo-128.png",
  ...chunkFiles
];

const stagingDir = await mkdtemp(path.join(tmpdir(), "clip-to-discourse-package-"));

try {
  await Promise.all(runtimeFiles.map((file) => cp(
    path.join(rootDir, file),
    path.join(stagingDir, file)
  )));
  await rm(archivePath, { force: true });
  await execFileAsync("zip", ["-qr", archivePath, "."], { cwd: stagingDir });
  const { size } = await stat(archivePath);
  console.log(`Extension archive: ${Math.ceil(size / 1024)} KiB`);
  if (size > 512 * 1024) {
    throw new Error("Archive exceeds 512 KiB. Check for accidental assets or duplicate chunks.");
  }
} finally {
  await rm(stagingDir, { recursive: true, force: true });
}
