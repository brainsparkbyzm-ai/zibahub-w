import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { WorkspaceNav } from "@/components/workspaces/WorkspaceNav";

const groups = [
  {
    label: "Hiring",
    links: [
      { href: "/employer", label: "Overview", exact: true },
      { href: "/employer/jobs", label: "My jobs" },
      { href: "/employer/jobs/new", label: "Post a job" },
      { href: "/employer/training", label: "Training courses" },
      { href: "/employer/applications", label: "Applications" },
      { href: "/employer/candidates", label: "Candidates" },
    ],
  },
  {
    label: "Company",
    links: [
      { href: "/employer/profile", label: "Company profile" },
      { href: "/employer/analytics", label: "Analytics" },
      { href: "/employer/billing", label: "Billing" },
      { href: "/employer/settings", label: "Settings" },
    ],
  },
];

export default async function EmployerLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/employer");
  if (user.role !== "EMPLOYER" && user.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="zh-workspace-layout zh-workspace-employer">
      <WorkspaceNav
        eyebrow="EMPLOYER WORKSPACE"
        title="Hiring desk"
        description="Manage your company, job posts and candidate pipeline."
        groups={groups}
      />
      <section className="zh-workspace-content" aria-label="Employer workspace content">
        {children}
      </section>
    </div>
  );
}
