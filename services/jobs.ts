import type { Application, Prisma } from "@prisma/client";
import { cache } from "react";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notifications";
import { uniqueSlug } from "@/lib/format";
import { pageNumber } from "@/lib/query";
import { defaultTradeListingScope, jobOriginScope } from "@/lib/job-scope";
import { dispatchInstantAlerts } from "@/services/alerts";
import type { z } from "zod";
import { jobSchema } from "@/validation/content";

const jobInclude = { company: true, trade: true, _count: { select: { applications: true } } } satisfies Prisma.JobInclude;

function activeWhere(): Prisma.JobWhereInput {
  return {
    status: "ACTIVE",
    isSeed: false,
    OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    AND: [{ OR: [{ companyId: null }, { company: { status: "PUBLISHED" } }] }],
  };
}

export async function listJobs(query: Record<string, string | undefined>) {
  const page = pageNumber(query.page);
  const take = 12;
  const filters: Prisma.JobWhereInput[] = [activeWhere()];
  const defaultScope = defaultTradeListingScope(query);
  if (defaultScope) filters.push(defaultScope);
  const originScope = jobOriginScope(query.origin);
  if (originScope) filters.push(originScope);
  if (query.source && ["JOOBLE", "YUBHUB", "USAJOBS", "JOBIBA", "PARTNER"].includes(query.source)) {
    filters.push({ source: query.source });
  }
  if (query.country) filters.push({ country: query.country });
  if (query.region) filters.push({ region: query.region });
  if (query.city) filters.push({ city: { contains: query.city, mode: "insensitive" } });
  if (query.trade) filters.push({ trade: { slug: query.trade } });
  if (query.sector) {
    // Sector landing pages must classify from the job title, never from a
    // description or employer name that may mention an unrelated service.
    const sectorTitleTerms: Record<string, string[]> = {
      hotels: ["hotel", "hospitality", "housekeeping", "housekeeper", "front desk", "concierge", "guest services", "room attendant", "hotel manager", "hotel receptionist", "hotel porter", "resort", "chef", "cook", "waiter", "waitress", "barista"],
      grocery: ["grocery clerk", "grocery associate", "grocery manager", "supermarket", "cashier", "stocker", "stock clerk", "produce clerk", "deli clerk", "deli associate", "butcher", "meat cutter", "grocery department", "retail grocery", "retail assistant", "store associate"],
      trainers: ["personal trainer", "fitness trainer", "gym instructor", "fitness coach", "strength coach", "sports coach", "training instructor", "vocational trainer"],
      warehousing: ["warehouse", "forklift", "material handler", "order picker", "picker packer", "shipping and receiving", "shipping clerk", "receiving clerk", "distribution", "delivery driver", "truck driver", "inventory clerk", "dispatch operative"],
      manufacturing: ["cnc", "machinist", "toolmaker", "fabricator", "machine operator", "machine setter", "production operator", "production technician", "production worker", "production supervisor", "assembly technician", "assembly operator", "quality inspector", "plant operator", "line operator", "factory operative", "manufacturing technician"],
      engineering: ["mechanical engineer", "electrical engineer", "civil engineer", "structural engineer", "industrial engineer", "manufacturing engineer", "process engineer", "automation engineer", "controls engineer", "instrumentation engineer", "mechatronics engineer", "facilities engineer", "maintenance engineer", "field service engineer", "construction engineer", "building services engineer", "reliability engineer", "quality engineer"],
      maintenance: ["maintenance technician", "maintenance mechanic", "maintenance engineer", "facilities technician", "facilities manager", "facilities operative", "building services technician", "property maintenance", "electrical maintenance", "mechanical maintenance", "refrigeration technician", "boiler technician", "lift engineer", "elevator technician", "hvac technician", "building maintenance"],
      operations: ["plant operator", "process operator", "utilities operator", "water treatment operator", "wastewater operator", "operations technician", "shift operator", "site operative", "production operative", "industrial operative"],
    };
    const terms = sectorTitleTerms[query.sector];
    if (terms) {
      const sectorFilter: Prisma.JobWhereInput = {
        OR: terms.map((term) => ({ title: { contains: term, mode: "insensitive" as const } })),
      };
      if (query.sector === "grocery") {
        sectorFilter.NOT = { title: { contains: "shopping", mode: "insensitive" } };
      }
      filters.push(sectorFilter);
    }
  }
  if (query.company) filters.push({ company: { slug: query.company } });
  if (query.employment) filters.push({ employmentType: query.employment as Prisma.EnumEmploymentTypeFilter["equals"] });
  if (query.location) filters.push({ locationType: query.location as Prisma.EnumLocationTypeFilter["equals"] });
  if (query.experience) filters.push({ experience: query.experience });
  if (query.apprenticeship === "1") filters.push({ isApprenticeship: true });
  if (query.featured === "1") filters.push({ tier: { in: ["FEATURED", "PREMIUM"] } });
  if (query.salary) filters.push({ salaryMin: { gte: Number(query.salary) * 100 } });
  if (query.posted) {
    const days = Number(query.posted);
    if (Number.isFinite(days)) filters.push({ postedAt: { gte: new Date(Date.now() - days * 86400000) } });
  }
  if (query.q) {
    filters.push({
      OR: [
        { title: { contains: query.q, mode: "insensitive" } },
        { description: { contains: query.q, mode: "insensitive" } },
        { city: { contains: query.q, mode: "insensitive" } },
        { trade: { name: { contains: query.q, mode: "insensitive" } } },
        { externalCompanyName: { contains: query.q, mode: "insensitive" } },
        { company: { name: { contains: query.q, mode: "insensitive" } } },
      ],
    });
  }
  const where = { AND: filters };
  const [total, jobs] = await Promise.all([
    db.job.count({ where }),
    db.job.findMany({
      where,
      include: jobInclude,
      orderBy: [{ tier: "desc" }, { postedAt: "desc" }],
      skip: (page - 1) * take,
      take,
    }),
  ]);
  return { jobs, total, page, pages: Math.max(1, Math.ceil(total / take)) };
}

