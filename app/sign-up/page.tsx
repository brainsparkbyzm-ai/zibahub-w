import Link from "next/link";
import { ApiForm } from "@/components/forms/ApiForm";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta({ title: "Create account", description: "Create a ZibaHub candidate or employer account.", path: "/sign-up" }),
  robots: { index: false, follow: true },
};

export default function SignUpPage() {
  return (
    <div className="shell page" style={{ maxWidth: 680 }}>
      <p className="kicker">Create account</p>
      <h1 className="page-title">Create account</h1>
      <div className="card">
        <ApiForm action="/api/auth/register" submitLabel="Create account">
          <label>Name<input name="name" autoComplete="name" required minLength={2} /></label>
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label>Password<input name="password" type="password" autoComplete="new-password" required minLength={10} /></label>
          <label>Account<select name="role" defaultValue="USER"><option value="USER">Candidate</option><option value="EMPLOYER">Employer</option></select></label>
          <label>Company name, if hiring<input name="companyName" /></label>
        </ApiForm>
        <p className="muted" style={{ marginTop: 14 }}>
          Password needs 10 characters, a letter, and a number. Admin accounts are not created from this form. Already have an account? <Link href="/sign-in">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
