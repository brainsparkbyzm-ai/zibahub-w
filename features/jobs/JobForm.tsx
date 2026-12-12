"use client";

import { useMemo, useRef, useState, type FormEvent, type ChangeEvent } from "react";

type Trade = { id: string; name: string };
type Defaults = Record<string, string>;
type JobValues = Record<string, string>;
const steps = ["Job Details", "Pay & Benefits", "Requirements", "Review", "Publish"];
const countries = ["United States", "United Kingdom", "Canada", "Germany", "France", "Netherlands", "Ireland", "Spain", "Italy"];
const currencyFor = (country: string) => country === "United Kingdom" ? "GBP" : country === "Canada" ? "CAD" : ["Germany", "France", "Netherlands", "Ireland", "Spain", "Italy"].includes(country) ? "EUR" : "USD";
const payFormat = (value: string, currency: string) => {
  if (!value) return "Not specified";
  const number = Number(value);
  if (!Number.isFinite(number)) return "Not specified";
  return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 2 }).format(number);
};

export function JobForm({ action, trades, defaults = {} }: { action: string; trades: Trade[]; defaults?: Defaults }) {
  const initialCountry = defaults.country || "United States";
  const [values, setValues] = useState<JobValues>({
    title: defaults.title || "",
    description: defaults.description || "",
    tradeId: defaults.tradeId || "",
    country: initialCountry,
    region: defaults.region || "",
    city: defaults.city || "",
    salaryMin: defaults.salaryMin || "",
    salaryMax: defaults.salaryMax || "",
    salaryCurrency: defaults.salaryCurrency || currencyFor(initialCountry),
    salaryType: defaults.salaryType || "ANNUAL",
    employmentType: defaults.employmentType || "FULL_TIME",
    experience: defaults.experience || "",
    skills: defaults.skills || "",
    requirements: defaults.requirements || "",
    benefits: defaults.benefits || "",
    locationType: defaults.locationType || "ON_SITE",
    applicationMethod: defaults.applicationMethod || "ONSITE",
    applicationTarget: defaults.applicationTarget || "",
    expiresAt: defaults.expiresAt || "",
  });
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const tradeName = useMemo(() => trades.find((trade) => trade.id === values.tradeId)?.name || "Skilled trade", [trades, values.tradeId]);
  const location = [values.city, values.region, values.country].filter(Boolean).join(", ");
  const pay = values.salaryMin || values.salaryMax
    ? `${payFormat(values.salaryMin, values.salaryCurrency)} – ${payFormat(values.salaryMax, values.salaryCurrency)} / ${values.salaryType === "HOURLY" ? "hr" : values.salaryType === "DAILY" ? "day" : "year"}`
    : "Pay not listed";

  function update(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setValues((current) => ({
      ...current,
      [name]: value,
      ...(name === "country" ? { salaryCurrency: currencyFor(value) } : {}),
    }));
    setError(null);
    setMessage(null);
  }

  function sectionIsValid(section: number) {
    const fieldset = formRef.current?.querySelector< HTMLFieldSetElement>(`fieldset[data-step="${section}"]`);
    if (!fieldset) return true;
    const controls = Array.from(fieldset.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input,select,textarea"));
    const invalid = controls.find((control) => !control.checkValidity());
    if (invalid) {
      setStep(section - 1);
      setError("Please complete the required fields in this section before continuing.");
      return false;
    }
    return true;
  }

  function next() {
    if (step < 3 && !sectionIsValid(step + 1)) return;
    setError(null);
    setStep((current) => Math.min(current + 1, 4));
  }

  function back() {
    setError(null);
    setStep((current) => Math.max(current - 1, 0));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    for (let section = 1; section <= 3; section += 1) {
      if (!sectionIsValid(section)) return;
    }
    const confirmation = formRef.current?.querySelector<HTMLInputElement>('input[name="publishConfirm"]');
    if (!confirmation?.checked) {
      setStep(4);
      setError("Please confirm that you are authorised to submit this job.");
      return;
    }
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const body = values;
      const response = await fetch(action, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        setError(payload?.error?.message || "The job could not be submitted. Review the details and try again.");
        setStep(3);
        return;
      }
      setMessage(payload.message || "Your job has been submitted for review.");
      if (payload.redirect) window.location.assign(payload.redirect);
    } catch {
      setError("Could not reach ZibaHub. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="zh-job-wizard-shell">
      <div className="zh-job-wizard">
        <ol className="zh-job-wizard-steps" aria-label="Job posting steps">
          {steps.map((label, index) => (
            <li className={index === step ? "active" : index < step ? "complete" : ""} key={label}>
              <span>{index < step ? "✓" : index + 1}</span><b>{label}</b>
            </li>
          ))}
        </ol>

        <div className="zh-job-wizard-layout">
          <form ref={formRef} className="zh-job-wizard-form" onSubmit={submit} noValidate>
            {step === 0 ? (
              <fieldset data-step="1" className="zh-job-wizard-section">
                <legend>Job Details &amp; Role Specifications</legend>
                <label>Job title<input name="title" required minLength={3} maxLength={140} value={values.title} onChange={update} placeholder="e.g. Journeyman Electrician" /></label>
                <label>Trade category<select name="tradeId" value={values.tradeId} onChange={update}><option value="">Choose a trade</option>{trades.map((trade) => <option key={trade.id} value={trade.id}>{trade.name}</option>)}</select></label>
                <label>Country<select name="country" value={values.country} onChange={update}>{countries.map((country) => <option key={country}>{country}</option>)}</select></label>
                <div className="zh-job-wizard-two-fields">
                  <label>City<input name="city" maxLength={80} value={values.city} onChange={update} placeholder="City" /></label>
                  <label>Region / State<input name="region" maxLength={80} value={values.region} onChange={update} placeholder="Region or state" /></label>
                </div>
                <label>Work location<select name="locationType" value={values.locationType} onChange={update}><option value="ON_SITE">On-site</option><option value="HYBRID">Hybrid</option><option value="REMOTE">Remote</option></select></label>
              </fieldset>
            ) : null}

            {step === 1 ? (
              <fieldset data-step="2" className="zh-job-wizard-section">
                <legend>Pay &amp; Benefits</legend>
                <div className="zh-job-wizard-two-fields">
                  <label>Minimum pay<input name="salaryMin" type="number" min="0" max="21474836.47" step="0.01" value={values.salaryMin} onChange={update} placeholder="e.g. 34.00" /></label>
                  <label>Maximum pay<input name="salaryMax" type="number" min="0" max="21474836.47" step="0.01" value={values.salaryMax} onChange={update} placeholder="e.g. 48.00" /></label>
                </div>
                <div className="zh-job-wizard-two-fields">
                  <label>Currency<select name="salaryCurrency" value={values.salaryCurrency} onChange={update}><option>USD</option><option>GBP</option><option>CAD</option><option>EUR</option></select></label>
                  <label>Pay period<select name="salaryType" value={values.salaryType} onChange={update}><option value="HOURLY">Hourly</option><option value="ANNUAL">Annual</option><option value="DAILY">Daily</option><option value="UNSPECIFIED">Not specified</option></select></label>
                </div>
                <label>Employment type<select name="employmentType" value={values.employmentType} onChange={update}><option value="FULL_TIME">Full time</option><option value="PART_TIME">Part time</option><option value="CONTRACT">Contract</option><option value="APPRENTICESHIP">Apprenticeship</option><option value="TEMPORARY">Temporary</option><option value="SEASONAL">Seasonal</option></select></label>
                <p className="zh-job-wizard-note">New listings are submitted for review. Any configured featured or premium options are handled separately through employer billing.</p>
              </fieldset>
            ) : null}

            {step === 2 ? (
              <fieldset data-step="3" className="zh-job-wizard-section">
                <legend>Requirements &amp; Application</legend>
                <label>Job description<textarea name="description" required minLength={40} maxLength={12000} rows={6} value={values.description} onChange={update} placeholder="Describe the role, responsibilities and work environment." /></label>
                <label>Experience<input name="experience" maxLength={40} value={values.experience} onChange={update} placeholder="e.g. Journeyman / 3+ years" /></label>
                <label>Skills &amp; certifications<input name="skills" maxLength={400} value={values.skills} onChange={update} placeholder="Separate skills with commas" /></label>
                <label>Requirements<textarea name="requirements" maxLength={4000} rows={3} value={values.requirements} onChange={update} placeholder="Required licences, tickets or qualifications" /></label>
                <label>Benefits<textarea name="benefits" maxLength={4000} rows={3} value={values.benefits} onChange={update} placeholder="Benefits, leave, tools or allowances (if offered)" /></label>
                <div className="zh-job-wizard-two-fields">
                  <label>Application method<select name="applicationMethod" value={values.applicationMethod} onChange={update}><option value="ONSITE">Apply on ZibaHub</option><option value="URL">External HTTPS URL</option><option value="EMAIL">Email application</option></select></label>
                  <label>Expiry date<input name="expiresAt" type="date" value={values.expiresAt} onChange={update} /></label>
                </div>
                {values.applicationMethod !== "ONSITE" ? <label>Application URL or email<input name="applicationTarget" type="text" maxLength={240} value={values.applicationTarget} onChange={update} placeholder={values.applicationMethod === "URL" ? "https://..." : "hiring@example.com"} required /></label> : null}
                {values.applicationMethod === "ONSITE" ? <input name="applicationTarget" type="hidden" value="" readOnly /> : null}
              </fieldset>
            ) : null}

            {step === 3 ? (
              <section className="zh-job-wizard-section" aria-labelledby="job-review-heading">
                <h2 id="job-review-heading">Review your job details</h2>
                <p>Check the details below before sending your vacancy to ZibaHub for review.</p>
                <dl className="zh-job-review-list">
                  <div><dt>Job title</dt><dd>{values.title || "Not entered"}</dd></div>
                  <div><dt>Trade</dt><dd>{tradeName}</dd></div>
                  <div><dt>Location</dt><dd>{location || "Not specified"}</dd></div>
                  <div><dt>Pay</dt><dd>{pay}</dd></div>
                  <div><dt>Employment</dt><dd>{values.employmentType.replaceAll("_", " ").toLowerCase()}</dd></div>
                  <div><dt>Application</dt><dd>{values.applicationMethod === "ONSITE" ? "Apply on ZibaHub" : values.applicationTarget || "Not entered"}</dd></div>
                </dl>
                <div className="zh-job-review-description"><strong>Description</strong><p>{values.description || "No description entered yet."}</p></div>
              </section>
            ) : null}

            {step === 4 ? (
              <section className="zh-job-wizard-section zh-job-publish-confirm" aria-labelledby="publish-confirm-heading">
                <span className="zh-guide-label">Ready for submission</span>
                <h2 id="publish-confirm-heading">Submit your job for review</h2>
                <p>Your listing will be saved through your employer account and will go through the platform's review process before public display.</p>
                <p>Confirm that the role, pay information, work location and application details are accurate and that you have permission to publish this vacancy.</p>
                <label className="zh-job-confirm-check"><input name="publishConfirm" type="checkbox" required /> I confirm these job details are accurate and authorised for publication.</label>
              </section>
            ) : null}

            {error ? <p className="zh-job-form-error" role="alert">{error}</p> : null}
            {message ? <p className="zh-job-form-success" role="status">{message}</p> : null}
            <div className="zh-job-wizard-controls">
              {step > 0 ? <button className="zh-wizard-back" type="button" onClick={back} disabled={pending}>Back</button> : <span />}
              {step < 4 ? <button className="btn btn-amber" type="button" onClick={next}>Continue <span aria-hidden="true">→</span></button> : <button className="btn btn-amber" type="submit" disabled={pending}>{pending ? "Submitting…" : "Submit Job for Review"}</button>}
            </div>
          </form>

          <aside className="zh-job-live-preview" aria-live="polite">
            <div className="zh-job-preview-top"><span>LIVE PREVIEW</span><b><i /> Active preview</b></div>
            <div className="zh-job-preview-art" aria-hidden="true">🦺</div>
            <h2>{values.title || "Your job title"}</h2>
            <p>{tradeName} · {location || "Your work location"}</p>
            <strong>{pay}</strong>
            <div className="zh-job-preview-tags"><span>{values.employmentType.replaceAll("_", " ").toLowerCase()}</span><span>{values.locationType.replaceAll("_", " ").toLowerCase()}</span></div>
            <p className="zh-job-preview-copy">{values.description ? values.description.slice(0, 180) : "Your job description will appear here as you complete the form."}</p>
            <small>Preview only. Your listing is submitted for review, not automatically published.</small>
          </aside>
        </div>
      </div>
    </div>
  );
}
