import { z } from "zod";
import { jobPostingCountries } from "@/config/geo";
import { employerMarketCountries } from "@/lib/employer-pricing";

function isSafeWebUrl(value: string, allowHttp = true) {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || (allowHttp && url.protocol === "http:"))
      && Boolean(url.hostname)
      && !url.username
      && !url.password;
  } catch {
    return false;
  }
}

const optionalAmount = z.preprocess(
  (value) => value === "" || value === null ? undefined : value,
  z.coerce.number().finite().nonnegative().max(21_474_836.47).optional(),
);

export const jobSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(40).max(12000),
  tradeId: z.string().optional(),
  country: z.enum(jobPostingCountries),
  region: z.string().max(80).optional(),
  city: z.string().max(80).optional(),
  salaryMin: optionalAmount,
  salaryMax: optionalAmount,
  salaryCurrency: z.string().length(3).default("USD"),
  salaryType: z.enum(["HOURLY", "ANNUAL", "DAILY", "UNSPECIFIED"]).default("ANNUAL"),
  employmentType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "APPRENTICESHIP", "TEMPORARY", "SEASONAL"]),
  experience: z.string().max(40).optional(),
  skills: z.string().max(400).optional(),
  requirements: z.string().max(4000).optional(),
  benefits: z.string().max(4000).optional(),
  locationType: z.enum(["ON_SITE", "REMOTE", "HYBRID"]),
  applicationMethod: z.enum(["ONSITE", "URL", "EMAIL"]),
  applicationTarget: z.string().trim().max(240).optional(),
  expiresAt: z.string().max(40).optional().refine((value) => !value || Number.isFinite(Date.parse(value)), "Enter a valid expiry date."),
  isApprenticeship: z.coerce.boolean().optional(),
  // Employer-owned listings are not syndicated unless the employer explicitly opts in.
  redistributionAllowed: z.coerce.boolean().default(false),
}).superRefine((job, context) => {
  if (job.salaryMin != null && job.salaryMax != null && job.salaryMax < job.salaryMin) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["salaryMax"],
      message: "Maximum pay must be greater than or equal to minimum pay.",
    });
  }

  const target = job.applicationTarget?.trim() || "";
  if (job.applicationMethod === "URL") {
    if (!target) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["applicationTarget"], message: "Add the external application URL." });
    } else {
      try {
        const url = new URL(target);
        if (url.protocol !== "https:" || !url.hostname || url.username || url.password) throw new Error("https_required");
      } catch {
        context.addIssue({ code: z.ZodIssueCode.custom, path: ["applicationTarget"], message: "Use a valid HTTPS application URL." });
      }
    }
  }

  if (job.applicationMethod === "EMAIL" && !z.string().email().safeParse(target).success) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["applicationTarget"], message: "Add a valid application email address." });
  }
});

export const alertSchema = z.object({
  name: z.string().trim().min(2).max(80),
  keywords: z.string().max(80).optional(),
  country: z.string().max(40).optional(),
  tradeId: z.string().optional(),
  salaryMin: z.coerce.number().int().optional(),
  frequency: z.enum(["INSTANT", "DAILY", "WEEKLY"]).default("DAILY"),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().max(40).optional(),
  headline: z.string().max(140).optional(),
  bio: z.string().max(2000).optional(),
  country: z.string().max(40).optional(),
  region: z.string().max(80).optional(),
  city: z.string().max(80).optional(),
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  skills: z.string().max(400).optional(),
  tradeId: z.string().optional(),
  resumeUrl: z.string().url().optional().or(z.literal("")).refine((value) => !value || isSafeWebUrl(value, false), "Resume links must use HTTPS."),
});

export const companySchema = z.object({
  name: z.string().trim().min(2).max(120),
  website: z.string().url().optional().or(z.literal("")).refine((value) => !value || isSafeWebUrl(value), "Website links must use HTTP or HTTPS."),
  description: z.string().max(4000).optional(),
  country: z.enum(employerMarketCountries),
  region: z.string().max(80).optional(),
  city: z.string().max(80).optional(),
  size: z.string().max(40).optional(),
});

export const guestPostSchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  contactName: z.string().trim().min(2).max(80),
  contactEmail: z.string().trim().email(),
  title: z.string().trim().min(6).max(160),
  content: z.string().trim().min(80).max(20000),
  category: z.string().trim().min(2).max(80),
  website: z.string().url().optional().or(z.literal("")).refine((value) => !value || isSafeWebUrl(value), "Website links must use HTTP or HTTPS."),
  requestedDate: z.string().trim().max(40).optional().refine((value) => !value || Number.isFinite(Date.parse(value)), "Enter a valid requested publication date."),
  sponsored: z.coerce.boolean().optional(),
});

export const applicationSchema = z.object({
  coverLetter: z.string().trim().max(2000).optional(),
});

export const reportSchema = z.object({
  reason: z.string().trim().min(3).max(80),
  details: z.string().max(1000).optional(),
});


export const supportMessageSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  topic: z.enum(["jobs", "candidate-account", "employer-account", "billing", "safety-report", "other"]),
  message: z.string().trim().min(20).max(4000),
  website: z.string().max(300).optional(),
});
