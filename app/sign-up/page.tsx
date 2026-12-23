import Link from "next/link";
import { ApiForm } from "@/components/forms/ApiForm";
import { pageMeta } from "@/lib/seo";
import { employerMarketCountries } from "@/lib/employer-pricing";

export const metadata = {
  ...pageMeta({ title: "Create account", description: "Create a ZibaHub candidate or employer account.", path: "/sign-up" }),
  robots: { index: false, follow: true },
};

export default async function SignUpPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const requested = Array.isArray(params.role) ? params.role[0] : params.role;
  const defaultRole = requested === "EMPLOYER" ? "EMPLOYER" : "USER";
  return (
    <div className="shell page" style={{ maxWidth: 680 }}>
      <p className="kicker">Create account</p>
      <h1 className="page-title">{defaultRole === "EMPLOYER" ? "Create employer account" : "Create candidate account"}</h1>
      <div className="card">
        <p className="muted">One account per email. If you already started registration, sign in with the same password to resume verification instead of creating a second account.</p>
        <ApiForm action="/api/auth/register" submitLabel="Create account">
          <label>Full name<input name="name" required minLength={2} autoComplete="name" /></label>
          <label>Email<input name="email" type="email" required autoComplete="email" /></label>
          <label>Password<input name="password" type="password" required minLength={10} autoComplete="new-password" /></label>
          <label>
            Account type
            <select name="role" defaultValue={defaultRole}>
              <option value="USER">Candidate — find and apply for jobs</option>
              <option value="EMPLOYER">Employer — list company and jobs</option>
            </select>
          </label>
          <label>Company name (employers)<input name="companyName" minLength={2} autoComplete="organization" placeholder="Enter if registering as an employer" /></label>
          <label>
            Hiring country (employers — required)
            <select name="companyCountry" defaultValue="">
              <option value="">Choose the country where your company hires</option>
              {employerMarketCountries.map((country) => <option key={country} value={country}>{country}</option>)}
            </select>
          </label>
        </ApiForm>
        <p className="muted" style={{ marginTop: 14 }}>
          Password needs at least 10 characters, including a letter and a number. Admin accounts are not created from this form. Already registered? <Link href="/sign-in">Sign in</Link>.
        </p>
      </div>
    </div>
  );
}
