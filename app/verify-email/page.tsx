import Link from "next/link";
import { ApiForm } from "@/components/forms/ApiForm";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta({
    title: "Email verification",
    description: "Verify your ZibaHub email address or resend a verification link.",
    path: "/verify-email",
  }),
  robots: { index: false, follow: true },
};

export default async function VerifyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const token = Array.isArray(raw.token) ? raw.token[0] : raw.token || "";
  return (
    <div className="shell page" style={{ maxWidth: 680 }}>
      <p className="kicker">Account verification</p>
      <h1 className="page-title">Email verification</h1>
      <div className="card">
        {token ? (
          <ApiForm action="/api/auth/verify" submitLabel="Verify email">
            <input type="hidden" name="token" value={token} />
          </ApiForm>
        ) : (
          <p className="muted">Open the link from your email. If no email provider is configured, the registration response includes the configuration state and a one-time link for the person who just created the account.</p>
        )}
        <ApiForm action="/api/auth/verify" submitLabel="Resend verification">
          <input type="hidden" name="resend" value="1" />
        </ApiForm>
        <p className="muted" style={{ marginTop: 14 }}>
          <Link href="/sign-in">Back to sign in</Link> · <Link href="/dashboard" prefetch={false}>Go to dashboard</Link>
        </p>
      </div>
    </div>
  );
}
