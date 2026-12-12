import { ApiForm } from "@/components/forms/ApiForm";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
export const metadata = { ...pageMeta({ title: "Create account", description: "Create a ZibaHub candidate or employer account.", path: "/sign-up" }), robots: { index: false, follow: true } };
export default function SignUpPage() {
  return (
    <div className="zh-auth-shell">
      <section className="zh-auth-card">
        <div className="zh-auth-form">
          <nav className="zh-auth-tabs" aria-label="Account access"><Link href="/sign-in">Sign In</Link><span className="active">Sign Up</span></nav>
          <h1>Create your account</h1>
          <p>Join ZibaHub to explore skilled-trade jobs, training and career opportunities.</p>
          <ApiForm action="/api/auth/register" submitLabel="Create account">
            <label>Name<input name="name" autoComplete="name" required minLength={2} /></label>
            <label>Email<input name="email" type="email" autoComplete="email" required /></label>
            <label>Password<input name="password" type="password" autoComplete="new-password" required minLength={10} /></label>
            <label>Account type<select name="role" defaultValue="USER"><option value="USER">Candidate</option><option value="EMPLOYER">Employer</option></select></label>
            <label>Company name, if hiring<input name="companyName" autoComplete="organization" /></label>
          </ApiForm>
          <div className="zh-auth-help"><span>Password needs 10 characters, a letter and a number.</span><span>Already registered? <Link href="/sign-in">Sign in</Link></span></div>
        </div>
        <aside className="zh-auth-art">
          <div><h2>Start Your Next Chapter</h2><p>Find opportunities and build your future with ZibaHub.</p></div>
        </aside>
      </section>
    </div>
  );
}
