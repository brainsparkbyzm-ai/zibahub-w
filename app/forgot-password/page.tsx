import { ApiForm } from "@/components/forms/ApiForm";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta({
    title: "Reset Your ZibaHub Password",
    description: "Request a secure password reset for your ZibaHub account and get back to your skilled-trades job search.",
    path: "/forgot-password",
  }),
  robots: { index: false, follow: true },
};

export default function ForgotPage() {
  return (
    <div className="shell page zh-auth-page zh-auth-page--compact" style={{ maxWidth: 640 }}>
      <h1 className="page-title">Reset password</h1>
      <p>If email is not configured, the response will say so instead of pretending a message was sent. An admin can also verify and assist from the admin panel.</p>
      <ApiForm action="/api/auth/forgot" submitLabel="Request reset">
        <label>Email<input name="email" type="email" required /></label>
      </ApiForm>
    </div>
  );
}
