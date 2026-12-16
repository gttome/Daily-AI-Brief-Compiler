const effective='2026-12-14';
const day=86400000;
const rows=x=>Array.isArray(x)?x:[];
const detail=x=>typeof x==='string'&&x.trim().length>=12;
const text=x=>typeof x==='string'&&x.trim()?x:null;
const stamp=x=>typeof x==='string'&&/T.*(?:Z|[+-]\d\d:\d\d)$/.test(x)&&Number.isFinite(Date.parse(x))?x:null;
const central=x=>stamp(x)?new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',dateStyle:'medium',timeStyle:'long'}).format(new Date(x)):null;
const source=x=>x.source?.url||x.url;
const groups=['Technical AI Engineering','Applied Generative AI for Knowledge Workers','Agents for Everyone'];
const methods=['full_transcript','full_video','full_audio','detailed_episode_notes','metadata_only'];
const counts=values=>Object.fromEntries([...new Set(values)].sort().map(k=>[k,values.filter(v=>v===k).length]));
const safePublisher=item=>text(item.source?.publisher)?.normalize('NFKC').trim().toLowerCase()??'unknown';
export function editionImprovementEvidence(date,e,top10){
 if(date<effective)return null;
 const current=k=>e[k]?.edition_date===date?e[k]:null;
 const b=current('edition-bundle'),state=current('compiler-state'),health=current('publication-health');
 const watch=b?.watchlist, audit=b?.source_discovery_audit;
 const lock=stamp(b?.editorial_provenance?.selection_locked_at??state?.selection_locked_at);
 const selected=new Map(rows(b?.stories).map(x=>[source(x),x]));
 const byFocus=audit&&Array.isArray(audit.candidates)?Object.fromEntries([...groups,'Uncategorized'].map(group=>{
  const c=[...new Map(audit.candidates.filter(x=>text(x.url)).map(x=>[x.url,x])).values()].filter(x=>{
   const f=x.focus??selected.get(x.url)?.focus;return (groups.includes(f)?f:'Uncategorized')===group;
  });
  const within=c.filter(x=>stamp(x.original_published_at??x.original_date)&&lock&&
   Date.parse(lock)-Date.parse(x.original_published_at??x.original_date)>=0&&Date.parse(lock)-Date.parse(x.original_published_at??x.original_date)<=day);
  return [group,{considered:c.length,confirmed_within_24h:lock?within.length:null,
   original_time_unknown:c.filter(x=>!stamp(x.original_published_at??x.original_date)).length}];
 })):null;
 const oldDates=Object.keys(e['recent-article-history']??{}).filter(x=>/^20\d\d-\d\d-\d\d$/.test(x)&&
  x<date&&Date.parse(date)-Date.parse(x)<=6*day).sort();
 const prior=oldDates.map(d=>e['recent-article-history'][d]).filter(x=>Array.isArray(x)&&x.length===6);
 const rolling=prior.concat(rows(b?.stories).length===6?[b.stories]:[]);
 const media=b?[...rows(b.videos),...rows(b.podcasts)].map(item=>{
  const review=rows(b.media_topic_review?.programs).find(r=>r.program_url===item.url);
  return {title:item.title,url:item.url,content_review:methods.includes(review?.review_method)?review.review_method:null,
   scope:text(review?.source_scope),evidence:text(review?.source_evidence_url),
   playback_verified:typeof item.verification?.playback_verified==='boolean'?item.verification.playback_verified:null,
   fallback_reason:text(item.fallback_reason??item.selected_over)};
 }):null;
 const knownTopics=rows(top10?.topic_dispositions);
 const explicit=top10?.handoff_status==='RECEIVED_SNAPSHOT_BOUND'&&current('trend-search-coverage')?.report_sha256===top10.report_sha256?
   rows(e['trend-search-coverage']?.editorial_outcomes):[];
 const topicOutcomes=knownTopics.map(t=>{
   const evidence=explicit.filter(r=>r.topic_id===t.topic_id);
   const x=evidence.length===1?evidence[0]:null;
   const matchingItem=x&&[...rows(b?.stories),...rows(b?.videos),...rows(b?.podcasts)].find(item=>source(item)===x.related_url);
   return {topic_id:t.topic_id,topic:t.name,status:t.status==='SELECTED'?'DIRECT_MATCH':
    x?.outcome==='RELATED'&&matchingItem&&detail(x.reason)?'RELATED_ONLY':
    x?.outcome==='SKIPPED'&&detail(x.reason)?'SKIPPED':t.status,
    related_url:t.status!=='SELECTED'&&matchingItem&&x.outcome==='RELATED'&&detail(x.reason)?x.related_url:null,
    reason:t.status==='SELECTED'?rows(top10.selected_mappings).filter(m=>m.topic_id===t.topic_id).map(m=>m.reason).filter(detail).join(' / ')||null:detail(x?.reason)?x.reason:null};
 });
 const failure=rows(health?.events).filter(x=>x.status==='BLOCKED_PUBLICATION').at(-1);
 const starts=[state?.started_at,b?.editorial_provenance?.research_started_at].find(stamp);
 const seal=[state?.sealed_at,b?.editorial_provenance?.sealed_at].find(stamp);
 const verified=rows(health?.events).filter(x=>x.status==='READER_VERIFIED'&&stamp(x.observed_at)).at(-1);
 const elapsed=(a,z)=>stamp(a)&&stamp(z)&&Date.parse(z)>=Date.parse(a)?Math.round((Date.parse(z)-Date.parse(a))/1000):null;
 return {edition_date:date,article_candidate_yield:byFocus,fallbacks:audit?rows(audit.fallback_decisions).map(x=>({story_id:x.story_id,reason:text(x.why_selected_over_recent_options)})):null,
  rolling_article_publishers:rolling.length?{edition_count:rolling.length,publisher_counts:counts(rolling.flat().map(safePublisher))}:null,
  selected_media:media,preseal_attempts_observed:Array.isArray(e['preseal-video-attempts'])?e['preseal-video-attempts'].length:null,selected_media_review_counts:media?counts(media.map(x=>x.content_review??'unclassified')):null,
  top10_editorial_outcomes:topicOutcomes,
  watchlist:watch?{scope:'sealed editorial selection; not the public inventory count',new:rows(watch.new).length,
   updated:rows(watch.updated).length,carried_forward:rows(watch.carried_forward).length,dropped:rows(watch.dropped).length,
   decision_reason:text(watch.decision_reason),carry_reasons:[...new Set(rows(watch.carried_forward).map(x=>text(x.carry_reason)).filter(Boolean))]}:null,
  pages_budget:current('pages-budget'), recovery:current('recovery-receipt'),
  compiler_timing:{start_central:central(starts),seal_central:central(seal),verified_central:central(verified?.observed_at),
   start_to_seal_seconds:elapsed(starts,seal),start_to_verified_seconds:elapsed(starts,verified?.observed_at),
   last_failed_run_url:failure?.run_url??null,verified_run_url:verified?.run_url??null},
  image_saved_pixel_detail_status:current('image-after-action')?.editorial_quality_review?'RECORDED_CHECK_VALIDATED_IMAGE_SECTION':'NOT_RECORDED',
  usage:{compiler_percent:Number.isFinite(state?.producer_receipt?.usage_metrics?.usage_percent)?state.producer_receipt.usage_metrics.usage_percent:null,
   top10_percent:top10?.usage_percent??null}};
}
const cell=x=>String(x??'Not recorded').replace(/[\r\n|]/g,' ').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function renderEditionImprovementEvidence(r){
 if(!r)return '';
 const section=(title,lines)=>['', '### '+title, '',...lines];
 const p=r.pages_budget,t=r.compiler_timing,w=r.watchlist;
 return ['### Daily improvement evidence','',
  '- Chicago clocks: start '+cell(t.start_central)+', seal '+cell(t.seal_central)+', verified '+cell(t.verified_central)+'.',
  '- Elapsed: '+cell(t.start_to_seal_seconds)+' seconds to seal; '+cell(t.start_to_verified_seconds)+' seconds to verified publication.',
  '- Runs: last failure '+cell(t.last_failed_run_url)+'; verified '+cell(t.verified_run_url)+'.',
  '- Usage: Compiler '+(r.usage.compiler_percent===null?'Not recorded':r.usage.compiler_percent+'%')+'; Top 10 '+(r.usage.top10_percent===null?'Not recorded':r.usage.top10_percent+'%')+'. Image usage and component outcomes are reported in their existing lanes.',
  '- Final staged Pages budget: '+(p?cell(p.result)+' · '+p.site_bytes+' of '+p.budget_bytes+' bytes':'Not recorded')+'.',
  '- Saved-pixel image detail / comparison evidence: '+cell(r.image_saved_pixel_detail_status)+'.',
  ...(p?.largest_audio?.length?['- Largest audio assets: '+p.largest_audio.map(a=>cell(a.path)+' ('+a.bytes+' bytes)').join(', ')]:[]),
  ...section('Article candidate yield and publisher rotation',[
   ...Object.entries(r.article_candidate_yield??{}).map(([k,v])=>'- '+k+': '+v.considered+' considered, '+cell(v.confirmed_within_24h)+' verified in 24 hours, '+v.original_time_unknown+' without precise original time.'),
   '- Rolling article publisher-label counts ('+cell(r.rolling_article_publishers?.edition_count)+' observed editions, up to seven): '+cell(r.rolling_article_publishers?JSON.stringify(r.rolling_article_publishers.publisher_counts):null)+'.',
   ...rows(r.fallbacks).map(x=>'- '+cell(x.story_id)+': '+cell(x.reason))]),
  ...section('Selected media review depth and playback',[
   '- Protected preseal attempts recorded: '+cell(r.preseal_attempts_observed)+'.',
   ...rows(r.selected_media).map(x=>'- '+cell(x.title)+': '+cell(x.content_review)+'; playback '+(x.playback_verified===null?'not recorded':x.playback_verified?'verified':'not claimed')+'. '+cell(x.scope)+' · '+cell(x.fallback_reason)),
   ...(!r.selected_media?['- Not recorded.']:[])]),
  ...section('Top 10 editorial impact',[
   ...r.top10_editorial_outcomes.map(x=>'- '+cell(x.topic??x.topic_id)+' · '+cell(x.status)+(x.related_url?' · '+cell(x.related_url):'')+' · '+cell(x.reason)),
   ...(!r.top10_editorial_outcomes.length?['- No bound topic-level evidence.']:[])]),
  ...section('Watchlist and recovery',[
   '- Sealed Watchlist: '+(w?w.new+' new / '+w.updated+' updated / '+w.carried_forward+' carried / '+w.dropped+' dropped':'Not recorded')+'. '+cell(w?.decision_reason??(w?.carry_reasons?.join(' ')||null)),
   '- Existing recovery receipt: '+(r.recovery?'recorded; inspect the edition-scoped recovery JSON for actual runner and outcome.':'not recorded.')]),
  ''].join('\n');
}


