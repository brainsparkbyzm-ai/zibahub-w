import Link from "next/link";
import { listProducts } from "@/services/content";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState, SampleBadge } from "@/components/ui/States";
import { productCategories } from "@/config/navigation";
import { pageMeta } from "@/lib/seo";
import { db } from "@/lib/db";
import { hasPublishedDirectoryContent } from "@/lib/site-indexability";

export async function generateMetadata() {
  const metadata = pageMeta({ title: "Trade Tools, Workwear & Equipment", description: "Explore trade tools, workwear and equipment by category. Review product details and check compatibility and safety before purchase.", path: "/tools" });
  const count = await db.affiliateProduct.count({ where: { status: "PUBLISHED", isSeed: false } }).catch(() => 0);
  return hasPublishedDirectoryContent(count) ? metadata : { ...metadata, robots: { index: false, follow: true } };
}

export default async function ToolsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const category = Array.isArray(raw.category) ? raw.category[0] : raw.category;
  const result = await load(() => listProducts(category));
  return (
    <div className="shell page zh-directory-page zh-page-tools">
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Equipment &amp; gear</p>
          <h1 className="page-title">Tools and workwear</h1>
          <p className="jobs-intro">Browse equipment categories used across HVAC, electrical, plumbing, welding, construction and mechanic roles. Product details may include a brand, price indication and trade category; check the manufacturer's specifications and workplace requirements before buying.</p>
          <p className="jobs-intro">Use this directory as a comparison starting point, not a substitute for task-specific safety guidance or employer-issued equipment standards. Affiliate destinations are only available when an administrator has configured a valid link.</p>
          <p className="jobs-intro">Some merchant links may earn ZibaHub a commission if you buy through them, at no extra cost to you. See our <Link href="/affiliate-disclosure">affiliate disclosure</Link>.</p>
          <p className="jobs-intro"><strong>As an Amazon Associate I earn from qualifying purchases.</strong></p>
        </div>
      </header>
      <div className="chips">{productCategories.map((item) => <Link className="chip" key={item} href={`/tools?category=${encodeURIComponent(item)}`}>{item}</Link>)}</div>
      {!result.ok ? <DatabaseNotice /> : result.data.length === 0 ? <EmptyState title="No published products" body="Publish a product from the admin panel after the affiliate URL is set." /> : (
        <div className="grid-3">{result.data.map((product) => <article key={product.id} className="card"><h3><Link href={`/tools/${product.slug}`}>{product.name}</Link></h3><p>{product.brand} · {product.category} · {product.priceDisplay || "Price not listed"} {product.isSeed ? <SampleBadge /> : null}</p></article>)}</div>
      )}
    </div>
  );
}
