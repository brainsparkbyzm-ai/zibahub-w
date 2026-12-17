-- Employer opt-in for approved partner syndication. Existing jobs default to not shareable.
ALTER TABLE "public"."Job"
ADD COLUMN "redistributionAllowed" BOOLEAN NOT NULL DEFAULT false;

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
