import { Calculators } from "@/features/calculators/Calculators";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Trade Salary & Career Calculators", description: "Estimate skilled-trade pay, overtime, take-home amounts and training costs with calculators that show their inputs and assumptions.", path: "/calculators" });

export default function CalculatorsPage() {
  return (
    <div className="shell page zh-directory-page zh-page-calculators">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Pay planning</p>
          <h1 className="page-title">Trade calculators</h1>
          <p className="jobs-intro">Estimate pay, overtime, take-home amounts and training costs using the inputs shown. Each result is calculated from your entries, with assumptions displayed beside the figure.</p>
          <p className="jobs-intro">These calculators are planning tools, not payroll, tax or financial advice. Actual take-home pay depends on local tax rules, benefits, deductions, overtime agreements and employment status. Check the assumptions for the country and pay period you select.</p>
        </div>
      </header>
      <Calculators />
    </div>
  );
}
