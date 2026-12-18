import Link from "next/link";
import { ApiForm } from "@/components/forms/ApiForm";
import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta({
    title: "Choose a new password",
    description: "Set a new password for your ZibaHub account.",
    path: "/reset-password",
  }),
  robots: { index: false, follow: true },
};

export default async function ResetPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const token = Array.isArray(raw.token) ? raw.token[0] : raw.token || "";
  return (
    <div className="shell page" style={{ maxWidth: 640 }}>
      <p className="kicker">Account recovery</p>
      <h1 className="page-title">Choose a new password</h1>
      <div className="card">
        <ApiForm action="/api/auth/reset" submitLabel="Update password">
          <input type="hidden" name="token" value={token} />
          <label>New password<input name="password" type="password" autoComplete="new-password" required minLength={10} /></label>
        </ApiForm>
        <p className="muted" style={{ marginTop: 14 }}>
          <Link href="/sign-in">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
