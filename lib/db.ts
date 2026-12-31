import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function positiveInteger(value: string | undefined, fallback: number, maximum: number) {
  if (!value || !/^\\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= maximum ? parsed : fallback;
}

/**
 * Apply the documented serverless pool limits to every Prisma instance.
 * Without this, DATABASE_POOL_* in Vercel/.env are silently ignored and
 * Prisma falls back to its CPU-derived connection limit per function instance.
 */
export function databaseUrlWithPoolSettings(
  databaseUrl = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL,
) {
  if (!databaseUrl) return undefined;

  const connectionLimit = positiveInteger(process.env.DATABASE_POOL_CONNECTION_LIMIT, 1, 20);
  const poolTimeout = positiveInteger(process.env.DATABASE_POOL_TIMEOUT_SECONDS, 20, 120);

  try {
    const url = new URL(databaseUrl);
    url.searchParams.set("connection_limit", String(connectionLimit));
    url.searchParams.set("pool_timeout", String(poolTimeout));
    return url.toString();
  } catch {
    // Let Prisma report malformed connection strings with its normal error.
    return databaseUrl;
  }
}

const datasourceUrl = databaseUrlWithPoolSettings();

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
