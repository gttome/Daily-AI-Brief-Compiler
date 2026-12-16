import {editionImprovementEvidence,renderEditionImprovementEvidence,sitesCompilerPublicationProof} from './edition-improvement-evidence.mjs';
import {summarizeNov02Evidence} from './nov02-evidence-summary.mjs';
// Read-only evidence compiler: no network, image generation, site publication, scheduler or AI calls.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {ownerReportedWorkUsage} from './owner-usage.mjs';
import {summarizeTaskOriginEvidence} from './task-origin-evidence.mjs';
import {oct27SourceReadiness,renderOct27SourceSection} from './oct27-source-readiness.mjs';
import {fileURLToPath} from 'node:url';
import {summarizeTop10,renderTop10Section,buildTop10OutcomeBaseline} from './top10-aar.mjs';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const DATE=/^20\d{2}-\d{2}-\d{2}$/;
const FILES=['top10-baseline','top10-outcome-baseline','top10-previous-report','top10-previous-aar','top10-improvement','execution-milestones','fallback-search-evidence','trend-consumed-source','trend-consumed-report','image-route-preflight','compiler-state','producer-receipt','compile-receipt','postpublish-integrity','edition-bundle',
 'image-job','image-release','image-manifest','image-recurring-assignment',
 'image-context-verification','image-context-reviews','image-after-action','image-timing','owner-usage',
 'compiler-task-origin','image-task-origin','publication-health','video-playback-failures','owner-intervention-incident',
 'source-route-coverage','source-item-census','source-qualification',
 'source-item-retries','postpublication-incidents','postpublish-video-playback',
 'top10-report','top10-after-action','top10-report-source','trend-input','trend-search-coverage','scientific-paper-coverage','pages-budget','recent-article-history','recovery-receipt','preseal-video-attempts'];
