import { fail } from "@/lib/http";
import { importYubHubJobs } from "@/services/yubhub";

export async function runYubHubCron(
  request: Request,
  defaultDryRun: boolean,
  fixedPageOffset?: number,
) {
  try {
    const url = new URL(request.url);
    const dryRunParam = url.searchParams.get("dryRun");
    const dryRun = dryRunParam === null ? defaultDryRun : dryRunParam === "true";
    const requestedOffset = fixedPageOffset ?? Number(url.searchParams.get("pageOffset") ?? "0");
    const pageOffset = Number.isSafeInteger(requestedOffset)
      ? Math.min(500, Math.max(0, requestedOffset))
      : 0;
    const result = await importYubHubJobs({ dryRun, pageOffset });

    console.info("yubhub_import_complete", {
      dryRun,
      pageOffset: result.pageOffset,
      fetched: result.fetched,
      matched: result.matched,
      imported: result.imported,
      updated: result.updated,
      skipped: result.skipped,
      searches: result.searches,
      detailFetches: result.detailFetches,
      detailFailures: result.detailFailures,
      listDetailHits: result.listDetailHits,
      publicFeedMarket: result.publicFeedMarket,
      publicFeedRequests: result.publicFeedRequests,
      publicFeedFetched: result.publicFeedFetched,
      publicFeedMatched: result.publicFeedMatched,
      publicFeedRejected: result.publicFeedRejected,
      countryStats: result.countryStats,
    });

    return Response.json({ ok: true, ...result });
  } catch (error) {
    return fail(error);
  }
}
