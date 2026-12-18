import { ApiForm } from "@/components/forms/ApiForm";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta({ title: "Sign in", description: "Sign in to ZibaHub.", path: "/sign-in" }),
  robots: { index: false, follow: true },
};

export default function SignInPage() {
  return (
    <div className="shell page" style={{ maxWidth: 640 }}>
      <p className="kicker">Account access</p>
      <h1 className="page-title">Sign in</h1>
      <div className="card">
        <ApiForm action="/api/auth/login" submitLabel="Sign in">
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        </ApiForm>
        <p className="muted" style={{ marginTop: 14 }}>
          <Link href="/forgot-password">Forgot password</Link> · <Link href="/sign-up">Create account</Link>
        </p>
        <p className="muted" style={{ marginTop: 10 }}>
          Already registered but never received a verification email? Sign in with the same email and password; you can request a fresh six-digit code there.
        </p>
      </div>
    </div>
  );
}
