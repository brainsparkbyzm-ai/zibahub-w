import { Calculators } from "@/features/calculators/Calculators";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Trade Salary Calculators | Pay, Overtime & Take-Home Tools", description: "Estimate trade salary, hourly pay, overtime and take-home amounts online. Adjust country, pay period and assumptions before comparing results.", path: "/calculators" });

export default function CalculatorsPage() {
  return (
    <div className="shell page zh-directory-page zh-page-calculators">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Pay planning</p>
          <h1 className="page-title">Trade salary and career calculators</h1>
          <p className="jobs-intro">Estimate skilled-trade salary, hourly pay, overtime, take-home amounts and training costs online. Enter your own figures, choose a country and pay period, and review the assumptions beside each result.</p>
          <p className="jobs-intro">These calculators are planning tools, not payroll, tax or financial advice. Actual take-home pay depends on local tax rules, benefits, deductions, overtime agreements and employment status. Check the assumptions for the country and pay period you select.</p>
        </div>
      </header>
      <Calculators />
    </div>
  );
}
