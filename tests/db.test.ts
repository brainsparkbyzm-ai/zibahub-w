import assert from "node:assert/strict";
import test from "node:test";
import { getRuntimeDatabaseUrl } from "../lib/db";

const envKeys = ["DATABASE_POOL_CONNECTION_LIMIT", "DATABASE_POOL_TIMEOUT_SECONDS"] as const;

function withEnv(values: Partial<Record<(typeof envKeys)[number], string | undefined>>, run: () => void) {
  const original = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  for (const key of envKeys) {
    const value = values[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    run();
  } finally {
    for (const key of envKeys) {
      const value = original[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("database runtime defaults to one connection and a 20-second pool timeout", () => {
  withEnv({ DATABASE_POOL_CONNECTION_LIMIT: undefined, DATABASE_POOL_TIMEOUT_SECONDS: undefined }, () => {
    const result = getRuntimeDatabaseUrl("postgresql://user:pass@localhost:5432/zibahub");
    assert.ok(result);
    const url = new URL(result);
    assert.equal(url.searchParams.get("connection_limit"), "1");
    assert.equal(url.searchParams.get("pool_timeout"), "20");
  });
});

test("database runtime accepts bounded pool tuning from environment", () => {
  withEnv({ DATABASE_POOL_CONNECTION_LIMIT: "3", DATABASE_POOL_TIMEOUT_SECONDS: "30" }, () => {
    const result = getRuntimeDatabaseUrl("postgresql://user:pass@localhost:5432/zibahub");
    assert.ok(result);
    const url = new URL(result);
    assert.equal(url.searchParams.get("connection_limit"), "3");
    assert.equal(url.searchParams.get("pool_timeout"), "30");
  });
});

test("database runtime rejects out-of-range pool settings and falls back safely", () => {
  withEnv({ DATABASE_POOL_CONNECTION_LIMIT: "99", DATABASE_POOL_TIMEOUT_SECONDS: "0" }, () => {
    const result = getRuntimeDatabaseUrl("postgresql://user:pass@localhost:5432/zibahub");
    assert.ok(result);
    const url = new URL(result);
    assert.equal(url.searchParams.get("connection_limit"), "1");
    assert.equal(url.searchParams.get("pool_timeout"), "20");
  });
});

test("database runtime respects valid explicit URL pool values when no override is set", () => {
  withEnv({ DATABASE_POOL_CONNECTION_LIMIT: undefined, DATABASE_POOL_TIMEOUT_SECONDS: undefined }, () => {
    const result = getRuntimeDatabaseUrl("postgresql://user:pass@localhost:5432/zibahub?connection_limit=4&pool_timeout=45");
    assert.ok(result);
    const url = new URL(result);
    assert.equal(url.searchParams.get("connection_limit"), "4");
    assert.equal(url.searchParams.get("pool_timeout"), "45");
  });
});

test("database runtime preserves non-standard connection strings rather than corrupting them", () => {
  const raw = "postgresql+custom://user:pass@db.example/zibahub";
  assert.equal(getRuntimeDatabaseUrl(raw), raw);
});
