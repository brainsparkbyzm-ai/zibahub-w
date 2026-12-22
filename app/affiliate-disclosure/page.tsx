import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Affiliate Disclosure",
  description: "How ZibaHub may earn commissions from recommended tools, workwear and equipment links.",
  path: "/affiliate-disclosure",
});

export default function AffiliateDisclosurePage() {
  return (
    <div className="shell page prose" style={{ maxWidth: 860 }}>
      <p className="kicker jobs-kicker">ZibaHub transparency</p>
      <h1 className="page-title">Affiliate disclosure</h1>
      <p><strong>Last updated: 21 December 2026</strong></p>
      <p><strong>As an Amazon Associate I earn from qualifying purchases.</strong></p>
      <p>Some links to tools, workwear, equipment, training or other products on ZibaHub may be affiliate links. If you follow one of these links and make a qualifying purchase or take another eligible action, ZibaHub may receive a commission or referral fee. This does not add to the price you pay.</p>
      <p>When a product page includes an affiliate merchant link, we place a clear disclosure near that link. Paid or sponsored placements are identified separately as sponsored content or advertising.</p>
      <h2>Editorial independence</h2>
      <p>A commercial relationship does not guarantee a positive review or recommendation. Product descriptions, prices, availability, specifications and ratings may be supplied by merchants or other third parties and can change. Check the seller's current information and the manufacturer's specifications before purchasing.</p>
      <h2>Safety and suitability</h2>
      <p>Tools and workwear must be suitable for the task, workplace, local standards and your level of training. ZibaHub product information is a comparison starting point, not a substitute for manufacturer instructions, employer requirements or professional safety advice.</p>
      <h2>Questions</h2>
      <p>For questions about a link or placement, contact us through the <Link href="/contact">Contact page</Link>. You can also review our <Link href="/privacy">Privacy notice</Link> and <Link href="/terms">Terms of use</Link>.</p>
    </div>
  );
}
