export type DeploymentEnvironment = {
  NETLIFY?: string;
  CONTEXT?: string;
  VERCEL?: string;
  VERCEL_ENV?: string;
  NODE_ENV?: string;
  SITE_NOINDEX?: string;
};

export function isProductionDeployment(env: DeploymentEnvironment = process.env): boolean {
  if (env.NETLIFY === "true") return env.CONTEXT === "production";
  if (env.VERCEL === "1" || env.VERCEL_ENV) return env.VERCEL_ENV === "production";
  return env.NODE_ENV === "production";
}

/**
 * Platform preview deployments must never be crawlable or load production ads.
 * A local production-mode server remains usable unless SITE_NOINDEX is set.
 */
export function isNoIndexDeployment(env: DeploymentEnvironment = process.env): boolean {
  if (env.SITE_NOINDEX === "true") return true;
  if (env.NETLIFY === "true") return env.CONTEXT !== "production";
  if (env.VERCEL === "1" || env.VERCEL_ENV) return env.VERCEL_ENV !== "production";
  return false;
}
