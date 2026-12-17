import { db } from "@/lib/db";
import { JobFeedApiClients } from "@/components/admin/JobFeedApiClients";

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

  return (
    <div>
      <h1 className="page-title">Job feeds & partner API</h1>
      <p>Control which employer-owned vacancies can be shared with approved job-board partners.</p>
      <JobFeedApiClients initialClients={initialClients} />
    </div>
  );
}
