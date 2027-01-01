import { spawnSync } from "node:child_process";
import { getDirectMigrationUrl, isProductionDeployment } from "./production-build-config.mjs";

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

if (isProductionDeployment(process.env)) {
  // DATABASE_URL remains the pooled runtime connection. Prisma migrations
  // always run through DIRECT_URL so production migrations avoid a pooler.
  const migrationDatabaseUrl = getDirectMigrationUrl(process.env);
  if (!migrationDatabaseUrl) {
    throw new Error(
      "DIRECT_URL is required for production migrations. Set it to the direct, unpooled Neon connection; keep DATABASE_URL pooled for application traffic.",
    );
  }

  // One-time recovery for the two known failed Neon migrations.
  // The allowlist prevents arbitrary migration names from being resolved.
  const recoverableMigrations = new Set([
    "20261226180000_employer_document_bytes",
    "20261226190000_candidate_private_resumes",
  ]);
  const failedMigrationToRecover = process.env.PRISMA_RECOVER_FAILED_MIGRATION;
  if (recoverableMigrations.has(failedMigrationToRecover)) {
    console.log("Resolving the known failed Neon migration before retrying...");
    run("npx", ["prisma", "migrate", "resolve", "--rolled-back", failedMigrationToRecover], {
      ...process.env,
      DATABASE_URL: migrationDatabaseUrl,
    });
  }

  console.log("Applying pending Prisma migrations through DIRECT_URL...");
  run("npx", ["prisma", "migrate", "deploy"], {
    ...process.env,
    DATABASE_URL: migrationDatabaseUrl,
  });
} else {
  console.log("Skipping automatic database migrations outside production deployments.");
}

run("npx", ["next", "build"]);
