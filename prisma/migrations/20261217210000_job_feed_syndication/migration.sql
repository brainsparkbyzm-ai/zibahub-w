-- Employer opt-in records are separate from the restricted Job table.
CREATE TABLE "public"."JobSyndicationConsent" (
  "jobId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JobSyndicationConsent_pkey" PRIMARY KEY ("jobId"),
  CONSTRAINT "JobSyndicationConsent_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "public"."Job"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "JobSyndicationConsent_createdAt_idx" ON "public"."JobSyndicationConsent"("createdAt");

CREATE TYPE "JobFeedApiClientStatus" AS ENUM ('ACTIVE', 'REVOKED');

CREATE TABLE "public"."JobFeedApiClient" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "keyHash" TEXT NOT NULL,
  "keyPrefix" TEXT NOT NULL,
  "scopes" TEXT[] NOT NULL DEFAULT ARRAY['jobs:read']::TEXT[],
  "countryAllowlist" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "status" "JobFeedApiClientStatus" NOT NULL DEFAULT 'ACTIVE',
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "lastUsedAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JobFeedApiClient_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "JobFeedApiClient_keyHash_key" ON "public"."JobFeedApiClient"("keyHash");
CREATE INDEX "JobFeedApiClient_status_expiresAt_idx" ON "public"."JobFeedApiClient"("status", "expiresAt");
