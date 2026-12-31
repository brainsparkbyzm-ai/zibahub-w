import assert from "node:assert/strict";
import test from "node:test";
import { databaseUrlWithPoolSettings } from "../lib/db";

test("prefers Prisma Postgres pooled URL for runtime over the direct DATABASE_URL", () => {
  const previousDatabaseUrl = process.env.DATABASE_URL;
  const previousPooledUrl = process.env.DATABASE_URL_POOLED;
  try {
    process.env.DATABASE_URL = "postgresql://user:pass@db.prisma.io:5432/postgres?sslmode=require";
    process.env.DATABASE_URL_POOLED = "postgresql://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require";
    const result = new URL(databaseUrlWithPoolSettings()!);
    assert.equal(result.hostname, "pooled.db.prisma.io");
    assert.equal(result.searchParams.get("connection_limit"), "1");
    assert.equal(result.searchParams.get("pool_timeout"), "20");
  } finally {
    if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousDatabaseUrl;
    if (previousPooledUrl === undefined) delete process.env.DATABASE_URL_POOLED;
    else process.env.DATABASE_URL_POOLED = previousPooledUrl;
  }
});

test("serverless Prisma URL applies conservative defaults and preserves existing URL options", () => {
  const keys = ["DATABASE_POOL_CONNECTION_LIMIT", "DATABASE_POOL_TIMEOUT_SECONDS"] as const;
  const previous = new Map(keys.map((key) => [key, process.env[key]]));
  try {
    for (const key of keys) delete process.env[key];
    const result = new URL(databaseUrlWithPoolSettings("postgresql://user:pass@host/db?sslmode=require")!);
    assert.equal(result.searchParams.get("connection_limit"), "1");
    assert.equal(result.searchParams.get("pool_timeout"), "20");
    assert.equal(result.searchParams.get("sslmode"), "require");
  } finally {
    for (const key of keys) {
      const value = previous.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("serverless Prisma URL respects valid explicit pool settings", () => {
  const previousLimit = process.env.DATABASE_POOL_CONNECTION_LIMIT;
  const previousTimeout = process.env.DATABASE_POOL_TIMEOUT_SECONDS;
  try {
    process.env.DATABASE_POOL_CONNECTION_LIMIT = "3";
    process.env.DATABASE_POOL_TIMEOUT_SECONDS = "45";
    const result = new URL(databaseUrlWithPoolSettings("postgresql://user:pass@host/db?connection_limit=8&pool_timeout=5")!);
    assert.equal(result.searchParams.get("connection_limit"), "3");
    assert.equal(result.searchParams.get("pool_timeout"), "45");
  } finally {
    if (previousLimit === undefined) delete process.env.DATABASE_POOL_CONNECTION_LIMIT;
    else process.env.DATABASE_POOL_CONNECTION_LIMIT = previousLimit;
    if (previousTimeout === undefined) delete process.env.DATABASE_POOL_TIMEOUT_SECONDS;
    else process.env.DATABASE_POOL_TIMEOUT_SECONDS = previousTimeout;
  }
});

test("invalid pool settings fall back to safe bounds and missing URLs remain unset", () => {
  const previousLimit = process.env.DATABASE_POOL_CONNECTION_LIMIT;
  const previousTimeout = process.env.DATABASE_POOL_TIMEOUT_SECONDS;
  try {
    process.env.DATABASE_POOL_CONNECTION_LIMIT = "999";
    process.env.DATABASE_POOL_TIMEOUT_SECONDS = "0";
    const result = new URL(databaseUrlWithPoolSettings("postgresql://user:pass@host/db")!);
    assert.equal(result.searchParams.get("connection_limit"), "1");
    assert.equal(result.searchParams.get("pool_timeout"), "20");
    assert.equal(databaseUrlWithPoolSettings(""), undefined);
  } finally {
    if (previousLimit === undefined) delete process.env.DATABASE_POOL_CONNECTION_LIMIT;
    else process.env.DATABASE_POOL_CONNECTION_LIMIT = previousLimit;
    if (previousTimeout === undefined) delete process.env.DATABASE_POOL_TIMEOUT_SECONDS;
    else process.env.DATABASE_POOL_TIMEOUT_SECONDS = previousTimeout;
  }
});
