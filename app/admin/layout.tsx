import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { WorkspaceNav } from "@/components/workspaces/WorkspaceNav";

const groups = [
  {
    label: "Platform",
    links: [
      { href: "/admin", label: "Dashboard", exact: true },
      { href: "/admin/users", label: "Users" },
      { href: "/admin/employers", label: "Employers" },
      { href: "/admin/employer-leads", label: "Employer leads" },
      { href: "/admin/jobs", label: "Jobs" },
      { href: "/admin/applications", label: "Applications" },
      { href: "/admin/moderation", label: "Moderation" },
      { href: "/admin/reports", label: "Reports" },
    ],
  },
  {
    label: "Content",
    links: [
      { href: "/admin/trades", label: "Trades" },
      { href: "/admin/categories", label: "Categories" },
      { href: "/admin/apprenticeships", label: "Apprenticeships" },
      { href: "/admin/training", label: "Training" },
      { href: "/admin/courses", label: "Courses" },
      { href: "/admin/guides", label: "Guides" },
      { href: "/admin/articles", label: "Articles" },
      { href: "/admin/guest-posts", label: "Guest posts" },
    ],
  },
  {
    label: "Commerce",
    links: [
      { href: "/admin/products", label: "Products" },
      { href: "/admin/clicks", label: "Affiliate clicks" },
      { href: "/admin/ads", label: "Ads" },
      { href: "/admin/payments", label: "Payments" },
      { href: "/admin/subscriptions", label: "Subscriptions" },
    ],
  },
  {
    label: "System",
    links: [
      { href: "/admin/notifications", label: "Notifications" },
      { href: "/admin/seo", label: "SEO" },
      { href: "/admin/settings", label: "Settings" },
      { href: "/admin/audit", label: "Audit log" },
      { href: "/admin/system-check", label: "System checks" },
      { href: "/admin/job-feeds", label: "Job feeds & partner API" },
    ],
  },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/admin");
  if (user.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="zh-workspace-layout zh-workspace-admin">
      <WorkspaceNav
        eyebrow="PLATFORM CONTROL"
        title="Admin console"
        description="Manage users, content, commerce and system health."
        groups={groups}
      />
      <section className="zh-workspace-content" aria-label="Admin console content">
        {children}
      </section>
    </div>
  );
}
