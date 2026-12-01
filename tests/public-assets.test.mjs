import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const sourceRoot = new URL("../src/", import.meta.url);
const publicRoot = fileURLToPath(new URL("../public/", import.meta.url));

test("root-relative static assets use the exact names in public", () => {
  // Check directory entries so Windows catches case mismatches too.
  const publicFiles = new Set(
    readdirSync(publicRoot, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const path = relative(publicRoot, join(entry.parentPath, entry.name));
        return `/${path.split(sep).join("/")}`;
      }),
  );
  const sourceFiles = readdirSync(sourceRoot, { recursive: true })
    .filter((file) => /\.(?:js|jsx|css)$/.test(file))
    .map((file) => new URL(file.split(sep).join("/"), sourceRoot));
  sourceFiles.push(new URL("../index.html", import.meta.url));
  const assetPattern = /["'`](\/[\w./-]+\.(?:png|jpe?g|webp|svg|mp3))["'`]/gi;

  const missing = [];
  for (const file of sourceFiles) {
    const source = readFileSync(file, "utf8");
    for (const [, asset] of source.matchAll(assetPattern)) {
      if (!publicFiles.has(asset)) missing.push(`${file.pathname}: ${asset}`);
    }
  }

  assert.deepEqual(missing, [], "Missing assets or mismatched filename case");
});
