/*
Standing production procedure from edition 2026-12-21. Read after DEC17, DELIVERY_CUTOVER and recovery/video-policy.md. Keep protected checks, leases, scopes, dates and budgets. No new schedules, paid work, or direct reader edits.
Run node dec21-preflight.mjs YYYY-MM-DD prior.json [review.json] locally on the previous FINAL site/data/watchlist.json pinned by reader-live active.json history. Verify edition. If runtime unavailable use the same checks manually and log that. Read fresh from operations-reports. Primary or resuming owner: run again before selection with local review.json {day,leads:[{id,url,date,family,closest,delta,disposition,outside}],players:[{route,family,slot,eligible,native,reserve,nonNews,failure}]}. Use distinct event IDs, normalized publisher families and player routes by host + player type. Use ISO dates, general/agent slots, boolean flags, failure zero/login/153 or null. Act on output and record unresolved gaps. Keep this working input outside signed artifacts. Include results in existing dated supplemental evidence and AAR, never modify signed schemas.

17:00 CT Top 10: start BOTH lanes early, alongside ranking. Supply evidence only in existing dated supplement, independent of ten ranks. For video, find original pages with public native MP4 or publisher players across independent hosts first, including one general and one accessible agent program and two independent non-news alternates. Keep policy sweep, dates, full review, provenance and rolling limits. Include exact player links, not just YouTube IDs. TheCircle.ai and Nerra are discovery examples, never default repeats. For Watchlist, search outside the prior topic list and headline winners. Cover the two rotating lanes below plus cross-domain field trials, public datasets and independent evaluations. Hand off dated primary links and closest existing topic or gap, including rejected leads. No editorial selection.

Primary or authorized recovery at START: read the supplement and previous seven days of media outcomes. If absent or thin do the missing searches immediately. Test two independent native routes before other player retries. A real attempt stuck at zero, login wall or 153 retires that route for this cycle absent changed evidence. Switch immediately, record the failure and retain unaffected candidates. Do not spend a checkpoint waiting. At first five-minute checkpoint report hosts tested, failed routes, two slots and reserves, outstanding review gaps. Use existing six substantive reviews and three distinct publisher protected request as soon as eligible, with archive, news, eligibility and exact duration checks. Only protected, signed-out advancing playback qualifies. On failure replace failed slot and re-probe under existing rules. Never count discovery, readyState, signed-in or cached results as proof. Preserve original general/agent requirements. Resume from recorded failures.

Before locking selection compare all active and archived identities including aliases. Review the rotation below alongside fresh discovery. Record at least eight distinct leads across five independent source families including four outside existing clusters as a research target. Each needs canonical primary URL, original date, family, closest topic, evidence delta and disposition. Seek contrary and independent evidence. Separate new mechanisms, users or measured outcomes from product renames. Apply existing six criteria and freshness, no 85 floor. Preserve prior scores and history when unchanged. For zero new after three editions or incomplete coverage, do one additional pass BEFORE selection through two unused source families outside the dominant beat, recording best rejects and missing evidence. Separate incomplete discovery from genuine zero. Never force a new item. Keep the existing bundle schema and all qualifying changes. Check final rendered New / Updated / Carried / Dropped against sealed IDs and prior data. Monitor: flag missing research and repeated failed routes to eligible recovery before seal, never re-open a sealed edition for diagnostics. Track both incidents daily, including new-topic drought days, top rejects, retry outcomes, reserve gaps, manual intervention and live checks. AAR never blocks release.

Dec 21 only: examine continuous speech translation stalls (https://arxiv.org/abs/2612.26159, Dec 16, developer benchmark, compare with full-duplex interaction) and randomized real-user agent comparisons (https://arxiv.org/abs/2612.27331, Dec 16, check overlap with professional benchmarks). Recheck dates, prior use, eligibility and independent evidence. Leads only.
*/
import fs from 'node:fs';
const [day,file,review]=process.argv.slice(2);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const prior=read(file), ms=86400000, n=Date.parse(day)/ms;
const iso=d=>new Date(d*ms).toISOString().slice(0,10);
if(iso(n)!==day||prior.edition_date!==iso(n-1)||!prior.topics?.length)throw Error('Check prior final edition');
const active=prior.topics.filter(x=>x.status!=='archived').sort((a,b)=>a.updated_at.localeCompare(b.updated_at)||a.name.localeCompare(b.name));
if(!active.length)throw Error('Missing active topics');
const last=prior.topics.map(x=>x.first_detected.slice(0,10)).sort().at(-1);
const drought=n-1-Date.parse(last)/ms;
if(!Number.isFinite(drought)||drought<0)throw Error('Check first detection dates');
const lanes=['translation and accessibility','education and learning outcomes','industrial inspection and robotics','energy and infrastructure','public services and local government','scientific instruments','creative production','workplace field studies'];
const plan={day,active:active.length,last,drought,review:[],lanes:[lanes[n%8],lanes[(n+3)%8]],actions:[]};
for(let i=0;i<Math.min(active.length,8);i++)plan.review.push(active[(8*n+i)%active.length].name);
if(drought>=3)plan.actions.push('Expand to two unused source families if no qualified new topic');
if(review){
 const r=read(review);
 if(r.day!==day)throw Error('Wrong review edition');
 const leads=(r.leads||[]).filter(x=>x.family&&x.closest&&x.delta&&x.disposition&&/^https:\/\//.test(x.url)&&Date.parse(x.date)<=n*ms&&x.id);
 const count=a=>new Set(a).size;
 if(count(leads.map(x=>x.id))<8||count(leads.map(x=>x.family))<5||count(leads.filter(x=>x.outside===true).map(x=>x.id))<4)plan.actions.push('Incomplete discovery: broaden and record gaps');
 const blocked=new Set((r.players||[]).filter(p=>['zero','login','153'].includes(String(p.failure))).map(p=>p.route));
 plan.retire=[...blocked];
 const options=(r.players||[]).filter(p=>p.route&&!blocked.has(p.route)&&p.family&&p.eligible===true&&p.native===true);
 if(count(options.map(x=>x.route))<2||!['general','agent'].every(s=>options.some(p=>!p.reserve&&p.slot===s)))plan.actions.push('Find independent native routes for both slots');
 if(count(options.filter(p=>p.reserve&&p.nonNews&&!options.some(q=>!q.reserve&&q.family===p.family)).map(p=>p.family))<2)plan.actions.push('Replenish non-news reserves');
}
plan.scope='Discovery only. Never a release receipt.';
console.log(JSON.stringify(plan,null,2));
