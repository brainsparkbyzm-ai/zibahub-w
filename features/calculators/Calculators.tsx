"use client";
import { useMemo, useState } from "react";
function money(value: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number.isFinite(value) ? value : 0);
}
export function Calculators() {
  const [currency, setCurrency] = useState("USD");
  const [hourly, setHourly] = useState(32);
  const [hours, setHours] = useState(40);
  const [weeks, setWeeks] = useState(52);
  const [overtimeHours, setOvertimeHours] = useState(6);
  const [country, setCountry] = useState("United States");
  const [premium, setPremium] = useState(1.5);
  const [tax, setTax] = useState(22);
  const [tuition, setTuition] = useState(2400);
  const [materials, setMaterials] = useState(600);
  const [travel, setTravel] = useState(300);
  const [lostWeeks, setLostWeeks] = useState(4);
  const [tools, setTools] = useState(1500);
  const [gapMonths, setGapMonths] = useState(2);
  const annual = hourly * hours * weeks;
  const overtimePay = useMemo(() => overtimeHours * hourly * premium, [overtimeHours, hourly, premium]);
  const weekly = hourly * hours + overtimePay;
  const takeHome = annual * (1 - tax / 100);
  const training = tuition + materials + travel + lostWeeks * hourly * hours;
  const careerChange = training + tools + gapMonths * (annual / 12);
  return (
    <div className="calc-workspace">
      <div className="calc-workspace-head">
        <div><span className="calc-eyebrow">CAREER PLANNING TOOLS</span><h2>Estimate your numbers</h2><p>Change the inputs to see each estimate update instantly. All money inputs and results use the selected currency; no exchange-rate conversion or live payroll/tax data is applied.</p></div>
        <label className="calc-currency">Currency for amounts and results<select value={currency} onChange={(event) => setCurrency(event.target.value)}><option value="USD">USD — US Dollar</option><option value="GBP">GBP — Pound Sterling</option><option value="CAD">CAD — Canadian Dollar</option></select></label>
      </div>
      <div className="calc-grid">
        <section className="card calc-card">
          <div className="calc-card-heading"><span>01</span><div><h2>Hourly & annual pay</h2><p>Estimate gross earnings from your normal working schedule.</p></div></div>
          <div className="calc-fields">
            <label>Hourly rate<input type="number" min="0" step="0.5" value={hourly} onChange={(event) => setHourly(Math.max(0, Number(event.target.value) || 0))} /></label>
            <label>Regular hours before overtime<input type="number" min="1" max="168" value={hours} onChange={(event) => setHours(Math.min(168, Math.max(1, Number(event.target.value) || 1)))} /></label>
            <label>Working weeks per year<input type="number" min="1" max="52" value={weeks} onChange={(event) => setWeeks(Math.min(52, Math.max(1, Number(event.target.value) || 1)))} /></label>
          </div>
          <div className="calc-result"><span>Estimated gross annual pay</span><strong>{money(annual, currency)}</strong><small>{money(hourly * hours, currency)} per week before overtime</small></div>
        </section>
        <section className="card calc-card">
          <div className="calc-card-heading"><span>02</span><div><h2>Overtime pay</h2><p>Model weekly overtime using the premium in your contract or local rules.</p></div></div>
          <div className="calc-fields">
            <label>Country / market<select value={country} onChange={(event) => { const next = event.target.value; setCountry(next); setPremium(next === "United States" ? 1.5 : 1); }}><option>United States</option><option>United Kingdom</option><option>Canada</option></select></label>
            <label>Overtime hours per week<input type="number" min="0" max="168" value={overtimeHours} onChange={(event) => setOvertimeHours(Math.min(168, Math.max(0, Number(event.target.value) || 0)))} /></label>
            <label>Overtime multiplier<input type="number" min="1" max="5" step="0.1" value={premium} onChange={(event) => setPremium(Math.min(5, Math.max(1, Number(event.target.value) || 1)))} /></label>
          </div>
          <div className="calc-result"><span>Estimated weekly pay including overtime</span><strong>{money(weekly, currency)}</strong><small>{money(overtimePay, currency)} estimated overtime portion</small></div>
          <p className="calc-note">{country === "United States" ? "The 1.5× starting value is a common US non-exempt overtime assumption; eligibility and state rules vary." : country === "United Kingdom" ? "The UK has no single statutory overtime premium. Use the rate stated in the employment agreement." : "Canadian overtime thresholds and premiums vary by province or territory. Use the applicable local rule."}</p>
        </section>
        <section className="card calc-card">
          <div className="calc-card-heading"><span>03</span><div><h2>Take-home pay estimate</h2><p>Apply a simple deduction assumption to your gross annual pay.</p></div></div>
          <div className="calc-fields calc-fields-single"><label>Estimated total deductions (%)<input type="number" min="0" max="70" step="0.5" value={tax} onChange={(event) => setTax(Math.min(70, Math.max(0, Number(event.target.value) || 0)))} /></label></div>
          <div className="calc-result"><span>Estimated annual amount after deductions</span><strong>{money(takeHome, currency)}</strong><small>{money(takeHome / 12, currency)} per month · {money(takeHome / 52, currency)} per week</small></div>
          <p className="calc-note">Flat-rate illustration only. It excludes tax brackets, credits, pension contributions, benefits and personal circumstances.</p>
        </section>
        <section className="card calc-card">
          <div className="calc-card-heading"><span>04</span><div><h2>Training & career-change budget</h2><p>Bring course fees, equipment and time away from paid work into one estimate.</p></div></div>
          <div className="calc-fields">
            <label>Tuition / course fees<input type="number" min="0" value={tuition} onChange={(event) => setTuition(Math.max(0, Number(event.target.value) || 0))} /></label>
            <label>Materials & supplies<input type="number" min="0" value={materials} onChange={(event) => setMaterials(Math.max(0, Number(event.target.value) || 0))} /></label>
            <label>Travel costs<input type="number" min="0" value={travel} onChange={(event) => setTravel(Math.max(0, Number(event.target.value) || 0))} /></label>
            <label>Unpaid training weeks<input type="number" min="0" max="52" value={lostWeeks} onChange={(event) => setLostWeeks(Math.min(52, Math.max(0, Number(event.target.value) || 0)))} /></label>
            <label>Tools & equipment<input type="number" min="0" value={tools} onChange={(event) => setTools(Math.max(0, Number(event.target.value) || 0))} /></label>
            <label>Months without income<input type="number" min="0" max="36" value={gapMonths} onChange={(event) => setGapMonths(Math.min(36, Math.max(0, Number(event.target.value) || 0)))} /></label>
          </div>
          <div className="calc-result-pair"><div><span>Training cost estimate</span><strong>{money(training, currency)}</strong></div><div><span>Total career-change budget</span><strong>{money(careerChange, currency)}</strong></div></div>
        </section>
      </div>
      <p className="calc-disclaimer">Planning estimates only. Confirm pay terms, tax treatment, overtime eligibility and training costs with the relevant employer, training provider or official authority before making decisions.</p>
    </div>
  );
}
