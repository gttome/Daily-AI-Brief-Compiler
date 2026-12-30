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

// Dec 23. Untrusted discovery data only. No network requests to parsed links.
function parseFeed(xml,family){
 const result=[];
 for(const part of xml.split(/<item(?:\s[^>]*)?>/i).slice(1,31)){
  const body=part.split('</item>')[0];
  const tag=k=>(body.split('<'+k+'>')[1]||'').split('</'+k+'>')[0].replace(/^<!\[CDATA\[|\]\]>$/g,'').trim();
  const ts=Date.parse(tag('pubDate').replace(/<!\[CDATA\[|\]\]>/g,''));
  if(!Number.isFinite(ts))continue;
  const source_url=tag('link'),title=tag('title').replaceAll('&apos;',"'").replaceAll('&amp;','&').slice(0,250);
  const urls=[...body.matchAll(/https:\/\/[^\s"'<>\\?#]+\.mp4(?=["'<\s?])/gi)].map(m=>m[0]);
  if(family==='NVIDIA' && /\/uploads\/\d{4}\/\d{2}\//.test(body)){
   // Old uploads on updated articles require independent original dating.
   for(let i=urls.length-1;i>=0;i--)if(urls[i].includes('/uploads/')&&!urls[i].includes('/uploads/'+new Date(ts).toISOString().slice(0,7).replace('-','/')+'/'))urls.splice(i,1);
  }
  if(family==='Nerra Network'){
   const episode=body.match(/\/models_agents_beginners\/(MAB_Ep\d+_\d{8})\.mp3/);
   if(episode)urls.push('https://audio.nerranetwork.com/video/models_agents_beginners/'+episode[1]+'.mp4');
  }
  // A feed item may point to a complete native replay without an enclosure.
  if(!urls.length && /video|replay|summit|watch|demo|webinar|episode/i.test(body) && source_url)urls.push(source_url);
  if(!urls.length && ['OpenAI','Nerra Network'].includes(family))urls.push(source_url);
  for(const url of new Set(urls))result.push({family,title,url,source_url,original_date:new Date(ts).toISOString().slice(0,10),basis:url===source_url?'Publisher page only. Inspect the native player and original program.':family==='Nerra Network'?'Episode ID inferred from audio. Verify public video, transcript and date.':'feed date only'});
 }
 return result;
}
function rotate(day,rows,excluded=[],older=false){
 const seen=new Set(excluded),groups=new Map();
 const safe=s=>URL.canParse(s)&&typeof s==='string'&&/^https:\/\/[a-z0-9.-]+\/[^\s<>]*$/i.test(s);
 const leads=[];
 for(const r of rows){
  const age=(Date.parse(day)-Date.parse(r.original_date))/86400000;
  if(!(older ? age>7 && age<=30 && (r.minutes==null || r.minutes<=10) : age>=0&&age<=7)||!r.family||!safe(r.url)||!safe(r.source_url)||!r.title)continue;
  if(r.minutes!=null&&!(r.minutes>=3&&r.minutes<=20))continue;
  if(/\/previews\/|short\d*\.mp4/i.test(r.url))continue;
  leads.push({...r,age});
 }
 for(const r of leads.sort((a,b)=>a.age-b.age)){
  if(seen.has(r.url)||seen.has(r.source_url))continue;
  seen.add(r.url);
  const host=r.url.split('/')[2].toLowerCase();
  const key=host==='thecircle.ai'?'thecircle.ai':host.endsWith('.nerranetwork.com')||host==='nerranetwork.com'?'nerra network':r.family.trim().toLowerCase();
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(r);
 }
 const queue=[];
 for(const group of groups.values())group.sort((a,b)=>Number(/\bagents?\b/i.test(b.title))-Number(/\bagents?\b/i.test(a.title))||a.age-b.age);
 for(let i=0;i<Math.max(0,...Array.from(groups.values(),g=>g.length));i++)for(const group of groups.values())if(group[i])queue.push(group[i]);
 return {families:groups.size,queue,scope:'Unverified leads. No review or receipt credit. Resolve embedded players and original dates.'};
}

async function receiptAction(day,requestBytes,receipt,now){
 const {createHash}=await import('node:crypto');
 const hash=createHash('sha256').update(requestBytes).digest('hex');
 const request=JSON.parse(requestBytes);
 if(request.edition_date!==day||!Array.isArray(request.urls)||new Set(request.urls).size!==3||request.urls.length!==3)throw Error('invalid request');
 if(receipt.edition_date!==day||receipt.request_sha256!==hash)return {action:'RECONCILE',reason:'Receipt is not for this exact request. Inspect active workflow; no duplicate push.'};
 const checks=receipt.checks||[],keep=[],replace=[];
 for(const [i,url] of request.urls.entries()){
  const c=checks[i];
  if(!c||c.url!==url||c.index!==i+1)return {action:'RECONCILE',reason:'Missing or reordered player checks'};
  if(c.result==='SIGNED_OUT_FULL_EPISODE_PLAYBACK_PASS'&&c.signed_out===true&&c.playback_verified===true&&c.playback_end_seconds-c.playback_start_seconds>1.2&&Number.isFinite(c.observed_duration_seconds))keep.push({slot:i+1,url,seconds:c.observed_duration_seconds});
  else replace.push({slot:i+1,url,reason:c.error||c.result});
 }
 const age=now-Date.parse(receipt.checked_at);
 if(!Number.isFinite(age)||age<0||age>14400000)return {action:'REFRESH_EVIDENCE',reason:'Outside receipt window. Recheck original clock and protected evidence.'};
 if(receipt.archive_review?.result!=='CLEAR')return {action:'REVIEW_ARCHIVE',matches:receipt.archive_review?.programs?.filter(x=>x.matches?.length).map(x=>x.url)||[]};
 if(replace.length)return {action:'REPLACE_FAILED_ONLY',keep,replace,reason:'Use a reviewed distinct family immediately. Validate changed request and submit under lease.'};
 if(receipt.result!=='PASS'||checks.length!==3)return {action:'RECONCILE',reason:'Conflicting result'};
 return {action:'CONTINUE_EDITORIAL',keep,lockDeadlineUTC:new Date(Date.parse(receipt.checked_at)+14400000).toISOString(),reason:'No further discovery for these slots. Run authoritative verifyPresealReceipt with the final bundle.'};
}

// Discovery handoff only. Preserve exact review identities and expose missing work.
export async function currentVideoDraft(day,get,override=null){
 const repo='gttome/Daily-AI-Brief-Compiler';
 const readHead=async()=>{
   const ref=JSON.parse(await get('https://api.github.com/repos/'+repo+'/git/ref/heads/shadow/'+day));
   if(ref.ref!=='refs/heads/shadow/'+day||ref.object?.type!=='commit'||!/^[a-f0-9]{40}$/.test(ref.object.sha))throw Error('shadow reference');
   return ref.object.sha;
 };
 const head=await readHead();
 if(override&&override.head!==head)return {head,conflict:true};
 const path='https://raw.githubusercontent.com/'+repo+'/'+head+'/shadow-runs/'+day+'/editorial/';
 const json=async p=>{const x=JSON.parse(await get(path+p+'.json'));if(x.edition_date!==day)throw Error('date');return x};
 const [draft,monitor,request,receipt]=await Promise.allSettled([json('primary-research-draft'),json('monitor-recovery-review'),get(path+'preseal-video-request.json'),json('preseal-video-receipt')]);
 if(await readHead()!==head)throw Error('Head moved');
 const result={head,draft:draft.value,monitor:monitor.value};
 if(request.value&&receipt.value)result.pair={head,request:request.value,receipt:receipt.value};
 return result;
}
export function resumeReviews(day,snapshot,input){
 const prior=(input.requests||[]).flatMap(r=>(r.video_prequalification?.candidates||[]).filter(c=>c.content_reviewed===true&&c.review_method&&c.checked_at&&Date.parse(c.checked_at)>0).map(c=>({...c,reviewEdition:r.edition_date}))).sort((a,b)=>Date.parse(b.checked_at)-Date.parse(a.checked_at));
 const excluded=new Set([...(input.published||[]),...(input.exclude||[])]);
 const draft=snapshot.draft,monitor=snapshot.monitor;
 const rows=Array.isArray(draft?.video)&&draft.edition_date===day?draft.video:[];
 const candidates=[];
 for(const r of rows){
  if(!r||!r.publisher||typeof r.url!=='string'||!r.url.startsWith('https://')||excluded.has(r.url)||excluded.has(r.source))continue;
  const age=(Date.parse(day)-Date.parse(r.original_date))/86400000;
  if(!(age>=0&&age<=7)||!Number.isFinite(r.seconds)||r.seconds<180||r.seconds>1200)continue;
  const c=prior.find(p=>p.url===r.url&&p.original_date===r.original_date&&p.publisher===r.publisher&&(!r.source||r.source===p.source_url));
  const advancing=Array.isArray(r.progress)&&r.progress.length===2&&r.progress.every(Number.isFinite)&&r.progress[0]>=0&&r.progress[1]<=r.seconds&&r.progress[1]-r.progress[0]>1.2;
  candidates.push({url:r.url,publisher:r.publisher,date:r.original_date,seconds:r.seconds,observed:draft.observed_at,progress:r.progress,scope:r.scope,
    priorReview:c?{edition:c.reviewEdition,source:c.source_url,title:c.title,method:c.review_method,checked_at:c.checked_at}:null,
    next:!advancing?'Retire stalled route after real attempt. Check alternate host.':!c?'Review program content and original identity.':'Confirm identical program, original review and current eligibility. Submit when full pool is ready.',
    withinTenMinutes:r.seconds<=600,advancing,protectedPass:false});
 }
 const lead=monitor?.edition_date===day?monitor.video?.candidate:null;
 return {head:snapshot.head,joined:candidates.filter(c=>c.advancing&&c.priorReview).length,candidates,monitorLead:lead?.source&&!excluded.has(lead.source)?lead:null,scope:'Discovery only. No signed pass or content credit inferred. Verify against current head. No automatic submission.'};
}
async function discoverVideo(day,input,get){
 const feeds=[
  ['StarkMind','https://starkmind.ai/rss.xml'],
  ['TheCircle.ai','https://thecircle.ai/podcast/technology/feed.xml'],
  ['TheCircle.ai','https://thecircle.ai/podcast/ai-marketing/feed.xml'],
  ['NVIDIA','https://blogs.nvidia.com/feed/'],
  ['Microsoft Mechanics','https://microsoftmechanics.libsyn.com/rss'],
  ['OpenAI','https://openai.com/news/rss.xml'],
  ['Nerra Network','https://nerranetwork.com/models_agents_beginners_podcast.rss']
 ];
 const results=await Promise.allSettled(feeds.map(async ([family,u])=>parseFeed(await get(u),family)));
 const previous=(input.requests||[]).flatMap(j=>(j.video_prequalification?.candidates||[]).map(c=>({
  family:c.publisher,title:c.title,url:c.url,source_url:c.source_url,original_date:c.original_date,minutes:c.duration_minutes,basis:'prior request, recheck all evidence'
 })));
 const rows=results.flatMap(r=>r.status==='fulfilled'?r.value:[]);
 // Merge evidence across owners, but never transfer a pass or automatically submit.
 const published=new Set(input.published||[]);
 const sourceAliases=previous.filter(x=>published.has(x.url)).map(x=>x.source_url);
 const extra=(input.publisherLeads||[]).map(({family,title,url,source_url,original_date,minutes})=>({family,title,url,source_url,original_date,minutes,basis:'Publisher lead only. Independently verify identity, content and playback.'}));
 const output=rotate(day,[...extra,...rows,...previous],[...(input.exclude||[]),...published,...sourceAliases]);
 if(day>='2026-12-30'){
   output.educationalFallback=rotate(day,[...extra,...rows,...previous],[...(input.exclude||[]),...published,...sourceAliases],true);
   output.educationalFallback.scope='Discovery only after fresh pool exhaustion. Exclude news, repeats and non-educational material. Check original date, 3–10 min, publisher, full content, archive and fresh playback. Supply educational_fallback evidence per video-policy.md before probe and selection.';
 }
 const used=new Set(previous.filter(x=>published.has(x.url)).map(x=>x.family.toLowerCase()));
 const rank=x=>Number(used.has(x.family.toLowerCase()))*4+Number(x.basis.startsWith('Episode ID inferred'))*2+Number(x.minutes>10);
 const first=new Set();
 const order=new Map(output.queue.map(x=>{const k=x.family.trim().toLowerCase(),v=first.has(k)?10:0;first.add(k);return [x,v+rank(x)]}));
 output.queue.sort((a,b)=>order.get(a)-order.get(b));
 const byUrl=new Map();
 for(const item of [...(input.requests||[]).flatMap(j=>j.video_prequalification?.candidates||[]),...(input.reviews||[])]){
   if(!item?.content_reviewed||!item.public_player_checked||!Number.isFinite(Date.parse(item.checked_at))||!item.source_url||!item.review_method)continue;
   if(!byUrl.has(item.url)||Date.parse(byUrl.get(item.url).checked_at)<Date.parse(item.checked_at))byUrl.set(item.url,item);
 }
 output.reviewIndex=rotate(day,[...byUrl.values()].map(c=>({family:c.publisher,title:c.title,url:c.url,source_url:c.source_url,original_date:c.original_date,minutes:c.duration_minutes,reviewed:c.checked_at,basis:'Historical review only. Recheck date, availability, eligibility and archive. Never carry a pass.'})),[...(input.exclude||[]),...published,...sourceAliases]);
 output.reviewIndex.next='Join matching exact program transcripts and current player observations before starting fresh searches. Recheck each source. Use presealCandidates on the reviewed request; only the protected job can pass playback.';
 output.feeds=results.map((r,i)=>({url:feeds[i][1],parsed:r.status==='fulfilled'?r.value.length:null}));
 output.priorRequests=(input.requests||[]).length;
 output.next=output.priorRequests<7?'Load missing prior requests, exclude archive and failed URLs, then check one player per family first':'Check one per family first. Complete six substantive reviews and submit eligible three promptly.';
 return output;
}
try{
 const {execFile}=await import('node:child_process');
 const {promisify}=await import('node:util');
 const fetchText=async url=>(await promisify(execFile)('curl',['-q','--proto','=https','--max-time','12','--max-filesize','5000000','-fsS',url],{maxBuffer:5100000})).stdout;
 const input=fs.existsSync('video-input-'+day+'.json')?read('video-input-'+day+'.json'):{};
 if(!review){

  // Supply both exact blobs read at ONE current GitHub branch head to avoid a stale raw CDN pair.
  const pinned='video-pair-'+day+'.json';
  const snapshotCheck=currentVideoDraft(day,fetchText,fs.existsSync(pinned)?read(pinned):null).catch(()=>null);
  const receiptCheck=fs.existsSync(pinned)?(async()=>{
   const pair=read(pinned);
   if(!/^[0-9a-f]{40}$/.test(pair.head)||typeof pair.request!=='string'||!pair.receipt)throw Error('Incomplete pinned video evidence');
   return {...await receiptAction(day,pair.request,pair.receipt,Date.now()),head:pair.head};
  })().catch(()=>({action:'RECONCILE',reason:'Invalid pinned pair. Reload both files at current head.'})):snapshotCheck.then(async snap=>{
   if(!snap?.pair)return {action:'CHECK_BRANCH',reason:'Check current request, receipt and any active workflow at exact GitHub head. Never infer absence from raw cache.'};
   return {...await receiptAction(day,snap.pair.request,snap.pair.receipt,Date.now()),head:snap.head};
  }).catch(()=>({action:'RECONCILE',reason:'Check GitHub originals directly.'}));
  if(!input.requests?.length){
   const past=Array.from({length:7},(_,i)=>iso(n-1-i));
   const attempts=await Promise.allSettled(past.map(async date=>{
    const u='https://raw.githubusercontent.com/gttome/Daily-AI-Brief-Compiler/shadow/'+date+'/shadow-runs/'+date+'/editorial/preseal-video-request.json';
    const j=JSON.parse(await fetchText(u));
    if(j.edition_date!==date)throw Error('Wrong date');
    return j;
   }));
   input.requests=attempts.filter(x=>x.status==='fulfilled').map(x=>x.value);
  }
  if(!input.published){
   const bundles=await Promise.allSettled(Array.from({length:7},async(_,i)=>{
    const date=iso(n-1-i);
    const j=JSON.parse(await fetchText('https://raw.githubusercontent.com/gttome/Daily-AI-Brief-Compiler/shadow/'+date+'/shadow-runs/'+date+'/edition-bundle.json'));
    if(j.edition_date!==date||j.videos.length!==2)throw Error('Check edition');
    return j.videos.map(v=>v.url);
   }));
   input.published=bundles.flatMap(b=>b.status==='fulfilled'?b.value:[]);
  }
  input.exclude=[...new Set([...(input.exclude||[]),...input.published,'https://blogs.nvidia.com/wp-content/uploads/2026/10/zero-to-alpamayo-under-10MB.mp4'])];
  plan.videoDiscovery=await discoverVideo(day,input,fetchText);
  plan.videoRecovery=await receiptCheck;
  const snapshot=await snapshotCheck;
  if(snapshot?.conflict)plan.videoRecovery={action:'RECONCILE',reason:'Pinned head differs from remote. Reload at the current GitHub head.'};
  else if(snapshot)plan.videoDiscovery.resume=resumeReviews(day,snapshot,input);
  else plan.actions.push('Read primary and monitor drafts at exact shadow head. Resolve missing or inaccessible draft evidence manually.');
  plan.actions.push('Recheck exact GitHub head and protected receipt before acting. No raw cache alone authorizes a decision.');
  if(!plan.videoRecovery.head){
   plan.videoRecovery.verifyCurrentHead=true;
   plan.actions.push('Before any replacement or continuation, read both files at the current GitHub head. Raw CDN can return a matching but superseded pair. Supply video-pair-'+day+'.json with head, exact request string, receipt object and rerun.');
  }
  if(plan.videoRecovery.action==='CONTINUE_EDITORIAL'){
   plan.videoDiscovery.queue=[];
   plan.videoDiscovery.reviewIndex.queue=[];
   plan.videoDiscovery.next='Continue editorial work. Confirm lock window and exact receipt with protected validator.';
  }else if(plan.videoRecovery.action==='REPLACE_FAILED_ONLY'){
   const blocked=new Set([...plan.videoRecovery.keep,...plan.videoRecovery.replace].map(x=>x.url));
   const deniedHosts=new Set(plan.videoRecovery.replace.filter(x=>/HTTP 403/i.test(x.reason)).map(x=>new URL(x.url).hostname));
   const usable=x=>!blocked.has(x.url)&&!deniedHosts.has(new URL(x.url).hostname);
   for(const pool of [plan.videoDiscovery,plan.videoDiscovery.reviewIndex]){
    pool.queue=pool.queue.filter(usable);
    pool.families=new Set(pool.queue.map(x=>x.family.toLowerCase())).size;
   }
   plan.videoDiscovery.next='Keep passing slots. Review a different publisher for each failure. Never resubmit an unchanged request.';
  }
  plan.videoDiscovery.recentPublished=input.published.length;
  if(input.published.length<14||plan.videoDiscovery.priorRequests<7)plan.actions.push('Fill history gaps with GitHub connector. Verify archive independently.');
 }
}catch(e){plan.actions.push('Video discovery unavailable. Use GitHub connector and publisher links immediately. '+e.name)}
plan.scope='Discovery only. Never a release receipt.';
console.log(JSON.stringify(plan,null,2));
