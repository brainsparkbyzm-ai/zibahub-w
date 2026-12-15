import type { FormEvent } from "react";

export function SearchBar({
  query = "",
  location = "",
  className = "",
  compact = false,
}: {
  query?: string;
  location?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <form className={["zh-search-bar", compact ? "zh-search-bar--compact" : "", className].filter(Boolean).join(" ")} action="/jobs" method="get">
      <label>
        <span>Job title or trade</span>
        <input name="q" type="search" defaultValue={query} placeholder="e.g. Electrician, Welder" />
      </label>
      <label>
        <span>Location</span>
        <input name="city" type="search" defaultValue={location} placeholder="City, region or postcode" />
      </label>
      <button type="submit">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
        Search jobs
      </button>
    </form>
  );
}