export const getPublicJob = cache((slug: string) =>
  db.job.findFirst({ where: { slug, ...activeWhere() }, include: jobInclude })
);

export async function listRelatedJobs(tradeSlug: string, excludedSlug: string) {
  return db.job.findMany({
    where: {
      ...activeWhere(),
      trade: { slug: tradeSlug },
      slug: { not: excludedSlug },
    },
    select: {
      slug: true,
      title: true,
      city: true,
      region: true,
      country: true,
      salaryMin: true,
      salaryMax: true,
      salaryCurrency: true,
      salaryType: true,
    },
    orderBy: [{ tier: "desc" }, { postedAt: "desc" }],
    take: 3,
  });
}

export async function recordJobView(id: string) {
  await db.job.update({ where: { id }, data: { viewCount: { increment: 1 } } });
}

export function dollarsToCents(value?: number) {
  if (value == null || Number.isNaN(value)) return undefined;
  return Math.round(value * 100);
}

export async function createEmployerJob(ownerId: string, input: z.infer<typeof jobSchema>) {
  const owner = await db.user.findUnique({ where: { id: ownerId }, select: { emailVerifiedAt: true } });
  if (!owner?.emailVerifiedAt) throw new AppError(403, "email_unverified", "Verify your email before posting jobs.");
  const company = await db.company.findUnique({ where: { ownerId } });
  if (!company) throw new AppError(400, "company_required", "Create a company profile before posting a job.");
  if (company.status === "REJECTED" || company.status === "ARCHIVED") {
    throw new AppError(403, "company_inactive", "This company profile cannot post jobs.");
  }
  const job = await db.$transaction(async (tx) => {
    const created = await tx.job.create({
      data: {
        slug: uniqueSlug(input.title),
        title: input.title,
        description: input.description,
        companyId: company.id,
        tradeId: input.tradeId || null,
        country: input.country,
        region: input.region || null,
        city: input.city || null,
        salaryMin: dollarsToCents(input.salaryMin),
        salaryMax: dollarsToCents(input.salaryMax),
        salaryCurrency: input.salaryCurrency,
        salaryType: input.salaryType,
        employmentType: input.employmentType,
        experience: input.experience || null,
        skills: (input.skills || "").split(",").map((item) => item.trim()).filter(Boolean),
        requirements: input.requirements || null,
        benefits: input.benefits || null,
        locationType: input.locationType,
        applicationMethod: input.applicationMethod,
        applicationTarget: input.applicationTarget || null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        tier: "FREE",
        isApprenticeship: Boolean(input.isApprenticeship) || input.employmentType === "APPRENTICESHIP",
        status: company.status === "PUBLISHED" ? "ACTIVE" : "PENDING",
      },
    });
    if (input.redistributionAllowed) {
      await tx.jobSyndicationConsent.create({ data: { jobId: created.id, approvedBy: ownerId, rightsReference: "Employer opted in via ZibaHub job form" } });
    }
    return created;
  });
  await audit(ownerId, "job.create", "Job", job.id, { tier: job.tier });
  return job;
}

