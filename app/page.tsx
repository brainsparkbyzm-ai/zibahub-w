import { DatabaseNotice } from "@/components/ui/States";
import { load } from "@/lib/safe";
import { homeData } from "@/services/content";
import { pageMeta } from "@/lib/seo";
import { HomeSections } from "@/features/home/HomeSections";

export const metadata = pageMeta({
  title: "Skilled Trades Jobs, Apprenticeships & Careers",
  description: "Find skilled-trade jobs, apprenticeships, salary information, training, career guides and trade tools across the USA, UK, Canada, Germany, France, Australia and New Zealand.",
  path: "/",
});

export default async function HomePage() {
  const result = await load(homeData);
  return (
    <>
      <HomeSections data={result.ok ? result.data : undefined} />
      {!result.ok ? <div className="zh-home-database-notice"><DatabaseNotice /></div> : null}
    </>
  );
}
