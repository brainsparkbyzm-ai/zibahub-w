export const metadata = { robots: { index: false, follow: true } };
import { ApiForm } from "@/components/forms/ApiForm";
import { emailConfig } from "@/lib/email";

export default async function VerifyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const token = Array.isArray(raw.token) ? raw.token[0] : raw.token || "";
  const deliveryConfigured = emailConfig().configured;
  return (
    <div className="shell page" style={{ maxWidth: 640 }}>
      <h1 className="page-title">Verify your email</h1>
      <p>Enter the six-digit code sent to your Gmail or email inbox. The code expires after 15 minutes. Check Spam/Junk too.</p>
      {!deliveryConfigured ? <div className="notice">Email delivery is not configured on this site yet. Your account is saved safely, but a code cannot be delivered until the email service is connected. You can sign in again later to request a fresh code.</div> : null}
      {token ? <ApiForm action="/api/auth/verify" submitLabel="Verify email"><input type="hidden" name="token" value={token} /></ApiForm> : (
        <ApiForm action="/api/auth/verify" submitLabel="Verify code">
          <label>Six-digit code<input name="code" inputMode="numeric" pattern="[0-9]{6}" minLength={6} maxLength={6} required /></label>
        </ApiForm>
      )}
      <p>Didn't receive a code? <strong>Resend</strong> creates a fresh code and invalidates older codes.</p>
      <ApiForm action="/api/auth/verify" submitLabel="Resend verification code"><input type="hidden" name="resend" value="1" /></ApiForm>
      <p>Already verified? <a href="/sign-in">Sign in</a>.</p>
    </div>
  );
}
