-- Speed up authorised partner export queries by sharing state and country.
CREATE INDEX "Job_redistributionAllowed_status_country_idx"
ON "public"."Job"("redistributionAllowed", "status", "country");
