ALTER TABLE "Subscription"
  ADD COLUMN "currentPeriodStart" TIMESTAMP(3),
  ADD COLUMN "stripeCustomerId" TEXT,
  ADD COLUMN "stripeSessionId" TEXT,
  ADD COLUMN "includedFeaturedPosts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "usedFeaturedPosts" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX "Subscription_stripeSubId_key" ON "Subscription"("stripeSubId");
CREATE UNIQUE INDEX "Subscription_stripeSessionId_key" ON "Subscription"("stripeSessionId");
CREATE INDEX "Subscription_userId_status_idx" ON "Subscription"("userId", "status");

CREATE TABLE "EmployerLead" (
  "id" TEXT NOT NULL,
  "companyName" TEXT NOT NULL,
  "country" TEXT NOT NULL,
  "website" TEXT NOT NULL,
  "tradeFocus" TEXT NOT NULL,
  "publicContact" TEXT,
  "sourceUrl" TEXT NOT NULL,
  "hiringEvidenceUrl" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'RESEARCHED',
  "notes" TEXT,
  "nextActionAt" TIMESTAMP(3),
  "lastContactedAt" TIMESTAMP(3),
  "optOut" BOOLEAN NOT NULL DEFAULT false,
  "suppressedAt" TIMESTAMP(3),
  "sourceCheckedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EmployerLead_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EmployerLead_country_status_idx" ON "EmployerLead"("country", "status");
CREATE INDEX "EmployerLead_optOut_status_idx" ON "EmployerLead"("optOut", "status");
CREATE INDEX "EmployerLead_nextActionAt_idx" ON "EmployerLead"("nextActionAt");
