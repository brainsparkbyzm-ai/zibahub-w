ALTER TABLE "User"
  ADD COLUMN "resumeFileName" TEXT,
  ADD COLUMN "resumeContentType" TEXT,
  ADD COLUMN "resumeBytes" BYTEA;
