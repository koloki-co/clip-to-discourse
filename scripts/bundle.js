import { context } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";

const entryPoints = ["popup/popup.js", "options/options.js", "background.js"];
const watchMode = process.argv.includes("--watch");

const buildOptions = {
  entryPoints,
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2020",
  // Splitting lets popup.js's dynamic import() of shared/extract.js (and its
  // Turndown/Readability dependencies, see R50) land in its own chunk file
  // instead of being inlined into every entry point that shares code with it.
  // esbuild also hoists code shared by 2+ entry points into further chunks;
  // Record the actual outputs so old hashed chunks cannot enter a release.
  splitting: true,
  outbase: ".",
  outdir: ".",
  entryNames: "[dir]/[name].bundle",
  chunkNames: "chunks/[name]-[hash]",
  sourcemap: false,
  logLevel: "info"
};

if (watchMode) {
  const ctx = await context(buildOptions);
  await ctx.watch();
  console.log("Watching for changes...");
} else {
  const { build } = await import("esbuild");
  const { metafile } = await build({ ...buildOptions, metafile: true });
  const chunks = Object.keys(metafile.outputs).filter((file) => file.startsWith("chunks/"));
  // Zensical's clean build removes the repository's top-level .cache.
  await mkdir("node_modules/.cache", { recursive: true });
  await writeFile("node_modules/.cache/clip-chunks.json", JSON.stringify(chunks));
}
