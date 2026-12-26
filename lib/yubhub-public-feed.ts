export type YubHubPublicFeedMarket={country:string;code:string;slug:string;currency:string};
export type YubHubPublicFeedJob={
 id:string;title:string;company:string;location:string;sourceUrl:string;description:string;postedAt:string;
 expiresAt:string|null;salaryRange:string|null;salaryMin:number|null;salaryMax:number|null;salaryCurrency:string|null;
 salaryPeriod:string|null;workArrangement:string|null;experienceLevel:string|null;category:string|null;
 jobType:string|null;skills:string[];city:string|null;region:string|null;benefits:unknown;licences:unknown;
 visaSponsorshipText:string|null;workAuthorisationText:string|null;
};
export type ParsedYubHubPublicCountryFeed={authorized:boolean;jobs:YubHubPublicFeedJob[];rawCount:number;rejected:number;notice:string|null;error?:string};
type R=Record<string,unknown>;
function record(v:unknown):R|null{return v&&typeof v==="object"&&!Array.isArray(v)?v as R:null}
function text(v:unknown,n=5000):string|null{if(typeof v!=="string")return null;const s=v.trim();return s?s.slice(0,n):null}
function https(v:unknown):string|null{if(typeof v!=="string"||v.length>2048)return null;try{const u=new URL(v);if(u.protocol!=="https:"||!u.hostname||u.username||u.password||u.port)return null;return u.toString()}catch{return null}}
function number(v:unknown):number|null{if(typeof v!=="number"&&typeof v!=="string")return null;const n=Number(v);return Number.isFinite(n)&&n>=0?n:null}
function strings(v:unknown):string[]{return Array.isArray(v)?v.filter((x):x is string=>typeof x==="string").map(x=>x.trim().slice(0,120)).filter(Boolean).slice(0,40):[]}
function first(v:unknown):unknown{return Array.isArray(v)?v[0]:v}
function sameCountry(v:unknown,m:YubHubPublicFeedMarket):boolean{if(v===undefined||v===null||v==="")return true;const r=record(v);const c=(typeof v==="string"?v:text(r?.name))?.trim().toLowerCase();return c===m.code.toLowerCase()||c===m.country.toLowerCase()}
/** Accept only YubHub's explicitly redistributable country feed with attribution. */
export function parseYubHubPublicCountryFeed(payload:unknown,market:YubHubPublicFeedMarket,now=new Date()):ParsedYubHubPublicCountryFeed{
 const root=record(payload);if(!root)return{authorized:false,jobs:[],rawCount:0,rejected:0,notice:null,error:"Invalid feed payload."};
 const rights=text(root["x-rights"],1000)||"",facet=record(root["x-facet"]),notice=text(root["x-feed-notice"],1000),limit=number(root["x-feed-size-limit"]),rows=Array.isArray(root.jobs)?root.jobs:[];
 if(!rights.toLowerCase().includes("free to redistribute with attribution")||!rights.toLowerCase().includes("data by yubhub")||facet?.type!=="country"||facet.slug!==market.slug||!Number.isInteger(limit)||limit===null||limit<1||limit>100||rows.length>limit)
  return{authorized:false,jobs:[],rawCount:rows.length,rejected:rows.length,notice,error:"Feed rights, country identity or documented size limit did not validate."};
 const jobs:YubHubPublicFeedJob[]=[];let rejected=0;
 for(const raw of rows){
  const row=record(raw),identifier=record(row?.identifier),employer=record(row?.hiringOrganization),location=record(first(row?.jobLocation)),address=record(location?.address),salary=record(row?.baseSalary),sv=record(salary?.value);
  const id=text(identifier?.value,160),title=text(row?.title,160),company=text(employer?.name,180),url=https(row?.url),apply=https(row?.["x-apply-url"]),description=text(row?.description,20000),posted=text(row?.datePosted,80),postedMs=posted?new Date(posted).getTime():Number.NaN;
  if(row?.["@type"]!=="JobPosting"||!id||!title||!company||!url||!apply||url!==apply||row?.directApply!==true||!description||description.replace(/<[^>]*>/g," ").trim().length<120||!posted||Number.isNaN(postedMs)||postedMs>now.getTime()+86400000||!sameCountry(address?.addressCountry,market)){rejected++;continue;}
  const city=text(address?.addressLocality,120),region=text(address?.addressRegion,120),req=strings(row?.["x-skills-required"]),pref=strings(row?.["x-skills-preferred"]),listed=typeof row?.skills==="string"?row.skills.split(",").map(x=>x.trim()).filter(Boolean):strings(row?.skills);
  const skills=[...req,...pref,...listed].map(x=>x.slice(0,120)).filter((x,i,a)=>a.indexOf(x)===i).slice(0,40);
  jobs.push({
   id,title,company,location:[city,region,market.country].filter(Boolean).join(", ")||market.country,sourceUrl:url,description,postedAt:new Date(postedMs).toISOString(),
   expiresAt:text(row?.validThrough,80),salaryRange:text(row?.["x-salary-range"],300),salaryMin:number(sv?.minValue),salaryMax:number(sv?.maxValue),
   salaryCurrency:text(salary?.currency,3)?.toUpperCase()||null,salaryPeriod:text(sv?.unitText,40),
   workArrangement:text(row?.["x-work-arrangement"],80),experienceLevel:text(row?.["x-experience-level"],80),
   category:text(row?.occupationalCategory,120),jobType:text(row?.["x-job-type"],80)||text(row?.employmentType,80),skills,city,region,
   benefits:row?.["x-benefits"]??null,licences:row?.["x-licences"]??null,
   visaSponsorshipText:text(row?.["x-visa-sponsorship-text"],1000),workAuthorisationText:text(row?.["x-work-authorisation-text"],1000)
  });
 }
 return{authorized:true,jobs,rawCount:rows.length,rejected,notice};
}
