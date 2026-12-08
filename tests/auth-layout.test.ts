import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const alignment = readFileSync(new URL("../styles/high-contrast-alignment.css", import.meta.url), "utf8");

test("authentication pages use a shared centred bounded layout", () => {
  for (const path of ["../app/sign-in/page.tsx", "../app/sign-up/page.tsx", "../app/forgot-password/page.tsx", "../app/reset-password/page.tsx", "../app/verify-email/page.tsx"]) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.match(source, /className="shell page zh-auth-page/, `${path} must use the shared auth layout`);
  }
  assert.match(alignment, /body\.zh-app main \.zh-auth-page\s*\{[^}]*max-width:\s*680px\s*!important/s);
  assert.match(alignment, /body\.zh-app main \.zh-auth-page--compact\s*\{[^}]*max-width:\s*640px\s*!important/s);
  assert.match(alignment, /margin-inline:\s*auto\s*!important/);
});

test("auth forms remain viewport-safe at phone widths", () => {
  assert.match(alignment, /@media\s*\(max-width:\s*640px\)[\s\S]*?\.zh-auth-page[\s\S]*?width:\s*calc\(100%\s*-\s*28px\)\s*!important/);
  assert.match(alignment, /body\.zh-app main \.zh-auth-page--compact[\s\S]*?min-width:\s*0\s*!important/);
});
