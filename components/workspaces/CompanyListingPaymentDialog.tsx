"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Props = {
  amountLabel: string;
  country: string;
  emailVerified: boolean;
  paymentsReady: boolean;
  initialOpen?: boolean;
};

export function CompanyListingPaymentDialog({
  amountLabel,
  country,
  emailVerified,
  paymentsReady,
  initialOpen = false,
}: Props) {
  const [open, setOpen] = useState(initialOpen);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialOpen) return;
    const url = new URL(window.location.href);
    if (url.searchParams.has("checkout")) {
      url.searchParams.delete("checkout");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, [initialOpen]);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !pending) setOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, pending]);

  async function beginCheckout() {
    if (pending || !emailVerified || !paymentsReady) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ product: "COMPANY_LISTING" }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok || typeof payload.redirect !== "string") {
        throw new Error(payload?.error?.message || payload?.message || "Secure checkout could not be opened. Please try again.");
      }
      window.location.assign(payload.redirect);
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : "Secure checkout could not be opened. Please try again.");
      setPending(false);
    }
  }

  return (
    <>
      <button className="btn btn-amber" type="button" onClick={() => { setError(null); setOpen(true); }}>
        Open direct payment
      </button>
      {open ? (
        <div
          className="zh-payment-modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget && !pending) setOpen(false);
          }}
        >
          <section className="zh-payment-modal" role="dialog" aria-modal="true" aria-labelledby="zh-company-payment-title">
            <button
              className="zh-payment-modal-close"
              type="button"
              aria-label="Close payment window"
              disabled={pending}
              onClick={() => setOpen(false)}
            >
              ×
            </button>
            <p className="kicker">ZibaHub · Company listing</p>
            <h2 id="zh-company-payment-title">Activate your company page</h2>
            <p className="muted">Review the one-time listing fee, then continue straight to secure payment.</p>
            <div className="zh-payment-modal-price">
              <span>{country} · One-time payment</span>
              <strong>{amountLabel}</strong>
              <small>No monthly subscription or automatic renewal.</small>
            </div>
            {error ? <div className="error-box" role="alert">{error}</div> : null}
            {!emailVerified ? (
              <div className="notice" role="status">
                Verify your employer email before paying. <Link href="/verify-email">Open email verification</Link>.
              </div>
            ) : !paymentsReady ? (
              <div className="notice" role="status">
                Online payment is not enabled yet. No charge has been taken. Please try again after payment setup is completed.
              </div>
            ) : (
              <button className="btn btn-amber zh-payment-modal-pay" type="button" disabled={pending} onClick={beginCheckout}>
                {pending ? "Opening secure checkout…" : "Pay securely now"}
              </button>
            )}
            <button className="btn btn-ghost zh-payment-modal-cancel" type="button" disabled={pending} onClick={() => setOpen(false)}>
              Cancel
            </button>
            <p className="zh-payment-modal-footnote">Your company page and eligible pending jobs activate only after Stripe confirms payment.</p>
          </section>
        </div>
      ) : null}
    </>
  );
}
