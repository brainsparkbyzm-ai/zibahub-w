export type EmployerLeadDraftInput = {
  companyName: string;
  country: string;
  tradeFocus: string;
  website: string;
  sourceUrl: string;
  hiringEvidenceUrl: string;
  publicContact: string | null;
  optOut: boolean;
  suppressedAt: Date | null;
};

export function buildEmployerOutreachDraft(lead: EmployerLeadDraftInput) {
  if (lead.optOut || lead.suppressedAt || !lead.website || !lead.hiringEvidenceUrl) return null;

  const subject = `Skilled-trades recruitment support for ${lead.companyName}`;
  const body = [
    "Hello,",
    "",
    `I came across ${lead.companyName}'s public hiring information while researching skilled-trades employers in ${lead.country}.`,
    `The role area I noted was ${lead.tradeFocus}. I have included the public source below so you can check the context.`,
    "",
    `Hiring information: ${lead.hiringEvidenceUrl}`,
    `Company website: ${lead.website}`,
    "",
    "ZibaHub is building an international skilled-trades job marketplace. Employers can list a company profile, publish standard vacancies and optionally promote roles to candidates searching by trade and country.",
    "",
    "Would you be the right person to speak with about your skilled-trades recruitment needs, or could you point me to the appropriate contact?",
    "",
    "There is no obligation, and I will not send further messages if you prefer not to be contacted.",
    "",
    "Regards,",
    "ZibaHub Employer Partnerships",
  ].join("\n");

  return { subject, body, to: lead.publicContact };
}
