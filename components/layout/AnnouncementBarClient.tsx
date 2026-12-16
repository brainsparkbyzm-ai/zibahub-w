"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function AnnouncementBarClient({ liveJobs }: { liveJobs: number | null }) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem("zibahub-announcement-dismissed") === "1");
    } catch {
      setDismissed(false);
    }
  }, []);

  function dismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem("zibahub-announcement-dismissed", "1");
    } catch {
      // The announcement can still be dismissed for this render when storage is unavailable.
    }
  }

  if (dismissed) return null;
  const liveJobText = typeof liveJobs === "number" && liveJobs > 0 ? String(liveJobs.toLocaleString()) + "+ live jobs · " : "";

  return (
    <div className="zh-announcement" role="region" aria-label="ZibaHub updates">
      <div className="zh-announcement-inner">
        <span aria-hidden="true">↗</span>
        <span>{liveJobText}Updated daily</span>
        <Link href="/jobs">Find your next role</Link>
        <button className="zh-announcement-dismiss" type="button" onClick={dismiss} aria-label="Dismiss announcement">×</button>
      </div>
    </div>
  );
}
