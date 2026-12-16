import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { WorkspaceNav } from "@/components/workspaces/WorkspaceNav";

const groups = [
  {
    label: "My career",
    links: [
      { href: "/dashboard", label: "Overview", exact: true },
      { href: "/dashboard/applications", label: "Applications" },
      { href: "/jobs/saved", label: "Saved jobs" },
      { href: "/jobs/alerts", label: "Job alerts" },
    ],
  },
  {
    label: "Account",
    links: [
      { href: "/dashboard/notifications", label: "Notifications" },
      { href: "/dashboard/profile", label: "Career profile" },
      { href: "/dashboard/settings", label: "Settings" },
    ],
  },
  {
    label: "Discover",
    links: [{ href: "/jobs", label: "Find jobs" }],
  },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/dashboard");

  return (
    <div className="zh-workspace-layout zh-workspace-candidate">
      <WorkspaceNav
        eyebrow="CANDIDATE WORKSPACE"
        title="My career"
        description="Keep track of applications, saved roles and career details."
        groups={groups}
      />
      <section className="zh-workspace-content" aria-label="Candidate workspace content">
        {children}
      </section>
    </div>
  );
}
