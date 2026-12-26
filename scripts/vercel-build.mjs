import { spawnSync } from "node:child_process";

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

const isVercelProduction =
  process.env.VERCEL === "1" && process.env.VERCEL_ENV === "production";

if (isVercelProduction) {
  // Prefer the unpooled Neon owner URL for schema changes. Keep DATABASE_URL
  // pooled for normal serverless application traffic. The pooled fallback lets
  // no-op migration checks pass after an already-recovered release; if new DDL
  // is pending, the restricted role will fail safely until DIRECT_URL is set.
  const migrationDatabaseUrl =
    process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim();
  if (!migrationDatabaseUrl) {
    throw new Error("DATABASE_URL or DIRECT_URL is required to check production Prisma migrations.");
  }
  console.log(
    process.env.DIRECT_URL?.trim()
      ? "Applying pending Prisma migrations through DIRECT_URL..."
      : "DIRECT_URL is not set; checking pending migrations through DATABASE_URL. Any schema-changing migration still requires the unpooled owner connection.",
  );
  run("npx", ["prisma", "migrate", "deploy"], {
    ...process.env,
    DATABASE_URL: migrationDatabaseUrl,
  });
} else {
  console.log("Skipping automatic database migrations outside Vercel production.");
}

run("npx", ["next", "build"]);