export async function updateEmployerJob(ownerId: string, jobId: string, input: z.infer<typeof jobSchema>) {
  const job = await db.job.findFirst({ where: { id: jobId, company: { ownerId } }, include: { company: { select: { status: true } } } });
  if (!job) throw new AppError(404, "not_found", "Job not found.");
  if (job.status === "CLOSED") throw new AppError(400, "closed", "Closed jobs cannot be edited. Post a new listing.");
  return db.$transaction(async (tx) => {
    const updated = await tx.job.update({
      where: { id: job.id },
      data: {
        title: input.title,
        description: input.description,
        tradeId: input.tradeId || null,
        country: input.country,
        region: input.region || null,
        city: input.city || null,
        salaryMin: dollarsToCents(input.salaryMin),
        salaryMax: dollarsToCents(input.salaryMax),
        salaryCurrency: input.salaryCurrency,
        salaryType: input.salaryType,
        employmentType: input.employmentType,
        experience: input.experience || null,
        skills: (input.skills || "").split(",").map((item) => item.trim()).filter(Boolean),
        requirements: input.requirements || null,
        benefits: input.benefits || null,
        locationType: input.locationType,
        applicationMethod: input.applicationMethod,
        applicationTarget: input.applicationTarget || null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        isApprenticeship: Boolean(input.isApprenticeship) || input.employmentType === "APPRENTICESHIP",
        status: job.status === "REJECTED" ? "PENDING" : job.status,
      },
    });
    if (input.redistributionAllowed) {
      await tx.jobSyndicationConsent.upsert({
        where: { jobId: job.id },
        create: { jobId: job.id, approvedBy: ownerId, rightsReference: "Employer opted in via ZibaHub job form" },
        update: { approvedBy: ownerId, rightsReference: "Employer opted in via ZibaHub job form" },
      });
    } else {
      await tx.jobSyndicationConsent.deleteMany({ where: { jobId: job.id } });
    }
    return updated;
  });
}

export async function setEmployerJobStatus(ownerId: string, jobId: string, status: "PAUSED" | "CLOSED" | "PENDING" | "ACTIVE") {
  const job = await db.job.findFirst({ where: { id: jobId, company: { ownerId } }, include: { company: { select: { status: true } } } });
  if (!job) throw new AppError(404, "not_found", "Job not found.");
  if (status === "ACTIVE" && (job.status !== "PAUSED" || job.company?.status !== "PUBLISHED")) {
    throw new AppError(403, "job_not_resumable", "Only a paused job on an active company listing can be resumed by its employer.");
  }
  return db.job.update({ where: { id: job.id }, data: { status } });
}

