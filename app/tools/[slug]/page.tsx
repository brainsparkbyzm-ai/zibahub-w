import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { SampleBadge } from "@/components/ui/States";
import { pageMeta } from "@/lib/seo";


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await db.affiliateProduct.findFirst({
    where: { slug, status: "PUBLISHED", isSeed: false },
  });

  if (!product) {
    return {
      ...pageMeta({
        title: "Product Guide Not Found | ZibaHub",
        description: "Explore skilled-trade tools, equipment and product guides on ZibaHub.",
        path: `/tools/${slug}`,
      }),
      robots: { index: false, follow: true },
    };
  }

  const description = (product.description || `Explore ${product.name} by ${product.brand} on ZibaHub.`)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  return pageMeta({
    title: `${product.name} | ${product.brand} | ZibaHub`,
    description: description || `Explore ${product.name} on ZibaHub.`,
    path: `/tools/${slug}`,
  });
}
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await db.affiliateProduct.findFirst({ where: { slug, status: "PUBLISHED", isSeed: false }, include: { _count: { select: { clicks: true } } } });
  if (!product) notFound();
  return (
    <div className="shell page zh-detail-page zh-product-detail">
      <p className="kicker">{product.category}</p>
      <h1 className="page-title">{product.name}</h1>
      <p className="muted">{product.brand} · {product.priceDisplay || "Price not listed"} · {product.rating ? `${product.rating} rating` : "No rating stored"} {product.isSeed ? <SampleBadge /> : null}</p>
      <div className="card">
        <p>{product.description}</p>
        <p className="muted">{product._count.clicks} tracked click{product._count.clicks === 1 ? "" : "s"}.</p>
        {product.affiliateUrl ? (
          <>
            <p className="notice">
              Affiliate disclosure: ZibaHub may earn a commission if you purchase through this link, at no extra cost to you. Read our{" "}
              <Link href="/affiliate-disclosure">affiliate disclosure</Link>.
            </p>
            <a className="btn btn-amber" href={`/api/affiliate/go/${product.slug}`} rel="sponsored nofollow">Open merchant link</a>
          </>
        ) : <div className="notice">Affiliate link is not configured. This page will not send you to a made-up store.</div>}
      </div>
    </div>
  );
}
