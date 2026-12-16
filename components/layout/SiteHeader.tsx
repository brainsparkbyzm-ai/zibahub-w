import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { getCurrentUser } from "@/lib/session";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { MobileNav } from "@/components/layout/MobileNav";
import { PrimaryNav } from "@/components/layout/PrimaryNav";

export async function SiteHeader() {
  let user: Awaited<ReturnType<typeof getCurrentUser>> = null;
  try {
    user = await getCurrentUser();
  } catch {
    user = null;
  }

  const accountHref = user?.role === "ADMIN" ? "/admin" : user?.role === "EMPLOYER" ? "/employer" : "/dashboard";
  const accountLabel = user?.role === "ADMIN" ? "Admin" : user?.role === "EMPLOYER" ? "Employer" : user?.name?.split(" ")[0] || "Account";
  const postJobHref = user?.role === "EMPLOYER" || user?.role === "ADMIN" ? "/employer/jobs/new" : "/for-employers";

  return (
    <>
      <AnnouncementBar />
      <header className="zh-header">
        <div className="zh-nav">
          <Link href="/" className="zh-brand">
            <LogoMark />
            <Wordmark />
          </Link>
          <PrimaryNav />
          <div className="zh-nav-actions zh-header-actions">
            <Link className="zh-tool" href="/search" aria-label="Search jobs and resources">
              <SearchIcon />
              <span>Search</span>
            </Link>

