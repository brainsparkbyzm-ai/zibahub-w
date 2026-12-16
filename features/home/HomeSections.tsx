import Image from "next/image";
import Link from "next/link";
import { NewsletterForm } from "@/features/home/NewsletterForm";
import { homeData } from "@/services/content";
import { money, salaryRange, titleCaseEnum, formatDate } from "@/lib/format";

type HomeData = Awaited<ReturnType<typeof homeData>>;
type HomeJob = HomeData["jobs"][number];
type HomeProduct = HomeData["products"][number];
type SalaryBand = HomeData["salaryBands"][number];

const markets = [
  { name: "United States", label: "USA", flag: "🇺🇸", href: "/jobs-in-usa" },
  { name: "United Kingdom", label: "UK", flag: "🇬🇧", href: "/jobs-in-uk" },
  { name: "Canada", label: "Canada", flag: "🇨🇦", href: "/jobs-in-canada" },
  { name: "Germany", label: "Germany", flag: "🇩🇪", href: "/jobs-in-germany" },
  { name: "France", label: "France", flag: "🇫🇷", href: "/jobs-in-france" },
] as const;

const faqs = [
  {
    question: "How do I apply for a job?",
    answer: "Open a job listing, review the employer, location, pay information and requirements, then use the application method shown on that listing. Some employers accept applications on ZibaHub; others link to their own application page.",
  },
  {
    question: "Are jobs on ZibaHub free to browse?",
    answer: "You can browse public job listings without creating an account. Some features, such as saving jobs and managing alerts or applications, require you to sign in.",
  },
  {
    question: "Can employers post jobs?",
    answer: "Employers can create an account, set up a company profile and submit job posts. Listings may be reviewed before publication, and available paid options are shown on the employer pricing page.",
  },
  {
    question: "Where do salary figures come from?",
    answer: "Salary bands are shown only when a non-sample dataset is published. Each band includes its currency, experience level and source note. Advertised pay on an individual job is supplied with that listing.",
  },
  {
    question: "Does ZibaHub sell tools or provide training?",
    answer: "ZibaHub provides directories and links to third-party tools, workwear and training resources. Product purchases and course enrolments are handled by the relevant provider or merchant.",
  },
];

