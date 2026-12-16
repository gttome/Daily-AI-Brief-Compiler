import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compileDailyReports,renderMarkdown} from '../scripts/compile-daily-aar.mjs';
test('two no-start AARs + rollup are created from absent source receipts without fake failure or success',()=>{
 const x=compileDailyReports({cycleDate:'2026-10-11'});
 for(const lane of ['compiler','images']){
  assert.equal(x[lane].execution,'NO_START_RECEIPT');
  assert.equal(x[lane].result,'NOT_OBSERVED');
  assert.equal(x[lane].publication,'UNKNOWN');
  assert.equal(x[lane].scheduled_host_mode,'UNPROVEN');
 }
 assert.equal(x['daily-rollup'].combined_result,'NOT_OBSERVED');
 assert.equal(x['daily-rollup'].edition_date,'2026-10-12');
 assert.match(renderMarkdown(x.images),/NO_START_RECEIPT/);
});
test('actual public integrity can establish Compiler publication, but NOT scheduled mode',()=>{
 const date='2026-10-12';
 const evidence={
  'compiler-state':{edition_date:date,execution_id:'r1',state:'SHADOW_VERIFIED',
    reader_parity:{result:'PASS'},started_at:'2026-10-11T23:00:00Z',updated_at:'2026-10-12T00:00:00Z'},
  'producer-receipt':{edition_date:date,execution_id:'r1',result:'PASS',scheduled_execution:false},
  'compile-receipt':{edition_date:date,result:'PASS'},
  'postpublish-integrity':{edition_date:date,result:'PASS',mode:'postdeploy',oct8_protected_count:17,
    live_http_and_sha256:[{url:'https://gttome.github.io/Daily-AI-Brief-Compiler/briefs/'+date+'/',status:200,sha256:'a'.repeat(64)}]}
 };
 const x=compileDailyReports({cycleDate:'2026-10-11',evidence});
 assert.equal(x.compiler.publication,'VERIFIED');
 assert.equal(x.compiler.result,'SUCCESS');
 assert.equal(x.compiler.elapsed_minutes,60);
 assert.equal(x.compiler.scheduled_host_mode,'UNPROVEN');
 assert.equal(x.images.result,'NOT_OBSERVED');
});
test('an image released with six hashes but no 24 pixel reviews stays PARTIAL overall',()=>{
 const date='2026-10-12',source={commit_sha:'b'.repeat(40),bundle_sha256:'c'.repeat(64)};
 const evidence={
  'image-job':{edition_date:date,execution_id:'j1',source,lifecycle:'PUBLISHED_PENDING'},
  'image-release':{edition_date:date,execution_id:'j1',result:'RELEASED_VERIFIED',
    immutable_job_sha256:'d'.repeat(64),original_source_commit_sha:source.commit_sha,
    original_bundle_sha256:source.bundle_sha256,independent_http_sha256_checks:44,
    protected_oct8_objects_verified:17,verified_at:'2026-10-12T03:00:00Z',
    images:Array.from({length:6},(_,i)=>({story_id:'a'+i,sha256:String(i).repeat(64)}))}
 };
 evidence['image-manifest']={schema_version:'external-compiler-image-package-v1',edition_date:date,job_sha256:'d'.repeat(64),
  original_bundle_sha256:source.bundle_sha256,original_source_commit_sha:source.commit_sha,
  images:evidence['image-release'].images.map(x=>({story_id:x.story_id,sha256:x.sha256,accepted_locked:true}))};
 const x=compileDailyReports({cycleDate:'2026-10-11',evidence,hashes:{'image-job':'d'.repeat(64)}});
 assert.equal(x.images.publication,'VERIFIED');
 assert.equal(x.images.result,'PARTIAL');
 assert.equal(x.images.reviewed_24_contexts,null);
 assert.equal(x.images.scheduled_host_mode,'UNPROVEN');
 const reviews=evidence['image-release'].images.flatMap(x=>
  ['dated_brief','permanent_story'].flatMap(context=>['desktop','mobile'].map(device=>({
   target_id:x.story_id+':'+context+':'+device,result:'PASS',
   inspection_method:'semantic_pixel_inspection',screenshot_sha256:'e'.repeat(64),
   accepted_image_sha256:x.sha256,small_text_legible:true,
   no_clipping_overlap_pseudotext:true,story_mechanism_correct:true}))));
 evidence['image-context-verification']={schema_version:'external-image-element24-verification-v1',
  result:'VISUAL_24_VERIFIED',expected_targets:24,captured_targets:24,
  reviewed_pass:24,defects:[],automatic_screenshot_count_not_visual_pass:true};
 evidence['image-context-reviews']={schema_version:'external-image-element24-semantic-review-v7',
  edition_date:date,reviews};
 const y=compileDailyReports({cycleDate:'2026-10-11',evidence,
  hashes:{'image-job':'d'.repeat(64),'image-context-reviews':'a'.repeat(64)}});
 assert.equal(y.images.result,'SUCCESS');
 assert.equal(y.images.reviewed_24_contexts,24);
 evidence['image-context-reviews'].reviews[0].accepted_image_sha256='f'.repeat(64);
 assert.equal(compileDailyReports({cycleDate:'2026-10-11',evidence,
  hashes:{'image-job':'d'.repeat(64)}}).images.reviewed_24_contexts,null);
 assert.equal(x['daily-rollup'].combined_result,'PARTIAL');
});
test('stale previous-day state never contaminates current-cycle reports',()=>{
 const x=compileDailyReports({cycleDate:'2026-10-11',
  evidence:{'compiler-state':{edition_date:'2026-10-11',state:'SHADOW_VERIFIED'},
   'image-release':{edition_date:'2026-10-11',result:'RELEASED_VERIFIED'}}});
 assert.equal(x.compiler.execution,'NO_START_RECEIPT');
 assert.equal(x.images.execution,'NO_START_RECEIPT');
});
test('workflow cannot trigger publisher, generate content, enable AI tasks, or target protected main',()=>{
 const w=fs.readFileSync('.github/workflows/daily-operations-report.yml','utf8');
 assert.match(w,/operations-reports/);
 assert.match(w,/America\/Chicago/);
 assert.match(w,/compile-daily-aar\.mjs/);
 assert.match(w,/if \[ ! -d daily \]; then/);
 assert.match(w,/NO.?START.?RECEIPT|Reconcile previous 14 cycles/);
 // Incoming workflow_run notification is allowed; this reporter must never dispatch or deploy.
 assert.match(w,/workflow_run:\s*\n\s*workflows:\s*\[external-image-only-replacement\]\s*\n\s*types:\s*\[completed\]/);
 assert.match(w,/push:\s*\n\s*branches: \[main\]/);
 assert.match(w,/external-image-packages\/\*\*\/reviews\/live\/image-element24\/semantic-reviews\.json/);
 assert.match(w,/docs\/after-action\/usage\/\*\.json/);
 const withoutInboundTrigger=w.replace(/^\s*workflows:\s*\[external-image-only-replacement\]\s*$/m,'');
 assert.doesNotMatch(withoutInboundTrigger,/\b(?:repository_dispatch|actions\/deploy-pages|render-shadow-images|image-only-replacement)\b/);
 assert.doesNotMatch(w,/\b(?:openai|codex|work-execution|genai)\b/i);
});