export async function publishJob(actorId: string, jobId: string) {
  const job = await db.$transaction(async (tx) => {
    const updated = await tx.job.updateMany({
      where: {
        id: jobId,
        OR: [{ companyId: null }, { company: { status: "PUBLISHED" } }],
      },
      data: { status: "ACTIVE", postedAt: new Date() },
    });
    if (updated.count !== 1) {
      const exists = await tx.job.findUnique({ where: { id: jobId }, select: { id: true } });
      if (!exists) throw new AppError(404, "not_found", "Job not found.");
      throw new AppError(403, "company_not_approved", "The company must be approved before its job can be published.");
    }
    return tx.job.findUniqueOrThrow({ where: { id: jobId } });
  });
  await audit(actorId, "job.publish", "Job", job.id);
  await dispatchInstantAlerts(job.id);
  return job;
}

export async function toggleSave(userId: string, slug: string) {
  const job = await db.job.findFirst({ where: { slug, ...activeWhere() } });
  if (!job) throw new AppError(404, "not_found", "This job is not available to save.");
  const existing = await db.savedJob.findUnique({ where: { userId_jobId: { userId, jobId: job.id } } });
  if (existing) {
    await db.savedJob.delete({ where: { id: existing.id } });
    return { saved: false };
  }
  await db.savedJob.create({ data: { userId, jobId: job.id } });
  return { saved: true };
}

export async function applyToJob(userId: string, slug: string, coverLetter?: string) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(401, "unauthenticated", "Sign in to apply.");
  if (user.role !== "USER") throw new AppError(403, "candidate_only", "Only candidate accounts can apply for jobs.");
  if (!user.emailVerifiedAt) throw new AppError(403, "email_unverified", "Verify your email before applying.");
  const job = await db.job.findFirst({ where: { slug, ...activeWhere() }, include: { company: true } });
  if (!job) throw new AppError(404, "not_found", "This job is not open.");
  if (job.applicationMethod !== "ONSITE") throw new AppError(400, "external_apply", "This employer accepts applications outside ZibaHub.");
  if (!job.company) throw new AppError(400, "external_apply", "This job does not accept applications through ZibaHub.");
  if (job.company.ownerId === userId) throw new AppError(400, "own_job", "You cannot apply to your own listing.");
  const existing = await db.application.findUnique({
    where: { jobId_userId: { jobId: job.id, userId } },
  });
  let application: Application;
  if (existing) {
    const updated = await db.application.updateMany({
      where: { id: existing.id, status: "SUBMITTED" },
      data: { coverLetter: coverLetter || null },
    });
    if (updated.count !== 1) {
      throw new AppError(409, "application_processed", "This application has already been processed and cannot be resubmitted.");
    }
    application = await db.application.findUniqueOrThrow({ where: { id: existing.id } });
  } else {
    try {
      application = await db.application.create({
        data: { jobId: job.id, userId, coverLetter: coverLetter || null, resumeUrl: user.resumeUrl },
      });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
        throw new AppError(409, "application_exists", "An application for this job already exists. Refresh your applications.");
      }
      throw error;
    }
  }
  await notify({
    userId: job.company.ownerId,
    type: "APPLICATION",
    title: "New application",
    body: `${user.name} applied for ${job.title}.`,
    href: "/employer/applications",
  });
  await notify({
    userId,
    type: "APPLICATION",
    title: "Application submitted",
    body: `Your application for ${job.title} was sent to ${job.company.name}.`,
    href: "/dashboard/applications",
  });
  return application;
}

export async function reportJob(userId: string | null, slug: string, reason: string, details?: string) {
  const job = await db.job.findUnique({ where: { slug } });
  if (!job) throw new AppError(404, "not_found", "Job not found.");
  return db.report.create({
    data: { reporterId: userId, targetType: "job", targetId: job.id, jobId: job.id, reason, details: details || null },
  });
}

export { jobInclude };
