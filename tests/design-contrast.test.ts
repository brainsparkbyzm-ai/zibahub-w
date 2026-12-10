import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { serializeJsonLd } from "../lib/json-ld";

const css = readFileSync(new URL("../styles/high-contrast-alignment.css", import.meta.url), "utf8");

function luminance(hex: string) {
  const channels = hex.slice(1).match(/.{2}/g)!.map((part) => {
    const value = Number.parseInt(part, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground: string, background: string) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test("white CTA text meets WCAG AA contrast against both dark brand gradient stops", () => {
  const gradient = css.match(/background:\s*linear-gradient\(135deg,\s*(#[0-9a-f]{6})\s+0%,\s*(#[0-9a-f]{6})\s+100%\)/i);
  assert.ok(gradient, "the shared CTA gradient should define two explicit colors");
  for (const color of [gradient[1], gradient[2]]) {
    assert.ok(contrastRatio("#ffffff", color) >= 4.5, `white CTA text contrast is too low on ${color}`);
  }
});

test("body copy stays regular weight while headings and controls retain a clear hierarchy", () => {
  assert.ok(css.includes("body.zh-app :where(h1,h2,h3,h4,h5,h6,.page-title,.section-title) {\n  font-weight: 750 !important;"));
  assert.ok(css.includes("body.zh-app main :where(p,li,dd,dt,figcaption,small,.muted,.muted-text,.text-muted,.subtle,.description,.subtitle,.helper-text,.form-hint,.lede,.jobs-intro,.jobs-field-help) {\n  font-weight: 400 !important;"));
});
test("core text colors meet WCAG AA normal-text contrast on white", () => {
  const colors = ["#101b2a", "#26384a", "#43566b", "#17283b", "#075b39", "#5a6c7d", "#34485a", "#176b3d", "#08783d"];
  for (const color of colors) {
    assert.ok(css.toLowerCase().includes(color), `shared stylesheet should retain tested text color ${color}`);
    assert.ok(contrastRatio(color, "#ffffff") >= 4.5, `text contrast is too low for ${color}`);
  }
});

test("sitewide CSS contains tablet and phone layout breakpoints", () => {
  assert.match(css, /@media\s*\(max-width:\s*980px\)/i, "tablet breakpoint should be present");
  assert.match(css, /@media\s*\(max-width:\s*640px\)/i, "phone breakpoint should be present");
  assert.match(css, /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/i, "tablet grids should collapse to two columns");
  assert.match(css, /grid-template-columns:\s*minmax\(0,\s*1fr\)/i, "phone grids should collapse to one column");
  assert.match(css, /overflow-x:\s*auto/i, "wide tables should remain scrollable on small screens");
});


test("JSON-LD safely escapes HTML-sensitive characters before script embedding", () => {
  const serialized = serializeJsonLd({
    headline: "</script><script>alert(1)</script>&\u2028\u2029",
  });

  assert.equal(serialized.includes("<"), false);
  assert.equal(serialized.includes(">"), false);
  assert.equal(serialized.includes("&"), false);
  assert.ok(serialized.includes("\\u003c/script\\u003e"));
  assert.ok(serialized.includes("\\u0026"));
  assert.ok(serialized.includes("\\u2028"));
  assert.ok(serialized.includes("\\u2029"));
});