test('temp-staged source AAR helper stays present in the existing nonpublishing operations reporter',()=>{
 const yaml=fs.readFileSync('.github/workflows/daily-operations-report.yml','utf8');
 const compiler=fs.readFileSync('scripts/compile-daily-aar.mjs','utf8');
 const combined=fs.readFileSync('scripts/render-unified-production-aar.mjs','utf8');
 assert.match(compiler,/from '.\/oct27-source-readiness\.mjs'/);
 assert.match(combined,/from '.\/oct27-source-readiness\.mjs'/);
 assert.match(yaml,/cp scripts\/oct27-source-readiness\.mjs "\$tmp\/oct27-source-readiness\.mjs"/);
 assert.match(yaml,/cp scripts\/compile-daily-aar\.mjs/);
 assert.match(yaml,/cp scripts\/render-unified-production-aar\.mjs/);
 for(const name of ['source-route-coverage','source-item-census','source-qualification'])
   assert.ok(yaml.includes('shadow-runs/$edition/editorial/'+name+'.json'),name);
});

test('edition-scoped AAR separates route, index, retry and original video dates from full-content admission',()=>{
 const date='2026-10-30';
 const evidence={
  'compiler-state':{edition_date:date,execution_id:'oct30',state:'SHADOW_VERIFIED'},
  'image-job':{edition_date:date,editorial_context:{videos:[
    {title:'PBS interview',source:'PBS NewsHour',original_date:'2026-09-29T00:00:00Z'}]}},
  'source-route-coverage':{edition_date:date,counts:{registered:208,attempted:98,reachable:97,failures:1}},
  'source-item-census':{edition_date:date,counts:{attempted:87,candidates_found:7,
    no_eligible_items:68,blocked_or_error:12}},
  'source-item-retries':{edition_date:date,observed_retry_attempts:15,counts:{attempted:15,recovered_to_index_read:3}}
 };
 const r=compileDailyReports({cycleDate:'2026-10-29',evidence});
 assert.equal(r.compiler.source_discovery_evidence.enabled_routes_attempted,98);
 assert.equal(r.compiler.source_discovery_evidence.editorial_indexes_attempted,87);
 assert.equal(r.compiler.source_discovery_evidence.indexes_blocked_or_error,12);
 assert.equal(r.compiler.source_discovery_evidence.transient_index_retry_attempts,15);
 assert.match(r.compiler.source_discovery_evidence.classification,/NOT_FULL_ARTICLE_REVIEW/);
 assert.equal(r.compiler.selected_video_publication_dates[0].original_date,'2026-09-29T00:00:00Z');
 assert.match(renderMarkdown(r.compiler),/Source indexes blocked\/error/);
 assert.equal(r.images.task_id,'6ad6310597b0819096a8d0f1b46bffc9');
 const historical=compileDailyReports({cycleDate:'2026-10-18',evidence:{}});
 assert.equal(historical.images.task_id,'6acac88cff048191ba02e5b2bcb3becb');
});

