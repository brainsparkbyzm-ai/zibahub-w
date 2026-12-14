import Image from "next/image";
import Link from "next/link";
import { listGuides } from "@/services/content";
import { load } from "@/lib/safe";
import { DatabaseNotice, EmptyState } from "@/components/ui/States";
import { guideCategories } from "@/config/navigation";
import { NewsletterForm } from "@/features/home/NewsletterForm";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Skilled Trades Career Guides",
  description: "Practical trade career advice, certification guidance, interview preparation and career development for skilled tradespeople.",
  path: "/guides",
});

const guideImages = ["/brand/guide-electrician.jpg", "/brand/guide-tools.jpg", "/brand/guide-resume.jpg"];

export default async function GuidesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const category = Array.isArray(raw.category) ? raw.category[0] : raw.category;
  const result = await load(() => listGuides(category));
  const featured = result.ok ? result.data[0] : null;
  const cards = result.ok ? result.data.slice(1, 7) : [];

  return (
    <div className="shell page zh-directory-page zh-page-guides">
      <header className="zh-guides-hero">
        <p className="kicker">Home / Career Guides</p>
        <h1 className="page-title">Trade <em>Career Guides</em></h1>
        <p>Practical career advice, certification walkthroughs and resume tips for skilled tradespeople.</p>
        <nav className="zh-guide-categories" aria-label="Guide categories">
          <Link className={!category ? "active" : ""} href="/guides">All Guides</Link>
          {guideCategories.map((item) => <Link className={category === item ? "active" : ""} key={item} href={`/guides?category=${encodeURIComponent(item)}`}>{item}</Link>)}
        </nav>
      </header>

      {!result.ok ? <DatabaseNotice /> : result.data.length === 0 ? (
        <EmptyState title="No published guides yet" body="Published career guides will appear here. Drafts remain private until they are approved." />
      ) : (
        <>
          {featured ? (
            <article className="zh-featured-guide">
              <Image src={guideImages[0]} alt="Trade electrician training and workshop tools" width={720} height={440} priority />
              <div>
                <span className="zh-guide-label">Featured guide</span>
                <h2><Link href={`/guides/${featured.slug}`}>{featured.title}</Link></h2>
                <p>{featured.excerpt}</p>
                <span className="zh-guide-category">{featured.category.replaceAll("_", " ")}</span>
                <Link className="btn btn-amber" href={`/guides/${featured.slug}`}>Read guide</Link>
              </div>
            </article>
          ) : null}

          <section className="zh-latest-guides">
            <div className="zh-section-heading"><h2>Latest Career Guides &amp; Insights</h2><p>Explore practical information for the next step in your trade career.</p></div>
            <div className="zh-guide-card-grid">
              {cards.map((guide, index) => (
                <article className="zh-guide-card" key={guide.id}>
                  <Image src={guideImages[(index + 1) % guideImages.length]} alt="Trade career guide illustration" width={540} height={300} />
                  <div>
                    <span className="zh-guide-category">{guide.category.replaceAll("_", " ")}</span>
                    <h3><Link href={`/guides/${guide.slug}`}>{guide.title}</Link></h3>
                    <p>{guide.excerpt}</p>
                    <Link className="btn btn-amber" href={`/guides/${guide.slug}`}>Read guide</Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      <section className="zh-guides-newsletter">
        <div className="zh-section-heading"><h2>Get Better Trade Career Insights</h2><p>Career tips, training guidance and practical updates from ZibaHub.</p></div>
        <NewsletterForm />
      </section>
    </div>
  );
}
