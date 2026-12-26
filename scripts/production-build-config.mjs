export type BuildEnvironment = Record<string, string | undefined>;

/** Only production deploys should run schema migrations automatically. */
export function isProductionDeployment(env: BuildEnvironment): boolean {
  const isVercelProduction = env.VERCEL === "1" && env.VERCEL_ENV === "production";
  const isNetlifyProduction = env.NETLIFY === "true" && env.CONTEXT === "production";
  return isVercelProduction || isNetlifyProduction;
}

/** Never run production migrations through a pooled application connection. */
export function getDirectMigrationUrl(env: BuildEnvironment): string | undefined {
  const value = env.DIRECT_URL?.trim();
  return value || undefined;
}
