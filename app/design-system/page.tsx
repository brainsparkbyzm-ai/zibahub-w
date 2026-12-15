import { Badge, Button, Card } from "@/components/ui/DesignPrimitives";
import { pageMeta } from "@/lib/seo";
import { SearchBar } from "@/components/jobs/SearchBar";

export const metadata = {
  ...pageMeta({
    title: "Design System Preview",
    description: "Internal visual reference for the ZibaHub interface design system.",
    path: "/design-system",
  }),
  robots: { index: false, follow: false },
};

const swatches = [
  ["Teal 900", "#0B4F4A"], ["Teal 700", "#0F766E"], ["Teal 600", "#0D9488"],
  ["Teal 50", "#F0FDFA"], ["Amber 500", "#F59E0B"], ["Amber 700", "#B45309"],
  ["Ink", "#1F2937"], ["Muted", "#64748B"], ["Canvas", "#F1F5F9"], ["Border", "#E2E8F0"],
];

export default function DesignSystemPage() {
  return (
    <div className="zh-design-page">
      <header className="zh-design-hero">
        <Badge tone="amber">Phase 1 · UI reference</Badge>
        <h1>ZibaHub design system</h1>
        <p>One accessible interface language for job seekers, apprentices and employers.</p>
        <p>Skilled trades. Brighter futures.</p>
      </header>

      <section className="zh-design-section" aria-labelledby="zh-colors-title">
        <h2 id="zh-colors-title">Color tokens</h2>
        <div className="zh-token-grid">
          {swatches.map(([name, color]) => (
            <div className="zh-token-swatch" key={name}>
              <span style={{ color: color === "#F1F5F9" || color === "#F0FDFA" || color === "#E2E8F0" ? "#1F2937" : color }}>{name}</span>
              <div style={{ height: 34, borderRadius: 8, background: color, border: "1px solid rgba(15,23,42,.08)" }} />
              <code>{color}</code>
            </div>
          ))}
        </div>
      </section>

      <section className="zh-design-section" aria-labelledby="zh-type-title">
        <h2 id="zh-type-title">Typography</h2>
        <Card>
          <p className="kicker">Eyebrow / section label</p>
          <h1 style={{ fontSize: "clamp(30px, 4vw, 44px)", margin: "8px 0" }}>Find work that moves you forward.</h1>
          <h2 style={{ fontSize: 24, margin: "8px 0" }}>Section heading</h2>
          <p>Body copy uses a calm, readable line-height with high-contrast text and clear hierarchy across phone, tablet and desktop screens.</p>
          <small>Supporting text · 14px minimum readable size</small>
        </Card>
      </section>

      <section className="zh-design-section" aria-labelledby="zh-search-title">
        <h2 id="zh-search-title">Reusable job search</h2>
        <SearchBar compact />
      </section>

      <section className="zh-design-section" aria-labelledby="zh-buttons-title">
        <h2 id="zh-buttons-title">Buttons and badges</h2>
        <Card>
          <div className="zh-preview-row">
            <Button variant="primary">Primary action</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="primary" size="sm">Small</Button>
            <Button variant="primary" size="lg">Large</Button>
          </div>
          <div className="zh-preview-row" style={{ marginTop: 16 }}>
            <Badge>Trade role</Badge>
            <Badge tone="amber">Pay listed</Badge>
            <Badge tone="success">Verified data</Badge>
            <Badge tone="neutral">Coming soon</Badge>
          </div>
        </Card>
      </section>

      <section className="zh-design-section" aria-labelledby="zh-cards-title">
        <h2 id="zh-cards-title">Cards and content states</h2>
        <div className="zh-preview-grid">
          <Card>
            <Badge tone="success">Active</Badge>
            <h3>Electrician</h3>
            <p>Trade card example with a short description and a clear next step.</p>
            <Button variant="outline" size="sm">Explore trade</Button>
          </Card>
          <Card>
            <Badge tone="amber">Salary shown</Badge>
            <h3>Job card example</h3>
            <p>Company and location details remain legible and never rely on placeholder claims.</p>
            <Button size="sm">View role</Button>
          </Card>
          <Card>
            <h3>Loading state</h3>
            <div className="zh-skeleton" style={{ width: "74%", margin: "12px 0" }} />
            <div className="zh-skeleton" style={{ width: "100%", margin: "12px 0" }} />
            <div className="zh-skeleton" style={{ width: "52%", margin: "12px 0" }} />
          </Card>
        </div>
      </section>

      <section className="zh-design-section" aria-labelledby="zh-fields-title">
        <h2 id="zh-fields-title">Inputs and focus treatment</h2>
        <Card>
          <div className="zh-preview-grid">
            <label>Job title<input aria-label="Job title example" placeholder="e.g. Electrician" readOnly /></label>
            <label>Location<select aria-label="Location example" defaultValue="" disabled><option value="">Choose a market</option></select></label>
          </div>
          <p>Inputs are 48px high, have visible labels, and use a teal focus ring when keyboard users navigate the live interface.</p>
        </Card>
      </section>
    </div>
  );
}
