import { spawnSync } from "node:child_process";

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env: process.env,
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
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required to apply production database migrations.");
  }
  console.log("Applying pending Prisma migrations to the production database...");
  run("npx", ["prisma", "migrate", "deploy"]);
} else {
  console.log("Skipping automatic database migrations outside Vercel production.");
}

run("npx", ["next", "build"]);
