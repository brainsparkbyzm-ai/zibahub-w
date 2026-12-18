import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { ApiForm } from "@/components/forms/ApiForm";
import { titleCaseEnum } from "@/lib/format";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/dashboard/settings");
  return (
    <div>
      <h1 className="page-title">Settings</h1>
      <div className="card" style={{ display: "grid", gap: 14 }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <strong>Signed in as {user.email}</strong>
            <p className="muted" style={{ margin: "4px 0 0" }}>Manage your career details or sign out of this session.</p>
          </div>
          <span className="badge">{titleCaseEnum(user.role)}</span>
        </div>
        <div className="chips" style={{ margin: 0 }}>
          <Link className="chip" href="/dashboard/profile">Edit career profile</Link>
          <Link className="chip" href="/jobs/alerts">Manage job alerts</Link>
        </div>
        <ApiForm action="/api/auth/logout" submitLabel="Sign out">
          <input type="hidden" name="confirm" value="1" />
        </ApiForm>
      </div>
    </div>
  );
}
