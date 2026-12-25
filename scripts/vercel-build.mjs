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
  // Prisma schema changes must use an unpooled owner connection.
  // DATABASE_URL remains the pooled runtime connection for the application.
  const migrationDatabaseUrl = process.env.DIRECT_URL?.trim();
  if (!migrationDatabaseUrl) {
    throw new Error(
      "DIRECT_URL is required for Vercel production migrations. Configure it as a sensitive, unpooled database-owner connection.",
    );
  }

  console.log("Applying pending Prisma migrations through DIRECT_URL...");
  run("npx", ["prisma", "migrate", "deploy"], {
    ...process.env,
    DATABASE_URL: migrationDatabaseUrl,
  });
} else {
  console.log("Skipping automatic database migrations outside Vercel production.");
}

run("npx", ["next", "build"]);
