import assert from "node:assert/strict";
import test from "node:test";
import { isNoIndexDeployment, isProductionDeployment } from "../lib/deployment";

test("only real Vercel and Netlify production deployments are production", () => {
  assert.equal(isProductionDeployment({ VERCEL: "1", VERCEL_ENV: "production" }), true);
  assert.equal(isProductionDeployment({ VERCEL: "1", VERCEL_ENV: "preview", NODE_ENV: "production" }), false);
  assert.equal(isProductionDeployment({ VERCEL: "1", VERCEL_ENV: "development", NODE_ENV: "production" }), false);
  assert.equal(isProductionDeployment({ NETLIFY: "true", CONTEXT: "production" }), true);
  assert.equal(isProductionDeployment({ NETLIFY: "true", CONTEXT: "deploy-preview", NODE_ENV: "production" }), false);
  assert.equal(isProductionDeployment({}), false);
});

test("preview deployments are noindex, while actual production remains indexable", () => {
  assert.equal(isNoIndexDeployment({ VERCEL: "1", VERCEL_ENV: "preview" }), true);
  assert.equal(isNoIndexDeployment({ VERCEL: "1", VERCEL_ENV: "development" }), true);
  assert.equal(isNoIndexDeployment({ NETLIFY: "true", CONTEXT: "deploy-preview" }), true);
  assert.equal(isNoIndexDeployment({ SITE_NOINDEX: "true", VERCEL: "1", VERCEL_ENV: "production" }), true);
  assert.equal(isNoIndexDeployment({ VERCEL: "1", VERCEL_ENV: "production" }), false);
  assert.equal(isNoIndexDeployment({ NETLIFY: "true", CONTEXT: "production" }), false);
  assert.equal(isNoIndexDeployment({ NODE_ENV: "production" }), false);
});
