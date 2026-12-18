import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { getCurrentUser } from "@/lib/session";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { MarketSwitcher } from "@/components/layout/MarketSwitcher";
import { MobileNav } from "@/components/layout/MobileNav";
import { PrimaryNav } from "@/components/layout/PrimaryNav";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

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
            <Link className="zh-tool" href="/search" aria-label="Search jobs and resources" title="Search jobs and resources">
              <SearchIcon />
              <span>Search</span>
            </Link>
            <Link className="zh-tool" href="/jobs/saved" prefetch={false} aria-label="Saved jobs" title="Saved jobs">
              <HeartIcon />
              <span>Saved</span>
            </Link>
            <MarketSwitcher compact />
            <ThemeToggle />
            {user ? <Link className="zh-account-link" href={accountHref} prefetch={false}>{accountLabel}</Link> : <Link className="zh-signin" href="/sign-in">Sign In</Link>}
            <Link className="zh-post" href={postJobHref} prefetch={postJobHref === "/employer/jobs/new" ? false : undefined}>Post a Job</Link>
            <MobileNav signedIn={Boolean(user)} accountHref={accountHref} accountLabel={accountLabel} postJobHref={postJobHref} />
          </div>
        </div>
      </header>
    </>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z" />
    </svg>
  );
}
