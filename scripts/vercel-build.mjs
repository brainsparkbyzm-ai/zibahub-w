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
  // Prefer the unpooled owner URL for schema changes. Existing isolated
  // projects that already use an owner DATABASE_URL can safely fall back.
  const migrationDatabaseUrl =
    process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim();
  if (!migrationDatabaseUrl) {
    throw new Error("DATABASE_URL or DIRECT_URL is required to apply production database migrations.");
  }
  console.log(
    process.env.DIRECT_URL?.trim()
      ? "Applying pending Prisma migrations through DIRECT_URL..."
      : "Applying pending Prisma migrations through DATABASE_URL...",
  );
  run("npx", ["prisma", "migrate", "deploy"], {
    ...process.env,
    DATABASE_URL: migrationDatabaseUrl,
  });
} else {
  console.log("Skipping automatic database migrations outside Vercel production.");
}

run("npx", ["next", "build"]);
