import assert from "node:assert/strict";
import test from "node:test";
import { AppError } from "../lib/errors";
import { readBody } from "../lib/http";

const url = "https://zibahub.vercel.app/api/auth/logout";
const sameOriginHeaders = {
  origin: "https://zibahub.vercel.app",
  host: "zibahub.vercel.app",
  "x-forwarded-proto": "https",
};

test("bodyless same-origin POST requests are accepted as empty objects", async () => {
  const request = new Request(url, {
    method: "POST",
    headers: sameOriginHeaders,
  });

  assert.deepEqual(await readBody(request), {});
});

test("zero-byte JSON and form POST bodies are accepted", async () => {
  const emptyJson = new Request(url, {
    method: "POST",
    headers: { ...sameOriginHeaders, "content-type": "application/json" },
    body: "",
  });
  assert.deepEqual(await readBody(emptyJson), {});

  const emptyForm = new Request(url, {
    method: "POST",
    headers: { ...sameOriginHeaders, "content-type": "application/x-www-form-urlencoded" },
    body: "",
  });
  assert.deepEqual(await readBody(emptyForm), {});
});

test("non-empty unsupported POST bodies remain rejected", async () => {
  const request = new Request(url, {
    method: "POST",
    headers: { ...sameOriginHeaders, "content-type": "text/plain" },
    body: "unexpected payload",
  });

  await assert.rejects(
    () => readBody(request),
    (error: unknown) => error instanceof AppError && error.status === 415,
  );
});

test("bodyless cross-origin POST requests are still rejected before parsing", async () => {
  const request = new Request(url, {
    method: "POST",
    headers: {
      ...sameOriginHeaders,
      origin: "https://attacker.example",
    },
  });

  await assert.rejects(() => readBody(request));
});
