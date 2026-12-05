import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function getRuntimeDatabaseUrl() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return undefined;

  try {
    const url = new URL(connectionString);

    // Keep serverless function instances from opening Prisma's default
    // multi-connection pool each. A single connection per warm instance
    // reduces aggregate pressure on small hosted PostgreSQL plans.
    // Enforce the serverless-safe cap even when the supplied URL contains
    // an older explicit value such as connection_limit=5.
    url.searchParams.set("connection_limit", "1");
    if (!url.searchParams.has("pool_timeout")) {
      url.searchParams.set("pool_timeout", "20");
    }

    return url.toString();
  } catch {
    // Preserve non-standard connection strings unchanged.
    return connectionString;
  }
}

const runtimeDatabaseUrl = getRuntimeDatabaseUrl();

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(runtimeDatabaseUrl
      ? { datasources: { db: { url: runtimeDatabaseUrl } } }
      : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

// Reuse one client per warm runtime, including production serverless instances.
globalForPrisma.prisma = db;