const TASKS={
 compiler:'6ac9868490b88191ac91f84d5f555994',
 images:'6acac88cff048191ba02e5b2bcb3becb'
};
function datePlusOne(value){
 if(!DATE.test(value))throw Error('invalid_cycle_date');
 const d=new Date(value+'T00:00:00Z');
 if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value)throw Error('invalid_calendar_date');
 d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);
}
export function readEvidence(inputDir){
 const evidence={},hashes={};
 for(const key of FILES){
  const file=path.join(inputDir,key+'.json');
  if(!fs.existsSync(file))continue;
  const bytes=fs.readFileSync(file);
  hashes[key]=sha(bytes);
  try{evidence[key]=JSON.parse(bytes);}catch{evidence[key]={_evidence_parse_error:true};}
 }
 return {evidence,hashes};
}
const validFor=(value,date)=>value&&value.edition_date===date&&!value._evidence_parse_error;
const safeTime=value=>value&&Number.isFinite(Date.parse(value))?value:null;
const minutes=(from,to)=>{
 const a=Date.parse(from||''),b=Date.parse(to||'');
 return Number.isFinite(a)&&Number.isFinite(b)&&b>=a?Number(((b-a)/60000).toFixed(2)):null;
};
function compilerAar(cycle,date,e,hashes={}){
 const state=validFor(e['compiler-state'],date)?e['compiler-state']:null;
 const producer=validFor(e['producer-receipt'],date)?e['producer-receipt']:null;
 const compile=validFor(e['compile-receipt'],date)?e['compile-receipt']:null;
 const integrity=validFor(e['postpublish-integrity'],date)?e['postpublish-integrity']:null;
 const job=validFor(e['image-job'],date)?e['image-job']:null;
 const health=validFor(e['publication-health'],date)?e['publication-health']:null;
 const incident=validFor(e['owner-intervention-incident'],date)?e['owner-intervention-incident']:null;
 const readerIncident=validFor(e['postpublication-incidents'],date)?e['postpublication-incidents']:null;
 const readerIncidents=Array.isArray(readerIncident?.incidents)?readerIncident.incidents.filter(x=>
   typeof x?.incident_id==='string'&&typeof x?.status==='string'):[];
 const indexRetry=validFor(e['source-item-retries'],date)?e['source-item-retries']:null;
 const routeCoverage=validFor(e['source-route-coverage'],date)?e['source-route-coverage']:null;
 const itemCensus=validFor(e['source-item-census'],date)?e['source-item-census']:null;
 const discovery=routeCoverage||itemCensus?{
   classification:'PUBLISHER_ROUTE_AND_INDEX_DISCOVERY_NOT_FULL_ARTICLE_REVIEW',
   registered:routeCoverage?.counts?.registered??null,
   enabled_routes_attempted:routeCoverage?.counts?.attempted??null,
   reachable_routes:routeCoverage?.counts?.reachable??null,
   failed_routes:routeCoverage?.counts?.failures??null,
   editorial_indexes_attempted:itemCensus?.counts?.attempted??null,
   indexes_with_candidates:itemCensus?.counts?.candidates_found??null,
   indexes_without_eligible_items:itemCensus?.counts?.no_eligible_items??null,
   indexes_blocked_or_error:itemCensus?.counts?.blocked_or_error??null,
   transient_index_retry_attempts:indexRetry?.observed_retry_attempts??indexRetry?.counts?.attempted??null
 }:null;
 const postpublishVideo=validFor(e['postpublish-video-playback'],date)?e['postpublish-video-playback']:null;
 const ownerRequired=incident?.owner_intervention?.required_in_observed_sequence===true||
   incident?.unattended_autonomy_result==='FAIL_OWNER_TRIGGER_REQUIRED'||
   producer?.owner_intervention===true||compile?.owner_intervention===true;
 const blockerEvents=Array.isArray(health?.events)?health.events.filter(x=>x.status==='BLOCKED_PUBLICATION'):[];
 const autonomy=ownerRequired?'FAIL_OWNER_RECOVERY':
   (state?.state==='SHADOW_VERIFIED'&&producer?.scheduled_execution===true&&
    producer?.first_party_scheduler_attested===true&&blockerEvents.length===0)?
     'UNATTENDED_SOURCE_ATTESTED':'UNPROVEN';
 const seen=!!(state||producer||compile);
 const publicChecks=integrity?.live_http_and_sha256;
 const datedUrl=(date>='2026-12-16'?'https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/':'https://gttome.github.io/Daily-AI-Brief-Compiler/')+'briefs/'+date+'/';
 const sitesProof=sitesCompilerPublicationProof(date,e,hashes);
 const publicProof=date>='2026-12-16'?!!sitesProof:integrity?.result==='PASS'&&integrity.mode==='postdeploy'&&
   integrity.oct8_protected_count===17&&Array.isArray(publicChecks)&&
   publicChecks.some(x=>x.url===datedUrl&&x.status===200&&/^[a-f0-9]{64}$/.test(x.sha256||''));
 const verified=state?.state==='SHADOW_VERIFIED'&&
   state.reader_parity?.result==='PASS'&&compile?.result==='PASS'&&publicProof;
 const claims=[],defects=[];
 if(producer?.scheduled_execution!==true)claims.push('Host scheduler identity not independently attested in GitHub; no effect on verified public publication');
 if(!seen)defects.push('No Compiler source execution receipt was found');
 if(seen&&!verified)defects.push('Complete protected public Compiler verification evidence is missing');
 if(job?.source?.unattended_schedule_proven===true&&autonomy!=='UNATTENDED_SOURCE_ATTESTED')
   claims.push('Image job asserts unattended source but first-party scheduler invocation is unproven; no autonomous PASS inferred');
 for(const item of readerIncidents)defects.push('Postpublication incident '+item.incident_id+
   ': '+item.status+(Number.isInteger(item.corrective_pr)?' (PR #'+item.corrective_pr+')':'')+
   '; original publication defect remains reported after correction');
 return {
  schema_version:'daily-compiler-lane-aar-v1',lane:'compiler',cycle_date:cycle,edition_date:date,
  task_id:TASKS.compiler,expected_local_start:'19:15 America/Chicago',
  execution:seen?'START_OBSERVED':'NO_START_RECEIPT',
  scheduled_host_mode:'UNPROVEN',
  task_origin_observation:summarizeTaskOriginEvidence(e['compiler-task-origin'],date,'compiler'),
  same_invocation_connected_github:'UNPROVEN',
  execution_id:state?.execution_id??producer?.execution_id??null,
  evidence_reconciliation:summarizeNov02Evidence(date,e),
  timing_basis:'Final sealed-state window; not total execution runtime unless initial start is separately evidenced.',
  started_at:safeTime(state?.started_at),finished_at:safeTime(state?.updated_at),
  elapsed_minutes:minutes(state?.started_at,state?.updated_at),
  publication:verified?'VERIFIED':(seen?'PARTIAL':'UNKNOWN'),
  autonomy_status:autonomy,
  owner_intervention_required:ownerRequired?true:null,
  publication_health_status:health?.status??null,
  prior_failed_protected_gate_count:blockerEvents.length,
  postpublication_incidents_recorded:readerIncident?readerIncidents.length:null,
  owner_detected_postpublication_defects:readerIncidents.filter(i=>i.detected_by==='owner').length,
  corrected_postpublication_defects:readerIncidents.filter(i=>i.status==='CORRECTED_LIVE_VERIFIED').length,
  postpublication_incident_evidence:readerIncidents.map(i=>({
    incident_id:i.incident_id,status:i.status,detected_by:i.detected_by??null,
    corrective_pr:i.corrective_pr??null,playback_evidence_limit:i.playback_evidence_limit??null
  })),
  original_postpublish_video_playback:postpublishVideo?.result??null,
  editorial_index_retry_counts:indexRetry?.counts??null,
  source_discovery_evidence:discovery,
  scientific_paper_receipt_status:validFor(e['scientific-paper-coverage'],date)?
    e['scientific-paper-coverage'].review_status:'NOT_RECORDED',
  scientific_paper_led_stories:validFor(e['scientific-paper-coverage'],date)&&
    e['scientific-paper-coverage'].review_status==='VERIFIED'&&
    Array.isArray(e['scientific-paper-coverage'].published_papers)?
    e['scientific-paper-coverage'].published_papers.length:null,
  selected_video_publication_dates:(job?.editorial_context?.videos??[]).map(x=>({
    title:x.title??null,publisher:x.source??null,original_date:x.original_date??null})),
  last_failed_gate:health?.last_recorded_blocker?.stage??null,
  last_failed_gate_url:health?.last_recorded_blocker?.run_url??null,
  result:verified?'SUCCESS':(seen?'PARTIAL':'NOT_OBSERVED'),
  aar_status:'BACKFILLED',
  original_source_receipt:producer?.result??null,
  compiler_state:state?.state??null,
  compile_result:compile?.result??null,
  published_reader_url:verified?datedUrl:null,
  ...(date>='2026-12-16'?{sites_final_byte_verification:sitesProof}:{}),
  oct8_protected_objects_verified:integrity?.oct8_protected_count??null,
  articles_total:verified?6:null,
  articles_focus_mix_verified:verified?'SOURCE_RECEIPT_ONLY':null,
  videos_required:2,podcasts_required:2,
  source_job_exists:!!job,
  editorial_source_detail_available:!!producer,
  oct28_source_readiness:oct27SourceReadiness(date,{routeCoverage:e['source-route-coverage'],
    itemCensus:e['source-item-census'],qualifications:e['source-qualification']}),
  usage_percent:null,model_calls:null,work_invocations:null,
  claims_not_promoted:claims,defects,
  next_run:'UNKNOWN',
  next_run_reason:'The reporter cannot authenticate the next ordinary scheduled host or GitHub connector; previous-cycle failure does not block next date by itself'
 };
}
function imageAar(cycle,date,e,hashes={}){
 const job=validFor(e['image-job'],date)?e['image-job']:null;
 const release=validFor(e['image-release'],date)?e['image-release']:null;
 const manifest=validFor(e['image-manifest'],date)?e['image-manifest']:null;
 const recurring=validFor(e['image-recurring-assignment'],date)?e['image-recurring-assignment']:null;
 const contextVerification=e['image-context-verification'];
 const contextReviews=validFor(e['image-context-reviews'],date)?e['image-context-reviews']:null;
 const imageAfterAction=validFor(e['image-after-action'],date)?e['image-after-action']:null;
 const imageTiming=validFor(e['image-timing'],date)?e['image-timing']:null;
 const ownerUsage=e['owner-usage']?.cycle_date===cycle&&e['owner-usage']?.edition_date===date?e['owner-usage']:null;
 const ownerUsagePercent=ownerReportedWorkUsage(ownerUsage,cycle,date);
 const seen=!!(release||manifest||recurring);
 const jobHash=hashes['image-job']??null;
 const sourceBound=!!(release&&job&&release.original_source_commit_sha===job.source?.commit_sha&&
    release.original_bundle_sha256===job.source?.bundle_sha256);
 const releaseImages=release?.images;
 const sixHashes=Array.isArray(releaseImages)&&releaseImages.length===6&&
   new Set(releaseImages.map(x=>x.story_id)).size===6&&
   releaseImages.every(x=>/^[a-f0-9]{64}$/.test(x.sha256||''));
 const packageBound=!!(manifest&&manifest.schema_version==='external-compiler-image-package-v1'&&
   manifest.edition_date===date&&manifest.job_sha256===jobHash&&
   manifest.original_bundle_sha256===job?.source?.bundle_sha256&&
   manifest.original_source_commit_sha===job?.source?.commit_sha&&
   Array.isArray(manifest.images)&&manifest.images.length===6&&
   new Set(manifest.images.map(x=>x.story_id)).size===6&&
   manifest.images.every(img=>img.accepted_locked===true&&
     releaseImages?.some(x=>x.story_id===img.story_id&&x.sha256===img.sha256)));
 const liveVerified=release?.result==='RELEASED_VERIFIED'&&
   release.independent_http_sha256_checks>=17&&release.protected_oct8_objects_verified===17&&
   sourceBound&&sixHashes&&packageBound&&jobHash===release.immutable_job_sha256;
 // A live image release receipt proves bytes/paths; it does not independently prove
 // all 24 actual screenshot pixel reviews or natural scheduled Work identity.
 const expectedContexts=new Set(
   (releaseImages??[]).flatMap(x=>['dated_brief','permanent_story'].flatMap(context=>
     ['desktop','mobile'].map(device=>x.story_id+':'+context+':'+device))));
 const acceptedById=new Map((releaseImages??[]).map(x=>[x.story_id,x.sha256]));
 const reviewedRows=contextReviews?.reviews;
 const real24=liveVerified&&
   contextVerification?.schema_version==='external-image-element24-verification-v1'&&
   contextVerification.result==='VISUAL_24_VERIFIED'&&
   contextVerification.expected_targets===24&&contextVerification.captured_targets===24&&
   contextVerification.reviewed_pass===24&&
   contextVerification.automatic_screenshot_count_not_visual_pass===true&&
   Array.isArray(contextVerification.defects)&&contextVerification.defects.length===0&&
   contextReviews?.schema_version==='external-image-element24-semantic-review-v7'&&
   Array.isArray(reviewedRows)&&reviewedRows.length===24&&
   new Set(reviewedRows.map(x=>x.target_id)).size===24&&
   reviewedRows.every(x=>expectedContexts.has(x.target_id)&&
     x.result==='PASS'&&x.inspection_method==='semantic_pixel_inspection'&&
     /^[a-f0-9]{64}$/.test(x.screenshot_sha256||'')&&
     acceptedById.get(x.target_id.split(':')[0])===x.accepted_image_sha256&&
     x.small_text_legible===true&&x.no_clipping_overlap_pseudotext===true&&
     x.story_mechanism_correct===true);
 // Rev8: six source-bound story reviews, four actual screenshot targets each.
 const new24=liveVerified&&contextReviews?.schema_version==='external-image-element24-semantic-review-v1'&&
   contextReviews.result==='PASS'&&contextReviews.reviewed_targets===24&&contextReviews.expected_targets===24&&
   contextReviews.criteria?.semantic_defects===0&&Array.isArray(contextReviews.stories)&&
   contextReviews.stories.length===6&&new Set(contextReviews.stories.map(s=>s.story_id)).size===6&&
   contextReviews.stories.every(story=>story.result==='PASS'&&
     acceptedById.get(story.story_id)===story.live_image_sha256&&
     Array.isArray(story.targets)&&story.targets.length===4&&
     story.targets.every(t=>t.result==='PASS'&&expectedContexts.has(t.target_id)&&
       /^[a-f0-9]{64}$/.test(t.screenshot_sha256||'')));
 // Current Rev8 direct-pixel certificate: all 24 saved desktop/mobile screenshots
 // were individually inspected and bound to the same image-release workflow.
 const pixelTargets=contextReviews?.targets;
 const pixel24=liveVerified&&contextReviews?.schema_version==='external-image-semantic-pixel-review-v1'&&
   contextReviews.result==='PASS'&&contextReviews.expected_targets===24&&
   contextReviews.captured_targets===24&&contextReviews.reviewed_pass===24&&
   Array.isArray(contextReviews.defects)&&contextReviews.defects.length===0&&
   release?.actions_run_url==='https://github.com/gttome/Daily-AI-Brief-Compiler/actions/runs/'+contextReviews.evidence_source?.workflow_run_id&&
   Array.isArray(pixelTargets)&&pixelTargets.length===24&&new Set(pixelTargets.map(t=>t.target_id)).size===24&&
   pixelTargets.every(t=>expectedContexts.has(t.target_id)&&t.target_id===t.story_id+':'+t.context+':'+t.viewport&&
     t.actual_pixels_inspected===true&&t.correct_story_asset_visible===true&&t.full_diagram_visible===true&&
     t.clipped_or_overlapped===false&&t.placeholder_visible===false&&t.primary_explanatory_labels_recognizable===true&&
     t.result==='PASS'&&/^[a-f0-9]{64}$/.test(t.capture_sha256||'')&&Number.isSafeInteger(t.capture_bytes)&&t.capture_bytes>0);
 const qa24=real24===true||new24===true||pixel24===true;
 const defects=[];
 if(!seen)defects.push('No image task execution receipt was found');
 if(seen&&!liveVerified)defects.push('Protected image-only live verification is missing or incomplete');
 if(liveVerified&&!qa24)defects.push('24 semantic desktop/mobile context reviews not independently evidenced in this report input');
 const mode=(recurring?.scheduled_runtime_evidence?.mode==='work'&&
   recurring?.scheduled_runtime_evidence?.source==='first_party_scheduler')?
   'CLAIMED_IN_BOUND_RUNTIME_RECEIPT_NOT_INDEPENDENTLY_ATTESTED':'UNPROVEN';
 return {
  schema_version:'daily-compiler-lane-aar-v1',lane:'images',cycle_date:cycle,edition_date:date,
  task_id:recurring?.task_id??(date>='2026-10-20'?'6ad6310597b0819096a8d0f1b46bffc9':TASKS.images),expected_local_start:'21:15 America/Chicago',
  execution:seen?'START_OBSERVED':'NO_START_RECEIPT',
  scheduled_host_mode:mode,
  same_invocation_connected_github:'UNPROVEN',
  execution_id:job?.execution_id??release?.execution_id??null,
  // Image stage uses persisted accepted binary Git commit → first recorded final 24-context review.
  // This is not an attested host start time or native-model generation time.
  started_at:safeTime(imageTiming?.events?.first_accepted_binary_commit),
  finished_at:safeTime(imageTiming?.events?.final_live_review_approved_commit),
  elapsed_minutes:imageTiming?.result==='DURATIONS_VERIFIED'&&
    Number.isFinite(imageTiming.durations_seconds?.first_accepted_binary_to_final_review)?
      Number((imageTiming.durations_seconds.first_accepted_binary_to_final_review/60).toFixed(2)):null,
  scheduled_start_to_final_review_minutes:
    Number.isFinite(imageTiming?.durations_seconds?.scheduled_start_to_final_review)?
      Number((imageTiming.durations_seconds.scheduled_start_to_final_review/60).toFixed(2)):null,
  timing_basis:'First persisted accepted image Git bytes to first recorded 24-context review; scheduled window is separate and not exact generator runtime.',
  executor_observed_generation_start_at:safeTime(imageTiming?.events?.native_generation_first_observed_at),
  scheduler_actual_invocation_attested:false,
  task_origin_observation:summarizeTaskOriginEvidence(e['image-task-origin'],date,'images'),
  evidence_reconciliation:summarizeNov02Evidence(date,e),
  publication:liveVerified?'VERIFIED':(seen?'PARTIAL':'UNKNOWN'),
  result:liveVerified&&qa24?'SUCCESS':(seen?'PARTIAL':'NOT_OBSERVED'),
  aar_status:'BACKFILLED',
  immutable_job_sha256:jobHash,
  protected_source_commit_sha:release?.original_source_commit_sha??null,
  image_count:liveVerified?6:(manifest?.images?.length??null),
  six_live_image_sha256:liveVerified?releaseImages.map(x=>({story_id:x.story_id,sha256:x.sha256})):[],
  reviewed_24_contexts:qa24?24:null,
  reviewed_contexts_evidence_sha256:qa24?hashes['image-context-reviews']:null,
  source_job_status:job?.lifecycle??null,
  release_actions_run_url:release?.actions_run_url??null,
  accepted_image_regenerations:release?.accepted_image_regenerations??null,
  generation_attempts:imageAfterAction?.production?.actual_generation_count??null,
  weekly_work_usage_percent:ownerUsagePercent,
  weekly_work_usage_source:ownerUsagePercent===null?null:'owner_reported',
  defects,
  next_run:'UNKNOWN',
  next_run_reason:'Next natural Work/Image Creation/GitHub availability and task enablement are not observable from repository records'
 };
}
export function compileDailyReports({cycleDate,evidence={},hashes={}}){
 const date=datePlusOne(cycleDate);
 // Missing or stale evidence can never be silently adopted for a different edition.
 const compiler=compilerAar(cycleDate,date,evidence,hashes);
 const images=imageAar(cycleDate,date,evidence,hashes);
 const top10=summarizeTop10(cycleDate,date,evidence,hashes);
 compiler.top10_discovery={report_status:top10.report_status,handoff_status:top10.handoff_status,
  search_status:top10.search_status,source_commit:top10.source_commit,report_sha256:top10.report_sha256};
 const improvements=editionImprovementEvidence(date,evidence,top10);
 if(improvements)compiler.edition_improvement_evidence=improvements;
 const trendComplete=top10.end_to_end_ready===true;
 const endToEnd=!top10.applicable?'NOT_APPLICABLE_BEFORE_TOP10':
   (compiler.result==='SUCCESS'&&images.result==='SUCCESS'&&trendComplete?
    (top10.report_status==='ready'?'COMPLETE':'COMPLETE_WITH_PROVISIONAL_TRENDS'):'PARTIAL');
 const rollup={
  schema_version:'daily-compiler-rollup-v1',cycle_date:cycleDate,edition_date:date,
  evidence_digest:sha(JSON.stringify(Object.entries(hashes).sort())),
  compiler:{execution:compiler.execution,result:compiler.result,publication:compiler.publication,
    autonomy_status:compiler.autonomy_status,owner_intervention_required:compiler.owner_intervention_required},
  images:{execution:images.execution,result:images.result,publication:images.publication},
  top10,
  end_to_end_system_result:endToEnd,
  combined_result:compiler.result==='SUCCESS'&&images.result==='SUCCESS'?'SUCCESS':
    (compiler.result==='NOT_OBSERVED'&&images.result==='NOT_OBSERVED'?'NOT_OBSERVED':'PARTIAL'),
  next_run:'UNKNOWN',
  note:'A previous-cycle outcome or absent report alone does not block a new current-date Primary; current scheduled host/tool availability requires separate genuine proof.',
  independent_aar_reconciliation:true,reader_or_images_republished:false,
  source_evidence_hashes:hashes,
  oct28_source_readiness:compiler.oct28_source_readiness
 };
 return {compiler,images,top10,'daily-rollup':rollup};
}
function readable(v){
 return typeof v==='object'&&v!==null?JSON.stringify(v):String(v??'UNKNOWN');
}
export function renderMarkdown(report){
 if(report.lane==='top10')return '# Daily AI Brief — Top 10 Research AAR\n\n'+renderTop10Section(report)+'\n';
 const isRoll=report.schema_version==='daily-compiler-rollup-v1';
 const name=isRoll?'Combined Daily Operations':report.lane==='compiler'?'Compiler Production':'Premium Image Production';
 const rows=isRoll?
  [['Compiler',readable(report.compiler)],['Images',readable(report.images)],
   ['Top 10 report',report.top10?.report_status??'NOT_OBSERVED'],
   ['Top 10 received by Compiler',report.top10?.handoff_status??'NOT_OBSERVED'],
   ['Topic-guided searches',report.top10?.search_status??'NOT_OBSERVED'],
   ['Publication and image result',report.combined_result],['Whole-system evidence',report.end_to_end_system_result],['Next run readiness',report.next_run]]:
  [['Execution',report.execution],['Result',report.result],['Publication',report.publication],
   ['Scheduled runtime',report.scheduled_host_mode],['GitHub capability',report.same_invocation_connected_github],
   ['Started',report.started_at],['Finished',report.finished_at],['Duration (min)',report.elapsed_minutes],
   ['Autonomy independent of publication',report.autonomy_status??'UNPROVEN'],
   ['Owner intervention required',report.owner_intervention_required===true?'YES':report.owner_intervention_required===false?'NO_ATTESTED':'UNKNOWN'],
   ['Prior protected gate failures recorded',report.prior_failed_protected_gate_count??'NOT_RECORDED'],
   ['Last failing stage',report.last_failed_gate??'NONE_RECORDED'],
   ['Task origin',report.task_origin_observation?.status??'UNPROVEN'],
   ['First-party scheduler',report.task_origin_observation?.scheduler??'UNPROVEN'],
   ['Same-invocation route preflight',report.task_origin_observation?.route_preflight??'UNPROVEN'],
   ['Local capability preflight (separate from origin)',report.evidence_reconciliation?.image_capability_preflight_recorded?'RECORDED':'NOT OBSERVED'],
   ['Timing basis',report.timing_basis],
   ...(report.lane==='compiler'?[
    ['Postpublication incidents',report.postpublication_incidents_recorded??'NOT_RECORDED'],
    ['Owner-detected editorial defects',report.postpublication_incidents_recorded===null?'NOT_RECORDED':report.owner_detected_postpublication_defects],
    ['Verified postpublication corrections',report.postpublication_incidents_recorded===null?'NOT_RECORDED':report.corrected_postpublication_defects],
    ['Editorial index retries',report.editorial_index_retry_counts?.attempted??'NOT_RECORDED'],
    ['Routes attempted',report.source_discovery_evidence?.enabled_routes_attempted??'NOT_RECORDED'],
    ['Source indexes with candidates',report.source_discovery_evidence?.indexes_with_candidates??'NOT_RECORDED'],
    ['Source indexes blocked/error',report.source_discovery_evidence?.indexes_blocked_or_error??'NOT_RECORDED'],
    ['Selected video original dates',report.selected_video_publication_dates??'NOT_RECORDED'],
    ['Index reads recovered on retry',report.editorial_index_retry_counts?.recovered_to_index_read??'NOT_RECORDED'],
    ['Original postpublication playback check',report.original_postpublish_video_playback??'NOT_RECORDED']
   ]:[]),
   ['Next run readiness',report.next_run]];
 const defects=(report.defects||[]).map(x=>'- '+x).join('\n')||'- No defect recorded in available edition-scoped evidence; this does not establish zero defects';
 return '# Daily AI Brief — '+name+' AAR\n\n'+
  '**Cycle:** '+report.cycle_date+' · **Edition:** '+report.edition_date+' · **Evidence class:** Deterministic GitHub reconciliation (not AI or first-party scheduler attestation)\n\n'+
  '| Dimension | Observed evidence |\n|---|---|\n'+
  rows.map(([k,v])=>'| '+k+' | '+String(v??'UNKNOWN').replace(/\|/g,'/')+' |').join('\n')+
  '\n\n## Evidence and limitations\n\n'+defects+'\n\n'+
  (report.oct28_source_readiness?renderOct27SourceSection(report.oct28_source_readiness)+'\n\n':'')+
  (report.edition_improvement_evidence?renderEditionImprovementEvidence(report.edition_improvement_evidence)+'\n':'')+
  (isRoll&&report.top10?renderTop10Section(report.top10)+'\n\n':'')+
  '## Operational result\n\n'+
  (isRoll?report.note:
   'This is a strictly evidence-derived report. Missing runtime receipts are NO_START_RECEIPT, not proof the scheduler never fired. Prior-day defects do not automatically block the next edition. Account usage and host execution mode remain UNKNOWN unless independently observed.')+
  '\n\n## System boundary\n\nOnly \`gttome/Daily-AI-Brief-Compiler\` is in scope. No article/image generation, public Pages deployment, schedule mutation, extra AI recovery task, or repair is performed by this report.\n';
}
function main(){
 const [cycleDate,inputDir,outRoot]=process.argv.slice(2);
 if(!outRoot)throw Error('usage: node scripts/compile-daily-aar.mjs YYYY-MM-DD <evidence_dir> <output_root>');
 const {evidence,hashes}=readEvidence(inputDir);
 let reports=compileDailyReports({cycleDate,evidence,hashes});
 const baseline=buildTop10OutcomeBaseline(reports.top10,reports.compiler,hashes);
 if(baseline){
  const baselineDir=path.join(outRoot,'daily','baselines');fs.mkdirSync(baselineDir,{recursive:true});
  try{fs.writeFileSync(path.join(baselineDir,'nov03-2026-top10.json'),JSON.stringify(baseline,null,2)+'\n',{flag:'wx'});}
  catch(error){if(error.code!=='EEXIST')throw error;}
 }
 const frozenPath=path.join(outRoot,'daily','baselines','nov03-2026-top10.json');
 if(fs.existsSync(frozenPath)){
  const bytes=fs.readFileSync(frozenPath);hashes['top10-outcome-baseline']=sha(bytes);
  try{evidence['top10-outcome-baseline']=JSON.parse(bytes);}catch{evidence['top10-outcome-baseline']={parse_error:true};}
  reports=compileDailyReports({cycleDate,evidence,hashes});
 }
 const dir=path.join(outRoot,'daily',cycleDate);fs.mkdirSync(dir,{recursive:true});
 for(const [name,report] of Object.entries(reports)){
  fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(report,null,2)+'\n');
  fs.writeFileSync(path.join(dir,name+'.md'),renderMarkdown(report));
 }
 console.log(JSON.stringify({result:'AAR_RECONCILED_NO_PUBLICATION',cycle_date:cycleDate,
  edition_date:datePlusOne(cycleDate),files:Object.keys(reports).length*2}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main();


