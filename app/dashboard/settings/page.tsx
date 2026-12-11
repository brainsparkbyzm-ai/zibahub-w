import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { ApiForm } from "@/components/forms/ApiForm";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/dashboard/settings");
  return (
    <div className="shell page" style={{ maxWidth: 720 }}>
      <h1 className="page-title">Account settings</h1>
      <section className="card" aria-labelledby="account-status">
        <h2 id="account-status">Account</h2>
        <dl>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
          <div><dt>Account type</dt><dd>{user.role === "USER" ? "Candidate" : user.role}</dd></div>
          <div><dt>Email verification</dt><dd>{user.emailVerifiedAt ? "Verified" : "Not verified"}</dd></div>
        </dl>
        {!user.emailVerifiedAt ? <p className="notice"><Link href="/verify-email">Verify your email</Link> before applying for roles on ZibaHub.</p> : null}
      </section>
      <section className="card" aria-labelledby="account-shortcuts">
        <h2 id="account-shortcuts">Manage your ZibaHub activity</h2>
        <ul>
          <li><Link href="/dashboard/profile">Update your career profile and resume link</Link></li>
          <li><Link href="/jobs/saved">View saved jobs</Link></li>
          <li><Link href="/dashboard/applications">Track your applications</Link></li>
          <li><Link href="/jobs/alerts">Manage job alerts</Link></li>
          <li><Link href="/dashboard/notifications">Review notifications</Link></li>
        </ul>
      </section>
      <section className="card" aria-labelledby="account-security">
        <h2 id="account-security">Password and security</h2>
        <p>Request a password-reset link sent to your account email. A reset only completes after the secure, single-use link is used.</p>
        <Link className="btn btn-ghost" href="/forgot-password">Request password reset</Link>
      </section>
      <section className="card" aria-labelledby="sign-out">
        <h2 id="sign-out">Sign out</h2>
        <ApiForm action="/api/auth/logout" submitLabel="Sign out"><input type="hidden" name="confirm" value="1" /></ApiForm>
      </section>
    </div>
  );
}
