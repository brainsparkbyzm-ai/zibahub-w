import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const appRoot = new URL("../app", import.meta.url);
const sourceFiles: string[] = [];

function collectTsx(directory: string) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) collectTsx(path);
    else if (entry.isFile() && entry.name.endsWith(".tsx")) sourceFiles.push(path);
  }
}

test("application TSX files do not contain common UTF-8 mojibake sequences", () => {
  collectTsx(appRoot.pathname);
  const issues: string[] = [];
  const mojibake = /Â·|Ã.|â€™|â€“|â€œ|â€|ï¿½/;

  for (const path of sourceFiles) {
    const lines = readFileSync(path, "utf8").split(/\r?\n/);
    lines.forEach((line, index) => {
      if (mojibake.test(line)) issues.push(`${path.replace(appRoot.pathname, "app") }:${index + 1}: ${line.trim()}`);
    });
  }

  assert.deepEqual(issues, [], `Fix corrupted text encoding:\\n${issues.join("\\n")}`);
});