test('Sites final byte proof supersedes stage-only evidence but not missing or altered final objects',()=>{
 const date='2026-12-16',cycleDate='2026-12-15',bundle='a'.repeat(64),jobSha='b'.repeat(64),source='c'.repeat(40);
 const base='https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/';
 const images=Array.from({length:6},(_,i)=>({story_id:'story-'+i,route:'briefs/images/'+date+'/'+i+'.png',sha256:String(i).repeat(64),delivery_url:base+'media/'+String(i).repeat(64)+'.png'}));
 const entries=Object.fromEntries(['index.html','latest.html','sources/index.html','data/media.json','briefs/'+date+'/index.html','briefs/'+date+'/trending-topics/index.html','briefs/'+date+'/audio/readiness.json','image-jobs/'+date+'/release.json','image-jobs/index.json',...images.map(i=>'stories/'+date+'/'+i.story_id+'/index.html')].map(k=>[k,'f'.repeat(64)]));
 for(const i of images)entries[i.route]=i.sha256;
 const e={
  'compiler-state':{edition_date:date,execution_id:'r',state:'SHADOW_VERIFIED',bundle:{status:'BUNDLE_READY',digest:bundle},reader_parity:{result:'PASS'}},
  'compile-receipt':{edition_date:date,result:'PASS',bundle_sha256:bundle},
  'image-job':{edition_date:date,source:{commit_sha:source,bundle_sha256:bundle}},
  'image-release':{edition_date:date,result:'RELEASED_VERIFIED',deployed_pages_url:base,original_bundle_sha256:bundle,original_source_commit_sha:source,immutable_job_sha256:jobSha,protected_oct8_objects_verified:17,verified_at:'2026-12-16T06:08:00Z',images},
  'image-manifest':{edition_date:date,job_sha256:jobSha,images:images.map(i=>({...i,accepted_locked:true}))}
 };
 const run=()=>compileDailyReports({cycleDate,evidence:e,hashes:{'image-job':jobSha}}).compiler;
 assert.equal(run().publication,'PARTIAL');
 e['recovery-receipt']={edition_date:date,sites_final_live_verification:{stage:'final',history:'d'.repeat(40),selector_commit:'e'.repeat(40),sequence:3,checked_at:'2026-12-16T06:20:00Z',entries,passed:Object.keys(entries).length,expected:Object.keys(entries).length}};
 assert.equal(run().publication,'VERIFIED');
 assert.equal(run().sites_final_byte_verification.proof_scope,'FINAL_SELECTOR_BYTES_ONLY');
 entries[images[0].route]='f'.repeat(64);
 assert.equal(run().publication,'PARTIAL');
 entries[images[0].route]=images[0].sha256;
 e['recovery-receipt'].sites_final_live_verification.stage='images';
 assert.equal(run().publication,'PARTIAL');
});
test('Cutover reporter no longer reads Git PNGs or runs legacy release audits',()=>{
 const wf=fs.readFileSync('.github/workflows/daily-operations-report.yml','utf8');
 assert.doesNotMatch(wf,/package-offline-unified-aar\.mjs|continuity\/release_audit\.py|continuity\/split_delivery\.py|storage-review\.py|actions\/upload-artifact/);
 assert.match(wf,/continuity\/storage_status\.py/);
});
