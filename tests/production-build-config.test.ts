import assert from "node:assert/strict";
import test from "node:test";
import { getDirectMigrationUrl, isProductionDeployment } from "../scripts/production-build-config.mjs";

test("detects only production deployments on Vercel and Netlify", () => {
  assert.equal(isProductionDeployment({ VERCEL: "1", VERCEL_ENV: "production" }), true);
  assert.equal(isProductionDeployment({ VERCEL: "1", VERCEL_ENV: "preview" }), false);
  assert.equal(isProductionDeployment({ NETLIFY: "true", CONTEXT: "production" }), true);
  assert.equal(isProductionDeployment({ NETLIFY: "true", CONTEXT: "deploy-preview" }), false);
  assert.equal(isProductionDeployment({}), false);
});

test("requires the direct migration URL and never falls back to pooled DATABASE_URL", () => {
  assert.equal(
    getDirectMigrationUrl({ DATABASE_URL: "postgres://pooled.example/db" }),
    undefined,
  );
  assert.equal(
    getDirectMigrationUrl({ DIRECT_URL: " postgres://direct.example/db " }),
    "postgres://direct.example/db",
  );
  assert.equal(getDirectMigrationUrl({ DIRECT_URL: "   " }), undefined);
});
