import Link from "next/link";

export function AnnouncementBarClient({ liveJobs }: { liveJobs: number | null }) {
  const count = typeof liveJobs === "number" && liveJobs > 0
    ? liveJobs.toLocaleString() + "+ live jobs"
    : "Skilled trade jobs";

  return (
    <div className="zh-announcement" role="region" aria-label="ZibaHub updates">
      <div className="zh-announcement-inner">
        <span className="zh-announcement-left">
          <span aria-hidden="true">📣</span>
          <strong>{count}, updated daily</strong>
        </span>
        <Link className="zh-announcement-career" href="/trades">
          <span aria-hidden="true">🔒</span>
          Build Your Career in Skilled Trades <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
