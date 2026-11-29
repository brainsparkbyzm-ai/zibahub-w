import { requirePageRole } from "@/lib/page-auth";
export default async function EmployerSettings() {
  const user = await requirePageRole(["EMPLOYER", "ADMIN"], "/employer");
  return <div className="shell page"><h1 className="page-title">Employer settings</h1><p>{user?.email}. Company changes are on the profile page. Account sign-out is in candidate settings.</p></div>;
}
