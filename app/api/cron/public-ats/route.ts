import { requireCronAuthorization } from "@/lib/cron-auth";
import { fail } from "@/lib/http";
import { importPublicAtsJobs } from "@/services/public-ats";

export const maxDuration = 300;

async function runImport(request: Request, defaultDryRun: boolean) {
  try {
    requireCronAuthorization(request);
    const value = new URL(request.url).searchParams.get("dryRun");
    const dryRun = value === null ? defaultDryRun : value === "true";
    const result = await importPublicAtsJobs({ dryRun });
    console.info("public_ats_import_complete", {
      dryRun,
      configuredBoards: result.configuredBoards,
      attemptedBoards: result.attemptedBoards,
      fetched: result.fetched,
      matched: result.matched,
      imported: result.imported,
      updated: result.updated,
      rejected: result.rejected,
      deduplicated: result.deduplicated,
      errorCount: result.errors.length,
    });
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return fail(error);
  }
}

export async function GET(request: Request) { return runImport(request, false); }
export async function POST(request: Request) { return runImport(request, true); }
