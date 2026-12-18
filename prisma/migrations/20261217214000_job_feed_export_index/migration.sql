-- Index employer opt-in records without altering the existing Job table.
CREATE INDEX "JobSyndicationConsent_createdAt_idx"
ON "public"."JobSyndicationConsent"("createdAt");
