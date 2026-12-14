import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const stylesheet = readFileSync(new URL("../styles/video-reference.css", import.meta.url), "utf8");
const globalStyles = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

test("video reference stylesheet is loaded after every legacy stylesheet", () => {
  assert.ok(
    globalStyles.trimEnd().endsWith('@import "../styles/video-reference.css";'),
    "video-reference.css must stay last in the global import cascade",
  );
});

test("video palette remains navy, orange, cream and white", () => {
  for (const token of [
    "--zh-navy-900: #0B1B2B",
    "--zh-orange-500: #FF7A1A",
    "--zh-cream-50: #F6F1E9",
    "--zh-white: #FFFFFF",
  ]) {
    assert.ok(stylesheet.includes(token), "missing design token: " + token);
  }
});

test("desktop, tablet and narrow mobile breakpoints remain present", () => {
  for (const breakpoint of ["1180px", "1020px", "760px", "540px", "360px"]) {
    assert.ok(stylesheet.includes("max-width: " + breakpoint), "missing responsive breakpoint " + breakpoint);
  }
});

test("portrait mobile navigation keeps white text on the navy drawer", () => {
  const contrastGuard = stylesheet.slice(stylesheet.lastIndexOf("Final contrast guard"));
  assert.match(contrastGuard, /body\.zh-app \.zh-header \.zh-menu::before/);
  assert.match(contrastGuard, /body\.zh-app \.zh-header \.zh-drawer \*/);
  assert.match(contrastGuard, /-webkit-text-fill-color: #F6F7FA !important/);
  assert.match(contrastGuard, /#FDBA74/);
});

test("reduced-motion preferences disable transitions and long animations", () => {
  assert.match(stylesheet, /prefers-reduced-motion:\s*reduce/);
  assert.match(stylesheet, /transition-duration:\s*\.01ms/);
});

test("video stylesheet has balanced CSS block delimiters", () => {
  const withoutComments = stylesheet.replace(/\/\*[\s\S]*?\*\//g, "");
  const open = (withoutComments.match(/{/g) || []).length;
  const close = (withoutComments.match(/}/g) || []).length;
  assert.equal(open, close, "CSS opening and closing braces should be balanced");
});
