import assert from "node:assert/strict";
import test from "node:test";
import {parseYubHubPublicCountryFeed,type YubHubPublicFeedMarket} from "../lib/yubhub-public-feed";
const market:YubHubPublicFeedMarket={country:"Canada",code:"CA",slug:"canada",currency:"CAD"};
function fixture(overrides:Record<string,unknown>={}):Record<string,unknown>{return{
 version:"0.1","x-facet":{type:"country",slug:"canada",display:"Canada",count:1},"x-feed-size-limit":100,"x-feed-notice":"At most 100 jobs.",
 "x-rights":'Free to redistribute with attribution: "Data by YubHub (https://yubhub.co)"',
 jobs:[{"@context":"https://schema.org","@type":"JobPosting",identifier:{"@type":"PropertyValue",name:"YubHub",value:"job_123"},
 title:"Electrician Apprentice",description:"<p>Work with a qualified electrical team on commercial and industrial installations. Complete electrical maintenance, inspect wiring systems, support apprentices and safely deliver projects to local building standards.</p>",
 url:"https://careers.example.com/jobs/electrician-apprentice",directApply:true,"x-apply-url":"https://careers.example.com/jobs/electrician-apprentice",
 hiringOrganization:{"@type":"Organization",name:"Example Electrical Ltd"},"x-work-arrangement":"onsite","x-experience-level":"entry","x-job-type":"apprenticeship",
 "x-salary-range":"C$25 - C$32 per hour","x-skills-required":["Electrical safety","Wiring"],"x-skills-preferred":["Commercial installations"],
 "x-benefits":["paid_leave"],"x-licences":["Driving licence"],"x-work-authorisation-text":"Must be legally entitled to work in Canada.",
 datePosted:"2026-12-18T12:00:00.000Z",jobLocation:{"@type":"Place",address:{"@type":"PostalAddress",addressLocality:"Toronto",addressRegion:"ON",addressCountry:"CA"}},
 employmentType:"FULL_TIME",occupationalCategory:"Electrical",baseSalary:{"@type":"MonetaryAmount",currency:"CAD",value:{"@type":"QuantitativeValue",minValue:25,maxValue:32,unitText:"HOUR"}},...overrides}
]}}
test("parses licensed country feed into employer-linked job records",()=>{const p=parseYubHubPublicCountryFeed(fixture(),market,new Date("2026-12-21T00:00:00.000Z"));assert.equal(p.authorized,true);assert.equal(p.rawCount,1);assert.equal(p.rejected,0);assert.equal(p.jobs.length,1);assert.equal(p.jobs[0].id,"job_123");assert.equal(p.jobs[0].company,"Example Electrical Ltd");assert.equal(p.jobs[0].city,"Toronto");assert.equal(p.jobs[0].region,"ON");assert.equal(p.jobs[0].salaryMin,25);assert.equal(p.jobs[0].salaryMax,32);assert.equal(p.jobs[0].salaryCurrency,"CAD");assert.deepEqual(p.jobs[0].skills,["Electrical safety","Wiring","Commercial installations"]);});
test("rejects feeds without explicit redistribution attribution",()=>{const p=fixture();p["x-rights"]="Public data; no redistribution terms stated";const r=parseYubHubPublicCountryFeed(p,market);assert.equal(r.authorized,false);assert.equal(r.jobs.length,0)});
test("rejects listings whose direct application URL differs",()=>{const r=parseYubHubPublicCountryFeed(fixture({"x-apply-url":"https://other.example.com/apply"}),market);assert.equal(r.authorized,true);assert.equal(r.jobs.length,0);assert.equal(r.rejected,1)});
test("rejects another market feed and cross-market jobs",()=>{const f=fixture();f["x-facet"]={type:"country",slug:"germany"};assert.equal(parseYubHubPublicCountryFeed(f,market).authorized,false);const wrong=fixture(),rows=wrong.jobs as Array<Record<string,unknown>>,job=rows[0],loc=job.jobLocation as Record<string,unknown>,addr=loc.address as Record<string,unknown>;job.jobLocation={...loc,address:{...addr,addressCountry:"US"}};const r=parseYubHubPublicCountryFeed(wrong,market);assert.equal(r.jobs.length,0);assert.equal(r.rejected,1)});
test("rejects oversized feed limit and malformed job rows",()=>{const big=fixture();big["x-feed-size-limit"]=500;assert.equal(parseYubHubPublicCountryFeed(big,market).authorized,false);const malformed=fixture();malformed.jobs=[{}];const r=parseYubHubPublicCountryFeed(malformed,market);assert.equal(r.authorized,true);assert.equal(r.jobs.length,0);assert.equal(r.rejected,1)});
