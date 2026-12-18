"use client";

import Link from "next/link";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="shell page" style={{ maxWidth: 680 }}>
      <div className="error-box">
        <h1 className="page-title">Something failed</h1>
        <p>{error.message || "This page could not be loaded."}</p>
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn btn-amber" type="button" onClick={reset}>Try again</button>
          <Link className="btn-line" href="/">Go home</Link>
        </div>
      </div>
    </div>
  );
}