export function HomeSections({ data }: { data?: HomeData }) {
  const highlights = data?.highlights;
  const liveJobCount = highlights?.jobs ?? 0;
  const salaryBands = data?.salaryBands ?? [];
  const products = data?.products ?? [];
  const apprenticeships = data?.apprenticeships ?? [];
  const courses = data?.courses ?? [];
  const guides = data?.guides ?? [];
  const trades = data?.trades ?? [];
  const cities = data?.cities ?? [];
  const featuredEmployers = data?.featuredEmployers ?? [];
  const tradeJobCounts = new Map((data?.tradeJobCounts ?? []).map((item) => [item.tradeId, item.jobs]));
  const featuredTrades = [...trades]
    .sort((a, b) => (tradeJobCounts.get(b.id) ?? 0) - (tradeJobCounts.get(a.id) ?? 0))
    .slice(0, 6);

  return (
    <div className="zh-home-v2">
      <section className="zh-v2-hero">
        <div className="zh-v2-hero-copy">
          <span className="zh-v2-eyebrow"><i aria-hidden="true" /> Skilled trades · Careers · Opportunities</span>
          <h1>Find Skilled Trade Jobs <em>Near You</em></h1>
          <p>Discover real job opportunities, apprenticeships and career resources across seven supported markets.</p>
          <form className="zh-v2-search" action="/jobs" method="get">
            <label>
              <span>Job title or trade</span>
              <input type="search" name="q" placeholder="Electrician, plumber, welder…" />
            </label>
            <label>
              <span>City or location</span>
              <input type="search" name="city" placeholder="City, region or postcode" />
            </label>
            <button type="submit"><SearchIcon /> Search jobs</button>
          </form>
          <div className="zh-v2-popular">
            <span>Popular searches</span>
            {[
              { label: "Electrician London", trade: "Electrician", city: "London" },
              { label: "Plumber Texas", trade: "Plumber", city: "Texas" },
              { label: "Welder Toronto", trade: "Welder", city: "Toronto" },
            ].map((term) => (
              <Link href={"/jobs?q=" + encodeURIComponent(term.trade) + "&city=" + encodeURIComponent(term.city)} key={term.label}>{term.label}</Link>
            ))}
          </div>
          <div className="zh-v2-market-chips" aria-label="Browse supported job markets">
            {markets.map((market) => (
              <Link href={market.href} key={market.name}><span aria-hidden="true">{market.flag}</span>{market.label}</Link>
            ))}
          </div>
        </div>
        <div className="zh-v2-hero-visual">
          <Image
            src="/brand/hero-worker.jpg"
            alt="Skilled trades professional at a construction site"
            width={1100}
            height={900}
            priority
            sizes="(max-width: 900px) 100vw, 50vw"
          />
          <div className="zh-v2-live-card">
            <span className="zh-v2-live-icon"><BriefcaseIcon /></span>
            <span><strong>{liveJobCount > 0 ? liveJobCount.toLocaleString() + "+" : "Browse"}</strong><small>{liveJobCount > 0 ? "active jobs" : "live opportunities"}</small></span>
            <i aria-hidden="true" />
          </div>
          <div className="zh-v2-visual-caption"><span>Built for skilled careers</span><strong>Find your next opportunity.</strong></div>
        </div>
      </section>

      <section className="zh-v2-stats" aria-label="Live ZibaHub directory statistics">
        {highlights && highlights.jobs > 0 ? <Stat icon={<BriefcaseIcon />} value={highlights.jobs.toLocaleString()} label="Live jobs" /> : null}
        {highlights && highlights.employers > 0 ? <Stat icon={<PeopleIcon />} value={highlights.employers.toLocaleString()} label="Published employers" /> : null}
        {highlights && highlights.trades > 0 ? <Stat icon={<ToolsIcon />} value={highlights.trades.toLocaleString()} label="Published trades" /> : null}
        {highlights && highlights.training > 0 ? <Stat icon={<CapIcon />} value={highlights.training.toLocaleString()} label="Training options" /> : null}
        {!highlights || (highlights.jobs === 0 && highlights.employers === 0 && highlights.trades === 0 && highlights.training === 0) ? <div className="zh-v2-stats-fallback"><strong>One place for skilled careers</strong><span>Browse jobs, training, salary context and trade resources.</span></div> : null}
      </section>

      {featuredEmployers.length > 0 ? (
        <section className="zh-v2-employer-logos" aria-label="Published employers on ZibaHub">
          <span>EMPLOYERS ON ZIBAHUB</span>
          <div>
            {featuredEmployers.map((employer) => (
              <Link href={"/employers/" + employer.slug} key={employer.id} aria-label={employer.name}>
                {safeImageUrl(employer.logoUrl) ? (
                  <Image src={employer.logoUrl as string} alt={employer.name} width={118} height={34} unoptimized />
                ) : (
                  <strong>{employer.name}</strong>
                )}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="zh-v2-section">
        <SectionHeading eyebrow="EXPLORE OPPORTUNITIES" title="Browse by Trade" description="Start with a trade that matches your skills and experience." href="/trades" linkLabel="View all trades" />
        {featuredTrades.length ? (
          <div className="zh-v2-trade-grid">
            {featuredTrades.map((trade, index) => (
              <Link className="zh-v2-trade-card" href={"/trades/" + trade.slug} key={trade.id}>
                <span className={"zh-v2-trade-icon zh-v2-trade-icon-" + (index % 6)}><TradeIcon name={trade.name} /></span>
                <strong>{trade.name}</strong>
                <small>{(tradeJobCounts.get(trade.id) ?? 0).toLocaleString()} {(tradeJobCounts.get(trade.id) ?? 0) === 1 ? "job" : "jobs"}</small>
                <span className="zh-v2-card-arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="zh-v2-empty"><span>No published trade categories are available right now.</span><Link href="/jobs">Browse jobs</Link></div>
        )}
      </section>

      <section className="zh-v2-section zh-v2-jobs-section">
        <div className="zh-v2-section-heading zh-v2-featured-heading">
          <div>
            <span>FRESH OPPORTUNITIES</span>
            <h2>Featured Jobs</h2>
            <p>Explore active listings with employer, location and pay details where supplied.</p>
          </div>
          <nav className="zh-v2-featured-tabs" aria-label="Browse job categories">
            <Link className="is-active" href="/jobs">Latest</Link>
            <Link href="/salaries">Highest Paid</Link>
            <Link href="/apprenticeships">Apprenticeships</Link>
          </nav>
        </div>
        {data?.jobs.length ? (
          <div className="zh-v2-job-grid">
            {data.jobs.slice(0, 3).map((job) => <FeaturedJob job={job} key={job.id} />)}
          </div>
        ) : (
          <div className="zh-v2-empty"><span>There are no active job listings to feature at the moment.</span><Link href="/jobs">Open job directory</Link></div>
        )}
      </section>

      <section className="zh-v2-section">
        <SectionHeading eyebrow="FIND WORK BY LOCATION" title="Jobs by City" description="City cards are ordered using active public vacancies in the job database." href="/jobs" linkLabel="Explore all jobs" />
        {cities.length ? (
          <div className="zh-v2-city-grid">
            {cities.slice(0, 6).map((city, index) => (
              <Link className={"zh-v2-city-card zh-v2-city-" + (index % 6)} href={"/jobs?city=" + encodeURIComponent(city.city) + "&country=" + encodeURIComponent(city.country)} key={city.city + city.country}>
                {cityPhoto(city.city) ? (
                  <span className="zh-v2-city-photo" aria-hidden="true">
                    <Image src={cityPhoto(city.city) as string} alt="" width={700} height={440} unoptimized />
                  </span>
                ) : (
                  <span className="zh-v2-city-skyline" aria-hidden="true"><CityIcon /></span>
                )}
                <span className="zh-v2-city-detail"><strong>{city.city}</strong><small>{city.country}</small><b>{city.jobs.toLocaleString()} active {city.jobs === 1 ? "job" : "jobs"}</b></span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="zh-v2-empty"><span>City-level job locations will appear here when active listings include a city.</span><Link href="/jobs">Browse by country</Link></div>
        )}
      </section>

      <SalaryExplorer bands={salaryBands} />

      <section className="zh-v2-career-banner">
        <div className="zh-v2-career-avatar"><Image src="/brand/job-electrician.webp" alt="" width={92} height={92} /></div>
        <div><span>FIND YOUR NEXT STEP</span><h2>Which trade suits you?</h2><p>Explore different skills and find a trade that matches your interests.</p></div>
        <Link href="/trades">Explore trades <span aria-hidden="true">→</span></Link>
        <div className="zh-v2-career-trades" aria-label="Popular trade paths">
          <Link href="/jobs?q=Electrician"><span><BoltIcon /></span>Electrician</Link>
          <Link href="/jobs?q=Plumber"><span><PipeIcon /></span>Plumber</Link>
          <Link href="/jobs?q=HVAC"><span><SnowIcon /></span>HVAC</Link>
        </div>
      </section>

      <section className="zh-v2-newsletter">
        <div><span className="zh-v2-eyebrow">STAY UP TO DATE</span><h2>Get Job Alerts</h2><p>Be the first to know about new jobs.</p></div>
        <NewsletterForm />
      </section>

      <section className="zh-v2-section zh-v2-learning-section">
        <SectionHeading eyebrow="EARN WHILE YOU LEARN" title="Earn while you learn" description="Explore published programmes and courses from listed providers." href="/apprenticeships" linkLabel="View apprenticeships" />
        {(apprenticeships.length > 0 || courses.length > 0) ? (
          <div className="zh-v2-learning-grid">
            {apprenticeships.slice(0, 3).map((item, index) => (
              <Link href={"/apprenticeships/" + item.slug} className="zh-v2-learning-card" key={item.id}>
                <span className="zh-v2-learning-photo">
                  <Image src={["/brand/job-electrician.webp", "/brand/guide-electrician.jpg", "/brand/guide-tools.jpg"][index]} alt="" width={180} height={150} />
                </span>
                <span className="zh-v2-learning-icon"><CapIcon /></span>
                <span className="zh-v2-learning-type">Apprenticeship · {item.paid ? "Paid" : "Pay not stated"}</span>
                <strong>{item.title}</strong>
                <small>{[item.providerName, item.city, item.country].filter(Boolean).join(" · ")}</small>
                {item.wageNote ? <b>{item.wageNote}</b> : null}
                <em>View programme →</em>
              </Link>
            ))}
            {courses.slice(0, Math.max(0, 3 - Math.min(apprenticeships.length, 3))).map((course) => (
              <Link href={"/training/" + course.slug} className="zh-v2-learning-card" key={course.id}>
                <span className="zh-v2-learning-photo"><Image src="/brand/guide-tools.jpg" alt="" width={180} height={150} /></span>
                <span className="zh-v2-learning-icon zh-v2-learning-icon-course"><BookIcon /></span>
                <span className="zh-v2-learning-type">Course · {course.delivery}</span>
                <strong>{course.title}</strong>
                <small>{[course.provider?.name, course.trade?.name, course.country].filter(Boolean).join(" · ")}</small>
                <b>{course.priceCents != null ? money(course.priceCents, course.currency) : "Price not listed"}</b>
                <em>View course →</em>
              </Link>
            ))}
          </div>
        ) : (
          <div className="zh-v2-learning-empty">
            <span className="zh-v2-learning-empty-icon"><CapIcon /></span>
            <div><strong>Apprenticeship and training listings are coming soon.</strong><p>Only published programmes and courses appear here. No sample providers, wages or course fees are shown.</p></div>
            <Link href="/apprenticeships">Explore the directory →</Link>
          </div>
        )}
      </section>

      <section className="zh-v2-how">
        <SectionHeading eyebrow="GET STARTED" title="How it works" description="Three simple steps to explore opportunities and take action." href="/guides" linkLabel="View all guides" />
        <div className="zh-v2-steps">
          <Step number="01" title="Search" description="Search by role, trade or location and refine the job results." icon={<SearchIcon />} />
          <Step number="02" title="Save" description="Keep your favourite jobs saved and come back to them later." icon={<HeartIcon />} />
          <Step number="03" title="Apply" description="Follow the application instructions on the listing and track your next steps." icon={<SendIcon />} />
        </div>
      </section>


      <section className="zh-v2-stories" aria-labelledby="zh-v2-stories-title">
        <div>
          <span className="zh-v2-eyebrow">COMMUNITY STORIES</span>
          <h2 id="zh-v2-stories-title">Testimonials</h2>
          <p>Real experiences from tradespeople will appear here when members choose to share them.</p>
        </div>
        <div className="zh-v2-stories-empty"><strong>Member stories are not published yet.</strong><span>We only feature feedback shared with permission. No placeholder names, photos or ratings are used.</span></div>
      </section>

      <section className="zh-v2-employer-cta">
        <div><span>FOR EMPLOYERS</span><h2>Hire skilled talent with confidence.</h2><p>Create a company profile, publish your openings and manage incoming applications from your hiring workspace.</p></div>
        <div className="zh-v2-employer-actions"><Link href="/employer/jobs/new">Post a job <span aria-hidden="true">→</span></Link><Link href="/for-employers">Explore employer plans</Link></div>
      </section>


      <div className="zh-v2-bottom-grid">
      <section className="zh-v2-section zh-v2-guides">
        <SectionHeading eyebrow="CAREER KNOW-HOW" title="Career Guides" description="Practical reading from the published ZibaHub guide library." href="/guides" linkLabel="View all guides" />
        {guides.length ? (
          <div className="zh-v2-guide-grid">
            {guides.slice(0, 3).map((guide) => (
              <Link href={"/guides/" + guide.slug} className="zh-v2-guide-card" key={guide.id}>
                <div className="zh-v2-guide-image"><Image src={guideImage(guide.category + " " + guide.title)} alt="" width={480} height={260} /></div>
                <span>{guide.category}</span>
                <strong>{guide.title}</strong>
                <p>{guide.excerpt}</p>
                <em>Read guide →</em>
              </Link>
            ))}
          </div>
        ) : (
          <div className="zh-v2-empty"><span>New guides will appear here after publication.</span><Link href="/guides">Visit guides</Link></div>
        )}
      </section>

      <section className="zh-v2-faq">
        <SectionHeading eyebrow="HELP & ANSWERS" title="FAQ" description="A few useful details about using ZibaHub." href="/help" linkLabel="Visit help centre" />
        <div className="zh-v2-faq-list">
          {faqs.map((faq) => (
            <details key={faq.question}>
              <summary>{faq.question}<span aria-hidden="true">+</span></summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>      </div>
      <section className="zh-v2-affiliate" aria-labelledby="zh-v2-affiliate-title">
        <div className="zh-v2-affiliate-heading">
          <div><span className="zh-v2-eyebrow">EQUIPMENT & CAREER RESOURCES</span><h2 id="zh-v2-affiliate-title">Tools & affiliate resources</h2><p>Explore trade tools, workwear and equipment resources published in the ZibaHub directory.</p></div>
          <Link href="/tools">View all tools <span aria-hidden="true">→</span></Link>
        </div>
        {products.length ? (
          <div className="zh-v2-product-grid">
            {products.slice(0, 4).map((product) => <AffiliateCard product={product} key={product.id} />)}
          </div>
        ) : (
          <div className="zh-v2-affiliate-empty">
            <span className="zh-v2-product-placeholder"><ToolsIcon /></span>
            <div><strong>No affiliate products have been published yet.</strong><p>Only products reviewed and published by the ZibaHub team will appear here.</p></div>
            <Link href="/tools">Explore the tools directory</Link>
          </div>
        )}
        <p className="zh-v2-affiliate-disclosure">Affiliate disclosure: Some merchant links may earn ZibaHub a commission if you purchase through them. This does not change the price you pay. Product links are shown only when an administrator has configured a valid destination.</p>
      </section>


    </div>
  );
}

function SectionHeading({ eyebrow, title, description, href, linkLabel }: { eyebrow: string; title: string; description: string; href?: string; linkLabel?: string }) {
  return (
    <div className="zh-v2-section-heading">
      <div><span>{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>
      {href && linkLabel ? <Link href={href}>{linkLabel} <span aria-hidden="true">→</span></Link> : null}
    </div>
  );
}

function FeaturedJob({ job }: { job: HomeJob }) {
  const location = [job.city, job.region, job.country].filter(Boolean).join(", ");
  const employerName = job.externalCompanyName || job.company?.name || "Employer";
  const employerLogo = job.company?.logoUrl && safeImageUrl(job.company.logoUrl) ? job.company.logoUrl : null;
  const employerInitials = employerName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return (
    <article className="zh-v2-job-card">
      <div className="zh-v2-job-card-top">
        <span className="zh-v2-job-mark zh-v2-employer-mark">
          {employerLogo ? <Image src={employerLogo} alt={employerName} width={50} height={50} unoptimized /> : employerInitials}
        </span>
        <span className="zh-v2-job-date">Posted {formatDate(job.postedAt)}</span>
      </div>
      <div className="zh-v2-job-main">
        <span className="zh-v2-job-trade">{job.trade?.name || "Skilled trade"}</span>
        <h3><Link href={"/jobs/" + job.slug}>{job.title}</Link></h3>
        <p>{employerName}</p>
        {location ? <small><PinIcon />{location}</small> : null}
      </div>
      <div className="zh-v2-job-bottom">
        <strong>{salaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryType)}</strong>
        <div><span>{titleCaseEnum(job.employmentType)}</span><Link href={"/jobs/" + job.slug}>View & apply →</Link></div>
      </div>
    </article>
  );
}

function SalaryExplorer({ bands }: { bands: SalaryBand[] }) {
  const selected = bands[0];
  return (
    <section className="zh-v2-salary">
      <div className="zh-v2-salary-copy">
        <span className="zh-v2-eyebrow">PAY & MARKET DATA</span>
        <h2>Salary Explorer</h2>
        <p>Compare published salary bands by trade, country and experience. Every figure below comes from a saved dataset and includes its source note.</p>
        {bands.length ? (
          <form action="/salaries" method="get" className="zh-v2-salary-form">
            <label><span>Trade</span><select name="trade" defaultValue={selected.trade?.slug || ""}><option value="">All trades</option>{bands.map((band) => band.trade ? <option key={band.id} value={band.trade.slug}>{band.trade.name}</option> : null)}</select></label>
            <label><span>Country</span><select name="country" defaultValue={selected.country}><option value="">All countries</option>{Array.from(new Set(bands.map((band) => band.country))).map((country) => <option key={country}>{country}</option>)}</select></label>
            <label><span>Experience</span><select name="experience" defaultValue={selected.experience}><option value="">All levels</option>{Array.from(new Set(bands.map((band) => band.experience))).map((level) => <option key={level}>{level}</option>)}</select></label>
            <button type="submit">Compare salary bands</button>
          </form>
        ) : <div className="zh-v2-data-note">No non-sample salary bands have been published yet. Use the salary directory to see available information.</div>}
        <Link href="/salaries" className="zh-v2-text-link">Open salary directory →</Link>
      </div>
      {selected ? <SalaryBandCard band={selected} /> : (
        <div className="zh-v2-salary-empty"><span className="zh-v2-empty-chart"><ChartIcon /></span><strong>Salary information will appear here.</strong><p>Figures are shown only after a verified non-sample salary dataset is published.</p></div>
      )}
    </section>
  );
}

function SalaryBandCard({ band }: { band: SalaryBand }) {
  const max = Math.max(band.highCents, 1);
  const low = Math.min(100, Math.max(0, (band.lowCents / max) * 100));
  const mid = Math.min(100, Math.max(low, (band.midCents / max) * 100));
  const high = Math.min(100, Math.max(mid, (band.highCents / max) * 100));
  return (
    <article className="zh-v2-salary-card">
      <span className="zh-v2-salary-label">Published salary band</span>
      <h3>{band.trade?.name || "Skilled trade"} · {band.country}</h3>
      <p>{band.experience} experience · {titleCaseEnum(band.employmentType)}</p>
      <strong className="zh-v2-salary-mid">{money(band.midCents, band.currency)}<small> midpoint</small></strong>
      <div className="zh-v2-range-track" aria-label={"Salary range from " + money(band.lowCents, band.currency) + " to " + money(band.highCents, band.currency)}>
        <span style={{ left: low + "%", width: Math.max(2, high - low) + "%" }} />
        <i style={{ left: mid + "%" }} />
      </div>
      <div className="zh-v2-range-values"><span>Low <b>{money(band.lowCents, band.currency)}</b></span><span>High <b>{money(band.highCents, band.currency)}</b></span></div>
      <p className="zh-v2-source-note">Source: {band.sourceNote}</p>
      <Link href={"/salaries" + (band.trade?.slug ? "?trade=" + encodeURIComponent(band.trade.slug) : "")}>See salary context →</Link>
    </article>
  );
}

function AffiliateCard({ product }: { product: HomeProduct }) {
  const image = safeImageUrl(product.imageUrl) ? product.imageUrl : null;
  const configured = isSafeAffiliateLink(product.affiliateUrl);
  return (
    <article className="zh-v2-product-card">
      <Link href={"/tools/" + product.slug} className="zh-v2-product-visual" aria-label={"View " + product.name}>
        {image ? <Image src={image} alt="" width={320} height={220} unoptimized /> : <span className="zh-v2-product-placeholder"><ToolsIcon /></span>}
      </Link>
      <div className="zh-v2-product-content">
        <span>{product.category}</span>
        <h3><Link href={"/tools/" + product.slug}>{product.name}</Link></h3>
        {product.brand ? <small>{product.brand}</small> : null}
        {product.priceDisplay ? <strong>{product.priceDisplay}</strong> : <small>Check merchant for current price</small>}
        <Link className="zh-v2-product-cta" href={configured ? "/api/affiliate/go/" + product.slug : "/tools/" + product.slug}>
          {configured ? "View merchant offer →" : "View product details →"}
        </Link>
      </div>
    </article>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return <article className="zh-v2-stat"><span>{icon}</span><div><strong>{value}</strong><small>{label}</small></div></article>;
}

function Step({ number, title, description, icon }: { number: string; title: string; description: string; icon: React.ReactNode }) {
  return <article className="zh-v2-step"><span className="zh-v2-step-number">{number}</span><span className="zh-v2-step-icon">{icon}</span><h3>{title}</h3><p>{description}</p></article>;
}

const cityPhotos: Record<string, string> = {
  // Free-to-use Unsplash photos, selected for the matching city landmark/skyline.
  london: "https://images.unsplash.com/photo-1772577123608-206ca2173c51?auto=format&fit=crop&w=900&q=78",
  manchester: "https://images.unsplash.com/photo-1724135869739-6055627ba5df?auto=format&fit=crop&w=900&q=78",
  toronto: "https://images.unsplash.com/photo-1741363703953-a772ef9a5607?auto=format&fit=crop&w=900&q=78",
  houston: "https://images.unsplash.com/photo-1749215695604-4d98a9338dec?auto=format&fit=crop&w=900&q=78",
  berlin: "https://images.unsplash.com/photo-1775045309134-7525be4e2f2d?auto=format&fit=crop&w=900&q=78",
  paris: "https://images.unsplash.com/photo-1681407978451-7244b4497283?auto=format&fit=crop&w=900&q=78",
};

function cityPhoto(city: string): string | null {
  return cityPhotos[city.trim().toLowerCase()] || null;
}

function guideImage(text: string) {
  const value = text.toLowerCase();
  if (value.includes("electric") || value.includes("electrical")) return "/brand/guide-electrician.jpg";
  if (value.includes("tool") || value.includes("weld") || value.includes("carpentry")) return "/brand/guide-tools.jpg";
  return "/brand/guide-resume.jpg";
}

function isSafeAffiliateLink(value: string | null): boolean {
  if (!value) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function safeImageUrl(value: string | null): value is string {
  if (!value) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function TradeIcon({ name }: { name: string }) {
  const value = name.toLowerCase();
  if (value.includes("electric") || value.includes("electrical")) return <BoltIcon />;
  if (value.includes("plumb") || value.includes("pipe")) return <PipeIcon />;
  if (value.includes("hvac") || value.includes("heating") || value.includes("cool")) return <SnowIcon />;
  if (value.includes("weld") || value.includes("fabricat")) return <WeldIcon />;
  if (value.includes("carpent") || value.includes("wood")) return <HammerIcon />;
  return <ToolsIcon />;
}

function SearchIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>; }
function BriefcaseIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" /></svg>; }
function PeopleIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.4" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5S14 16 14.6 19M14 15c2.8-.8 5.6.7 6.1 4" /></svg>; }
function ToolsIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M14 6a4 4 0 0 0 5 5l-8.4 8.4a2 2 0 0 1-2.8-2.8L16.2 8A4 4 0 0 0 14 6Z" /><path d="m5 5 4 4M4 9l5-5" /></svg>; }
function CapIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m2 9 10-5 10 5-10 5L2 9Z" /><path d="M6 11v5c4 3 8 3 12 0v-5M22 9v6" /></svg>; }
function PinIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>; }
function CityIcon() { return <svg viewBox="0 0 120 58" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M4 54V25h15v29M22 54V12h17v42M43 54V32h13v22M61 54V6h18v48M83 54V22h14v32M101 54V16h15v38M0 54h120" /><path d="M27 19h3m-3 7h3m-3 7h3m38-39v7m8 0v7M66 28h8m-8 7h8m-8 7h8m30-20h5m-5 7h5m-5 7h5" /></svg>; }
function BoltIcon() { return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.2 1 4 13h6l-.8 10L20 9h-6l-.8-8Z" /></svg>; }
function PipeIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 5v8a4 4 0 0 0 4 4h9a3 3 0 0 0 3-3V9" /><path d="M2 5h4m12 4h4M8 17v3" /></svg>; }
function SnowIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 2v20M4 6l16 12M20 6 4 18M8 2l4 4 4-4M8 22l4-4 4 4M2 10l5-1-1-5M22 10l-5-1 1-5" /></svg>; }
function WeldIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m4 19 6-9 4 5 6-10M3 21h18" /><path d="M12 4v4m-3-2h6" /></svg>; }
function HammerIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 4 6 6-4 1-7 7-3-3 7-7 1-4Z" /><path d="m4 18 3 3" /></svg>; }
function BookIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 0-4 4V4Z" /><path d="M4 4a4 4 0 0 0-4 4v12" /></svg>; }
function HeartIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M20.8 8.8c0 5.3-8.8 11.2-8.8 11.2S3.2 14.1 3.2 8.8A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.8 2.6Z" /></svg>; }
function SendIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4 20-7Z" /><path d="M22 2 11 13" /></svg>; }
function ChartIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 20V4m0 16h18M7 16v-5m5 5V7m5 9v-8" /></svg>; }
