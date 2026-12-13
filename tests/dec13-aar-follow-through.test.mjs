import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {measurePages} from '../scripts/check-pages-budget.mjs';
import {editionImprovementEvidence,renderEditionImprovementEvidence} from '../scripts/edition-improvement-evidence.mjs';
import {controller} from '../operations/brief-continuity.mjs';
const d='2026-12-14';
test('final artifact reports exact bytes and the largest audio before enforcing the limit', t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pages-audit-'));
 t.after(()=>fs.rmSync(dir,{force:true,recursive:true}));
 fs.writeFileSync(path.join(dir,'index.html'),'0123');
 fs.writeFileSync(path.join(dir,'a.mp3'),'012345');
 fs.writeFileSync(path.join(dir,'b.enc'),'01');
 const r=measurePages(dir,'reader',12);
 assert.equal(r.result,'PASS'); assert.equal(r.site_bytes,12);
 assert.deepEqual(r.largest_audio,[{path:'a.mp3',bytes:6},{path:'b.enc',bytes:2}]);
 assert.equal(measurePages(dir,'reader',11).result,'OVER_BUDGET');
 fs.symlinkSync('index.html',path.join(dir,'link'));
 assert.throws(()=>measurePages(dir,'reader',12),/Non-regular/);
});
test('existing guard admits only a sourced failed Primary and one inactive exact checkpoint',()=>{
 const h='a'.repeat(40),state={edition_date:d,state:'RESEARCH',execution_id:'compiler-'+d};
 const i={editionDate:d,state,activeRun:false,expectedHead:h,observedHead:h,
  observedAt:'2026-12-14T03:00:00Z',ownership:{primary_active:false,pending_publication_pr:false,
   healthy_image_lease:false,recent_semantic_progress:false,writer:'existing_recovery_guard',checked_at:'2026-12-14T02:59:59Z'},
  primaryFailure:{edition_date:d,status:'failed',source_head:h,run_id:'scheduler-run',failing_step:'Saved research',
   evidence_ref:'https://chatgpt.com/c/receipt',completed_at:'2026-12-14T02:00:00Z'}};
 const result=controller(i);
 assert.equal(result.next,'RESUME_EXISTING_PRIMARY_RESEARCH_CHECKPOINT');
 assert.equal(result.guard_write_allowed,true);assert.equal(result.new_workers,0);
 assert.equal(result.primary_failure.run_id,'scheduler-run');
 for(const override of [{attempts:1},{activeRun:true},{observedHead:'b'.repeat(40)},{state:{...state,sealed_at:i.observedAt}},
  {primaryFailure:{...i.primaryFailure,status:'completed'}},{primaryFailure:{...i.primaryFailure,edition_date:'2026-12-13'}},
  {primaryFailure:{...i.primaryFailure,completed_at:'2026-12-14T03:01:00Z'}},{primaryFailure:null}]){
  assert.equal(controller({...i,...override}).guard_write_allowed,false,JSON.stringify(override));
 }
});
test('new AAR lanes count observed evidence without promoting day-only dates, playback, or related links',()=>{
 const publisher='Example', focus='Technical AI Engineering', url='https://example.com/review';
 const story={source:{publisher,url},focus};
 const evidence={'edition-bundle':{edition_date:d,stories:Array(6).fill(story),
  editorial_provenance:{selection_locked_at:'2026-12-14T03:00:00Z'},
  source_discovery_audit:{candidates:[{url,original_date:'2026-12-13'},{url:url+'/2',focus,original_published_at:'2026-12-13T18:00:00Z'}]},
  videos:[{url,title:'Example review',verification:{playback_verified:true}}],
  media_topic_review:{programs:[{program_url:url,review_method:'detailed_episode_notes',source_scope:'Publisher chapters'}]},
  watchlist:{new:[],updated:[],carried_forward:[{carry_reason:'No independently verified material change.'}]}
 },'recent-article-history':{'2026-12-13':Array(6).fill(story),'2026-12-04':Array(6).fill(story)},
 'trend-search-coverage':{edition_date:d,report_sha256:'bound',editorial_outcomes:[
 {topic_id:'a',outcome:'RELATED',related_url:url,reason:'A practical review, rather than the launch.'},
 {topic_id:'b',outcome:'RELATED',related_url:url+'/not-published',reason:'This is not linked to a selected story.'}]}};
 const top10={handoff_status:'RECEIVED_SNAPSHOT_BOUND',report_sha256:'bound',topic_dispositions:[
 {topic_id:'a',status:'SEARCHED_NOT_SELECTED'},{topic_id:'b',status:'NOT_EVIDENCED'}]};
 const r=editionImprovementEvidence(d,evidence,top10);
 assert.deepEqual(r.article_candidate_yield[focus],{considered:2,confirmed_within_24h:1,original_time_unknown:1});
 assert.deepEqual(r.rolling_article_publishers,{edition_count:2,publisher_counts:{example:12}});
 assert.deepEqual(r.selected_media_review_counts,{detailed_episode_notes:1});
 assert.equal(r.selected_media[0].playback_verified,true);
 assert.equal(r.top10_editorial_outcomes[0].status,'RELATED_ONLY');
 assert.equal(r.top10_editorial_outcomes[1].status,'NOT_EVIDENCED');
 assert.equal(r.usage.compiler_percent,null);
 assert.match(renderEditionImprovementEvidence(r),/0 new \/ 0 updated \/ 1 carried \/ 0 dropped/);
 assert.equal(editionImprovementEvidence('2026-12-13',evidence,top10),null);
 assert.equal(editionImprovementEvidence(d,{},{}).article_candidate_yield,null);
});
