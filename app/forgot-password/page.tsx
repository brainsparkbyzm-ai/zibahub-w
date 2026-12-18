import Link from "next/link";
import { ApiForm } from "@/components/forms/ApiForm";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta({
    title: "Reset password",
    description: "Request a ZibaHub password reset link for your candidate or employer account.",
    path: "/forgot-password",
  }),
  robots: { index: false, follow: true },
};

export default function ForgotPage() {
  return (
    <div className="shell page" style={{ maxWidth: 640 }}>
      <p className="kicker">Account recovery</p>
      <h1 className="page-title">Reset password</h1>
      <div className="card">
        <p className="muted">If email is not configured, the response will say so instead of pretending a message was sent. An admin can also verify and assist from the admin panel.</p>
        <ApiForm action="/api/auth/forgot" submitLabel="Request reset">
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        </ApiForm>
        <p className="muted" style={{ marginTop: 14 }}>
          Remembered your password? <Link href="/sign-in">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
