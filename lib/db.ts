import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function boundedPositiveInteger(value: string | null | undefined, fallback: number, maximum: number) {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= maximum ? parsed : fallback;
}

export function getRuntimeDatabaseUrl(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) return undefined;

  try {
    const url = new URL(connectionString);

    // Serverless workers should stay conservative by default. Operators can
    // raise the per-worker cap only after checking the database/pooler budget.
    const connectionLimit = boundedPositiveInteger(
      process.env.DATABASE_POOL_CONNECTION_LIMIT ?? url.searchParams.get("connection_limit"),
      1,
      5,
    );
    const poolTimeout = boundedPositiveInteger(
      process.env.DATABASE_POOL_TIMEOUT_SECONDS ?? url.searchParams.get("pool_timeout"),
      20,
      60,
    );

    url.searchParams.set("connection_limit", String(connectionLimit));
    url.searchParams.set("pool_timeout", String(poolTimeout));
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
