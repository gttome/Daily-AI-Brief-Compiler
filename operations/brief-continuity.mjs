// Pure decisions. Only the existing writer can act on a verified checkpoint.
import {recoveryGuardDecision} from './publication-recovery.mjs';
export const reserveTargets={technical:3,applied:3,agents:3,skills:2,video:4,podcast:2,public_original:2};
const groups=['Technical AI Engineering','Applied Generative AI for Knowledge Workers','Agents for Everyone'];
const format=['technical','applied','agents'];
const urlOf=x=>x.source?.url||x.url;
const validURL=s=>{try{return ['http:','https:'].includes(new URL(s).protocol)}catch{return false}};
const sections=['stories','videos','podcasts'];
export function preflight(bundle,edition){
 const issues=[];
 if(bundle?.edition_date!==edition)issues.push('EDITION');
 const stories=bundle?.stories||[],urls=new Set();
 for(const [i,k] of sections.entries()){
  const items=bundle?.[k]||[];
  if(items.length!==[6,2,2][i])issues.push('COUNT_'+k);
  for(const item of items){
   const url=urlOf(item);
   if(!validURL(url)||urls.has(url))issues.push('CHECK_URL_'+k);
   urls.add(url);
  }
 }
 if(groups.some(f=>stories.filter(x=>x.focus===f).length!==2))issues.push('FOCUS');
 if(stories.filter(x=>x.agent_skills===true).length!==1)issues.push('SKILLS');
 if(new Set(stories.map(x=>x.id)).size!==6||stories.some(x=>!x.id))issues.push('STORY_IDS');
 return {issues:[...new Set(issues)],advisory:true};
}
// Store references only. A reserve must go through the existing full validator before use.
export function reserves(bundle,candidates,edition,now){
 const bins=Object.fromEntries(Object.keys(reserveTargets).map(k=>[k,[]]));
 if(bundle.edition_date!==edition||!Number.isFinite(Date.parse(now)))return bins;
 const used=new Set(sections.flatMap(k=>(bundle[k]||[]).map(urlOf)));
 for(const c of candidates){
  if(c?.edition_date!==edition||!validURL(c.url)||used.has(c.url)||c.qualified!==true||
     !c.evidence||!(Date.parse(c.reviewed_at)<=Date.parse(now)&&Date.parse(now)<Date.parse(c.expires_at)))continue;
  const article=c.kind==='article',bin=article?format[groups.indexOf(c.focus)]:c.kind;
  if(!article&&!['video','podcast'].includes(bin)||!bin)continue;
  if(!article&&(c.playback_pass!==true||c.history_clear!==true))continue;
  const keys=[bin];
  if(article&&c.agent_skills===true)keys.push('skills');
  if(article&&c.public_narration===true&&c.permission_reference&&c.full_text_reviewed===true)keys.push('public_original');
  const row={url:c.url,evidence:c.evidence,expires_at:c.expires_at,agent_skills:c.agent_skills===true};
  for(const key of keys)if(bins[key].length<reserveTargets[key])bins[key].push(row);
  used.add(c.url);
 }
 return bins;
}
export function centralClock(instant){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(instant));
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute;
}
export function milestones(date,now){
 const prior=new Date(Date.parse(date+'T00:00:00Z')-86400000).toISOString().slice(0,10);
 const local=centralClock(now);
 return ['17:00','19:15','20:15','21:15','23:00','02:00','05:00','07:00','08:00'].map((t,i)=>{
  const due=(i<5?prior:date)+'T'+t;
  return {due,reached:local>=due};
 });
}
export function controller(input){
 const {editionDate:date,state,health,imageIndex,observedAt,priorFailure,progressAt,activeRun}=input;
 const clock=milestones(date,observedAt);
 const gate=recoveryGuardDecision(input);
 const verified=state?.edition_date===date&&state.state==='SHADOW_VERIFIED';
 const image=imageIndex?.editions?.find(x=>x.edition_date===date)?.status;
 const failure=health?.edition_date===date?health.outstanding_blocker:null;
 const repeated=!!failure&&priorFailure?.stage===failure.stage&&!!input.inputDigest&&
  priorFailure.digest===input.inputDigest&&priorFailure.error===input.error&&!!input.error;
 const stalled=!!progressAt&&Date.parse(observedAt)-Date.parse(progressAt)>=30*60000;
 const done=verified&&image==='RELEASED_VERIFIED';
 const allowed=!!state?.execution_id&&!verified&&activeRun===false&&!repeated&&gate.write_allowed===true&&state?.edition_date===date;
 let next=gate.correction||gate.result;
 if(verified)next=done?'VERIFY_LIVE_ONLY':image==='PUBLISHED_PENDING'?'EXISTING_IMAGE_WORKER':'RECONCILE_IMAGE_HANDOFF';
 else if(activeRun!==false)next=activeRun?'FOLLOW_EXISTING_RUN':'VERIFY_RUN_OWNERSHIP';
 else if(repeated)next='DIAGNOSE_CHANGED_CAUSE_BEFORE_RETRY';
 else if(!allowed)next=gate.result;
 return {edition_date:date,deadline:done?'COMPLETE':clock[8].reached?'OVERDUE':clock[7].reached?'FINAL_HOUR':'IN_PROGRESS',
  checkpoint:clock.filter(m=>m.reached).at(-1)?.due??null,stalled:!done&&stalled,reader_verified:verified,
  image_status:image??'UNKNOWN',guard_write_allowed:allowed,next,existing_gate:gate.result,primary_failure:gate.primary_failure??null,
  next_action:repeated?'Inspect first failing log and change input or recovery method.':gate.next_action,
  new_workers:0,regenerate_accepted_images:false};
}
export function incidentHistory(health){
 const events=health?.events??[],totals=new Map(),seen=new Set(),rows=[];
 for(const [i,e] of events.entries()){
  if(e.status!=='BLOCKED_PUBLICATION')continue;
  const key=e.stage+'|'+e.run_url+'|'+(e.attempt??1);
  if(seen.has(key))continue;
  seen.add(key);
  const count=(totals.get(e.stage)||0)+1; totals.set(e.stage,count);
  const recovery=events.slice(i+1).find(x=>x.status==='READER_VERIFIED'&&Date.parse(x.observed_at)>=Date.parse(e.observed_at));
  rows.push({stage:e.stage,run:e.run_url,attempt:e.attempt??null,observed_at:e.observed_at,
   occurrence:count,reason:e.validator_failure?.error??null,publication_recovered_at:recovery?.observed_at??null,
   seconds_to_reader:recovery?Math.round((Date.parse(recovery.observed_at)-Date.parse(e.observed_at))/1000):null});
 }
 return rows;
}

// Preserve immutable failure observations. Higher counts move the stage earlier in the review.
export function priorities(health,rules,history=[]){
 const counts=new Map();
 for(const event of [...history,...incidentHistory(health)]){
  if(!Object.hasOwn(rules,event.stage))continue;
  const key=event.stage, item=counts.get(key)??{stage:key,count:0,events:new Set()};
  const id=event.run+'#'+(event.attempt??1);
  if(item.events.has(id))continue;
  item.events.add(id);item.count++;counts.set(key,item);
 }
 return [...counts.values()].sort((a,b)=>b.count-a.count||a.stage.localeCompare(b.stage))
  .map(({stage,count})=>({stage,count,prevention:rules[stage][0],recovery:rules[stage][1],evidence:rules[stage][2]}));
}