/** Cutover proof is separate from staging and from the 45 live feature outcomes.
 * The independent monitor writes actual final-selector readback in the dated
 * recovery receipt. Missing evidence stays unknown; a green job is insufficient.
 */
export function sitesCompilerPublicationProof(date,e,hashes={}){
 if(date<'2026-12-16')return null;
 const current=k=>e[k]?.edition_date===date?e[k]:null;
 const state=current('compiler-state'),compile=current('compile-receipt'),job=current('image-job');
 const release=current('image-release'),manifest=current('image-manifest'),recovery=current('recovery-receipt');
 const p=recovery?.sites_final_live_verification??recovery?.sites_reporting_recovery?.final_reader;
 const hex=(v,n)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v);
 const img=release?.images, entries=p?.entries;
 const base='https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/';
 if(state?.state!=='SHADOW_VERIFIED'||state.reader_parity?.result!=='PASS'||state.bundle?.status!=='BUNDLE_READY'||
    compile?.result!=='PASS'||!hex(compile.bundle_sha256,64)||state.bundle.digest!==compile.bundle_sha256||
    release?.result!=='RELEASED_VERIFIED'||release.deployed_pages_url!==base||
    release.original_bundle_sha256!==compile.bundle_sha256||job?.source?.bundle_sha256!==compile.bundle_sha256||
    !hex(job?.source?.commit_sha,40)||release.original_source_commit_sha!==job.source.commit_sha||
    !hex(hashes['image-job'],64)||release.immutable_job_sha256!==hashes['image-job']||
    manifest?.job_sha256!==hashes['image-job']||release.protected_oct8_objects_verified!==17||
    !Array.isArray(img)||img.length!==6||new Set(img.map(i=>i.story_id)).size!==6||
    !Array.isArray(manifest?.images)||manifest.images.length!==6||
    p?.stage!=='final'||!hex(p.history,40)||!hex(p.selector_commit,40)||!Number.isSafeInteger(p.sequence)||
    !Number.isFinite(Date.parse(p.checked_at))||!Number.isFinite(Date.parse(release.verified_at))||
    Date.parse(p.checked_at)<Date.parse(release.verified_at)||
    !entries||typeof entries!=='object'||Array.isArray(entries)||
    !Number.isSafeInteger(p.passed)||p.passed!==p.expected||p.passed!==Object.keys(entries).length||
    !Object.values(entries).every(v=>hex(v,64)))return null;
 const required=['index.html','latest.html','sources/index.html','data/media.json',
  'briefs/'+date+'/index.html','briefs/'+date+'/trending-topics/index.html','briefs/'+date+'/audio/readiness.json',
  'image-jobs/'+date+'/release.json','image-jobs/index.json'];
 if(!required.every(route=>hex(entries[route],64))||
    !img.every(i=>hex(i.sha256,64)&&i.delivery_url===base+'media/'+i.sha256+'.png'&&
      entries[i.route]===i.sha256&&hex(entries['stories/'+date+'/'+i.story_id+'/index.html'],64)&&
      manifest.images.some(m=>m.story_id===i.story_id&&m.sha256===i.sha256&&m.accepted_locked===true)))return null;
 return {history:p.history,selector_commit:p.selector_commit,sequence:p.sequence,stage:p.stage,
   checked_at:p.checked_at,passed:p.passed,expected:p.expected,proof_scope:'FINAL_SELECTOR_BYTES_ONLY',
   release_run:release.actions_run_url,dated_url:base+'briefs/'+date+'/'};
}
