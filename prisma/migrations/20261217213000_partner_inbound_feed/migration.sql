-- Store the admin confirmation and reference for an inbound partner content licence.
ALTER TABLE "public"."JobFeedApiClient"
ADD COLUMN "termsAcceptedAt" TIMESTAMP(3),
ADD COLUMN "rightsReference" TEXT;
