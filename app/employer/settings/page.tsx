import Link from "next/link";
import { getCurrentUser } from "@/lib/session";

export default async function EmployerSettings() {
  const user = await getCurrentUser();
  return (
    <div>
      <h1 className="page-title">Employer settings</h1>
      <div className="card">
        <p><strong>Signed in as:</strong> {user?.email || "Account"}</p>
        <p className="muted">Company profile details are managed on your employer profile page. Password and account sign-out controls live in candidate settings.</p>
        <div className="chips">
          <Link className="chip" href="/employer/profile">Company profile</Link>
          <Link className="chip" href="/dashboard/settings">Account settings</Link>
        </div>
      </div>
    </div>
  );
}
