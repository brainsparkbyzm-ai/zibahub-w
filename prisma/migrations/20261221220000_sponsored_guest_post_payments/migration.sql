ALTER TABLE "GuestPost" ADD COLUMN "sponsoredPaidAt" TIMESTAMP(3);
CREATE INDEX "GuestPost_sponsoredPaidAt_idx" ON "GuestPost"("sponsoredPaidAt");
