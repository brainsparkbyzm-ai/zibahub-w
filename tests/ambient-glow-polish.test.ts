import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const css = readFileSync(new URL("../styles/ambient-glow-polish.css", import.meta.url), "utf8");

test("ambient polish is limited to visual depth and motion properties", () => {
  const declarations = [...css.matchAll(/^\s*([a-z-]+)\s*:/gim)].map((match) => match[1].toLowerCase());
  assert.ok(declarations.length > 0);
  for (const property of declarations) {
    assert.ok(
      ["box-shadow", "transition", "transform"].includes(property),
      `unexpected non-polish CSS property: ${property}`,
    );
  }
});

test("ambient polish uses subtle layered shadows and restrained hover lift", () => {
  assert.match(css, /0 0 24px rgba\(255, 255, 255,/);
  assert.match(css, /0 16px 38px rgba\(12, 27, 44,/);
  assert.match(css, /translateY\(-2px\)/);
});

test("ambient polish respects reduced-motion preferences", () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /transition:\s*none/);
  assert.match(css, /transform:\s*none/);
});

test("ambient polish does not override the site's colors, fonts or layout", () => {
  assert.doesNotMatch(css, /^\s*(?:color|background(?:-[a-z]+)?|font(?:-[a-z]+)?|margin(?:-[a-z]+)?|padding(?:-[a-z]+)?|width|height|display|grid-[a-z-]+|flex(?:-[a-z-]+)?)\s*:/gim);
});
