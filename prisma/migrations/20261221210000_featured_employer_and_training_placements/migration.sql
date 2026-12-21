ALTER TABLE "Company" ADD COLUMN "featuredUntil" TIMESTAMP(3);
ALTER TABLE "Course" ADD COLUMN "featuredUntil" TIMESTAMP(3);
CREATE INDEX "Company_featuredUntil_idx" ON "Company"("featuredUntil");
CREATE INDEX "Course_featuredUntil_idx" ON "Course"("featuredUntil");
