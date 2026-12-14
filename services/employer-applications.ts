import { db } from "@/lib/db";

export async function findEmployerApplication(ownerId: string, applicationId: string) {
  return db.application.findFirst({
    where: { id: applicationId, job: { company: { ownerId, status: "PUBLISHED" } } },
    include: { job: true },
  });
}
