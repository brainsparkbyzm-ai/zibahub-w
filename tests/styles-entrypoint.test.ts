import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const entrypointUrl = new URL("../app/globals.css", import.meta.url);
const entrypoint = readFileSync(entrypointUrl, "utf8");
const imports = [...entrypoint.matchAll(/^\s*@import\s+["']([^"']+)["']\s*;\s*$/gm)]
  .map((match) => match[1]);

const expectedCascade = [
  "../styles/system.css",
  "../styles/home.css",
  "../styles/global-polish.css",
  "../styles/homepage-fixes.css",
  "../styles/local-design-overrides.css",
  "../styles/site-consistency.css",
  "../styles/professional-standard.css",
  "../styles/green-premium.css",
  "../styles/high-contrast-alignment.css",
  "../styles/ambient-glow-polish.css",
  "../styles/reference-marketplace.css",
];

test("global stylesheet entrypoint keeps the reviewed cascade order and imports every layer once", () => {
  assert.deepEqual(imports, expectedCascade);
  assert.equal(new Set(imports).size, imports.length, "a CSS layer must not be imported more than once");
  assert.match(entrypoint, /@import\s+url\(["']https:\/\/fonts\.googleapis\.com\/css2\?family=Manrope/);
});

test("every active stylesheet exists and does not introduce a hidden nested import", () => {
  for (const path of imports) {
    const fileUrl = new URL(path, entrypointUrl);
    assert.ok(existsSync(fileUrl), `missing active stylesheet: ${path}`);
    const css = readFileSync(fileUrl, "utf8");
    assert.doesNotMatch(css, /^\s*@import\b/gm, `nested stylesheet import found in ${path}`);
  }
});

test("site-wide alignment and final marketplace polish remain the last cascade layers", () => {
  assert.equal(imports.at(-3), "../styles/high-contrast-alignment.css");
  assert.equal(imports.at(-2), "../styles/ambient-glow-polish.css");
  assert.equal(imports.at(-1), "../styles/reference-marketplace.css");
  const alignment = readFileSync(new URL(imports.at(-3)!, entrypointUrl), "utf8");
  const marketplace = readFileSync(new URL(imports.at(-1)!, entrypointUrl), "utf8");
  assert.match(alignment, /--zh-page-width:\s*1320px/);
  assert.match(alignment, /@media\s*\(max-width:\s*980px\)/);
  assert.match(alignment, /@media\s*\(max-width:\s*640px\)/);
  assert.match(marketplace, /--zh-brand-burgundy:\s*#82143f/);
  assert.match(marketplace, /font-family:\s*"Manrope"/);
});
