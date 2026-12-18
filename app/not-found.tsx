import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell page" style={{ maxWidth: 680 }}>
      <div className="card">
        <p className="kicker">404</p>
        <h1 className="page-title">That page is not in the directory.</h1>
        <p className="muted">The page may have moved, expired, or never existed. Explore active skilled-trade opportunities or search the directory.</p>
        <div className="row" style={{ marginTop: 16 }}>
          <Link className="btn btn-amber" href="/jobs">Browse jobs</Link>
          <Link className="btn btn-ghost" href="/search">Search directory</Link>
          <Link className="btn-line" href="/">Go home</Link>
        </div>
      </div>
    </div>
  );
}
