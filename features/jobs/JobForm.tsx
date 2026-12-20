"use client";

import { useState } from "react";
import { ApiForm } from "@/components/forms/ApiForm";
import {
  JOB_POSTING_COUNTRIES,
  JOB_POSTING_CURRENCIES,
  jobCurrencyForCountry,
} from "@/config/markets";

type Trade = { id: string; name: string };
type Defaults = Record<string, string>;

export function JobForm({ action, trades, defaults = {} }: { action: string; trades: Trade[]; defaults?: Defaults }) {
  const defaultCountry = JOB_POSTING_COUNTRIES.find((country) => country === defaults.country) || "United States";
  const [selectedCountry, setSelectedCountry] = useState<string>(defaultCountry);
  const [selectedCurrency, setSelectedCurrency] = useState(
    defaults.salaryCurrency || jobCurrencyForCountry(defaultCountry),
  );

  return (
    <ApiForm action={action} submitLabel="Save job listing">
      <p className="notice">Simple posting: complete the role, pay and location. A published company listing publishes new standard jobs automatically. Featured and Premium upgrades are optional.</p>
      <fieldset className="form-section" style={{ display: "grid", gap: 12 }}>
        <legend>1. Job details</legend>
        <label>Job title<input name="title" required defaultValue={defaults.title || ""} placeholder="e.g. Senior Electrician" /></label>
        <label>Description<textarea name="description" required minLength={40} rows={7} defaultValue={defaults.description || ""} placeholder="Describe the role, daily work and what the successful person will do." /></label>
        <label>Trade<select name="tradeId" defaultValue={defaults.tradeId || ""}><option value="">Unspecified</option>{trades.map((trade) => <option key={trade.id} value={trade.id}>{trade.name}</option>)}</select></label>
        <label>Employment type<select name="employmentType" defaultValue={defaults.employmentType || "FULL_TIME"}><option value="FULL_TIME">Full time</option><option value="PART_TIME">Part time</option><option value="CONTRACT">Contract</option><option value="APPRENTICESHIP">Apprenticeship</option><option value="TEMPORARY">Temporary</option><option value="SEASONAL">Seasonal</option></select></label>
      </fieldset>
      <fieldset className="form-section" style={{ display: "grid", gap: 12 }}>
        <legend>2. Pay & location</legend>
        <label>Country<select
          name="country"
          value={selectedCountry}
          onChange={(event) => {
            const country = event.target.value;
            setSelectedCountry(country);
            setSelectedCurrency(jobCurrencyForCountry(country));
          }}
        >{JOB_POSTING_COUNTRIES.map((country) => <option key={country} value={country}>{country}</option>)}</select></label>
        <label>Region / State<input name="region" defaultValue={defaults.region || ""} /></label>
        <label>City<input name="city" defaultValue={defaults.city || ""} /></label>
        <label>Minimum pay<input name="salaryMin" type="number" min="0" step="0.01" defaultValue={defaults.salaryMin || ""} /></label>
        <label>Maximum pay<input name="salaryMax" type="number" min="0" step="0.01" defaultValue={defaults.salaryMax || ""} /></label>
        <label>Currency<select
          name="salaryCurrency"
          value={selectedCurrency}
          onChange={(event) => setSelectedCurrency(event.target.value)}
        >{JOB_POSTING_CURRENCIES.map((currency) => <option key={currency} value={currency}>{currency}</option>)}</select></label>
        <label>Pay period<select name="salaryType" defaultValue={defaults.salaryType || "ANNUAL"}><option value="ANNUAL">Per year</option><option value="HOURLY">Per hour</option><option value="DAILY">Per day</option><option value="UNSPECIFIED">Not specified</option></select></label>
        <label>Work arrangement<select name="locationType" defaultValue={defaults.locationType || "ON_SITE"}><option value="ON_SITE">On site</option><option value="HYBRID">Hybrid</option><option value="REMOTE">Remote</option></select></label>
      </fieldset>
      <fieldset className="form-section" style={{ display: "grid", gap: 12 }}>
        <legend>3. Skills & requirements</legend>
        <label>Experience level<input name="experience" defaultValue={defaults.experience || ""} placeholder="e.g. 3+ years" /></label>
        <label>Skills, separated by commas<input name="skills" defaultValue={defaults.skills || ""} placeholder="Electrical installation, testing, fault finding" /></label>
        <label>Required qualifications / licences<textarea name="requirements" rows={4} defaultValue={defaults.requirements || ""} /></label>
        <label>Benefits, overtime & allowances<textarea name="benefits" rows={4} defaultValue={defaults.benefits || ""} /></label>
      </fieldset>
      <fieldset className="form-section" style={{ display: "grid", gap: 12 }}>
        <legend>4. How people apply</legend>
        <label>Application method<select name="applicationMethod" defaultValue={defaults.applicationMethod || "ONSITE"}><option value="ONSITE">Apply on ZibaHub</option><option value="URL">Company application URL</option><option value="EMAIL">Application email</option></select></label>
        <label>Application URL or email<input name="applicationTarget" type="text" maxLength={240} placeholder="Only required for an external application method" defaultValue={defaults.applicationTarget || ""} /></label>
        <label>Closing date<input name="expiresAt" type="date" defaultValue={defaults.expiresAt || ""} /></label>
        <label style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
          <input
            name="redistributionAllowed"
            type="checkbox"
            value="true"
            defaultChecked={defaults.redistributionAllowed === "true"}
            style={{ width: 18, minWidth: 18, marginTop: 3 }}
          />
          <span>
            Allow ZibaHub to share this job with approved partner job boards.
            <small style={{ display: "block", color: "var(--muted)", marginTop: 4 }}>
              Optional. Public job details and the application link may be sent to approved partners. You can turn this off when editing the listing.
            </small>
          </span>
        </label>
      </fieldset>
    </ApiForm>
  );
}
