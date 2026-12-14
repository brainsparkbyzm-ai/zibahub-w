import { ApiForm } from "@/components/forms/ApiForm";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
export const metadata = { ...pageMeta({ title: "Sign in", description: "Sign in to ZibaHub and continue your skilled-trade career journey.", path: "/sign-in" }), robots: { index: false, follow: true } };
export default function SignInPage() {
  return (
    <div className="zh-auth-shell">
      <section className="zh-auth-card">
        <div className="zh-auth-form">
          <nav className="zh-auth-tabs" aria-label="Account access"><span className="active">Sign In</span><Link href="/sign-up">Sign Up</Link></nav>
          <h1>Welcome back</h1>
          <p>Sign in to access saved jobs, applications and your ZibaHub account.</p>
          <ApiForm action="/api/auth/login" submitLabel="Sign in to ZibaHub">
            <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
            <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
          </ApiForm>
          <div className="zh-auth-help"><Link href="/forgot-password">Forgot password?</Link><span>New to ZibaHub? <Link href="/sign-up">Create an account</Link></span></div>
        </div>
        <aside className="zh-auth-art">
          <div><h2>Welcome Back</h2><p>Build your trade career with ZibaHub.</p></div>
        </aside>
      </section>
    </div>
  );
}
