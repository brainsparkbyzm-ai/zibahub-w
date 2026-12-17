CREATE TABLE "EmployerDocument" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "jobId" TEXT,
  "title" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "originalName" TEXT NOT NULL,
  "pathname" TEXT NOT NULL,
  "contentType" TEXT NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EmployerDocument_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmployerDocument_pathname_key" ON "EmployerDocument"("pathname");
CREATE INDEX "EmployerDocument_companyId_createdAt_idx" ON "EmployerDocument"("companyId", "createdAt");
CREATE INDEX "EmployerDocument_jobId_createdAt_idx" ON "EmployerDocument"("jobId", "createdAt");

ALTER TABLE "EmployerDocument"
  ADD CONSTRAINT "EmployerDocument_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EmployerDocument"
  ADD CONSTRAINT "EmployerDocument_jobId_fkey"
  FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE CASCADE ON UPDATE CASCADE;
