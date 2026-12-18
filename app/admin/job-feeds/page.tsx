import { db } from "@/lib/db";
import { JobFeedApiClients } from "@/components/admin/JobFeedApiClients";
import { JobFeedSyndication } from "@/components/admin/JobFeedSyndication";

export default async function AdminJobFeedsPage() {
  const rows = await db.jobFeedApiClient.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      keyPrefix: true,
      countryAllowlist: true,
      scopes: true,
      status: true,
      expiresAt: true,
      lastUsedAt: true,
      termsAcceptedAt: true,
      rightsReference: true,
      createdAt: true,
    },
  });

  const initialClients = rows.map((row) => ({
    ...row,
    status: row.status as "ACTIVE" | "REVOKED",
    expiresAt: row.expiresAt.toISOString(),
    lastUsedAt: row.lastUsedAt?.toISOString() || null,
    termsAcceptedAt: row.termsAcceptedAt?.toISOString() || null,
    rightsReference: row.rightsReference,
    createdAt: row.createdAt.toISOString(),
  }));
  const externalRows = await db.job.findMany({
    where: { companyId: null, source: { in: ["JOOBLE", "YUBHUB", "USAJOBS", "PARTNER"] }, isSeed: false },
    orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
    take: 50,
    select: {
      id: true, title: true, source: true, externalCompanyName: true, country: true,
      city: true, region: true, status: true, expiresAt: true,
      syndicationConsent: { select: { approvedBy: true, rightsReference: true, createdAt: true } },
    },
  });
  const externalJobs = externalRows.map((job) => ({
    ...job,
    source: job.source || "PARTNER",
    expiresAt: job.expiresAt?.toISOString() || null,
    syndicationConsent: job.syndicationConsent ? {
      ...job.syndicationConsent,
      createdAt: job.syndicationConsent.createdAt.toISOString(),
    } : null,
  }));

  return (
    <div>
      <h1 className="page-title">Job feeds & partner API</h1>
      <p>Manage partner credentials, employer consent and evidence-based approvals for external job redistribution.</p>
      <JobFeedApiClients initialClients={initialClients} />
      <JobFeedSyndication initialJobs={externalJobs} />
    </div>
  );
}
