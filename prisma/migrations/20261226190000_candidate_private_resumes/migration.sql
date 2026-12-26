ALTER TABLE "User"
  ADD COLUMN "resumeFileName" TEXT,
  ADD COLUMN "resumeContentType" TEXT;

CREATE TABLE "CandidateResume" (
  "userId" TEXT NOT NULL,
  "contentBytes" BYTEA NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CandidateResume_pkey" PRIMARY KEY ("userId")
);

ALTER TABLE "CandidateResume"
  ADD CONSTRAINT "CandidateResume_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
