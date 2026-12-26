export type BuildEnvironment = Record<string, string | undefined>;

export function isProductionDeployment(env: BuildEnvironment): boolean;
export function getDirectMigrationUrl(env: BuildEnvironment): string | undefined;
