import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEditorialResearchPlan} from '../operations/editorial-research-plan.mjs';
import {renderSourcesExperience} from '../compiler/source-transparency.mjs';

const registry=JSON.parse(readFileSync('config/resource-registry.json','utf8'));
const additions=
[
  "article-apple-ml-research",
  "article-cmu-school-news",
  "article-mit-technology-review-ai",
  "article-ai2-news",
  "article-pai-reports",
  "article-turing-institute-news",
  "article-oecd-ai-publications",
  "article-quantumblack-insights",
  "article-lilian-weng",
  "article-ahead-of-ai",
  "article-chip-huyen",
  "article-machine-learning-mastery",
  "article-marktechpost",
  "article-kdnuggets",
  "article-the-decoder",
  "article-axios-ai-plus",
  "podcast-exponential-view",
  "podcast-big-technology",
  "video-lex-fridman",
  "video-andrej-karpathy",
  "video-ai-explained",
  "video-matthew-berman"
];
test('December 16 source review has one public discovery route per admitted format',()=>{
 const html=renderSourcesExperience(registry);
 assert.equal(new Set(additions).size,22);
 for(const id of additions){
  const row=registry.resources.find(r=>r.resource_id===id);
  assert.ok(row?.enabled,id);
  assert.ok(html.includes(row.url.replaceAll('&','&amp;')),id);
  assert.match(row.notes,/Sample: https:/);
  assert.equal(registry.resources.filter(r=>r.url===row.url&&r.content_types.includes(row.content_types[0])).length,1,id);
 }
});
for(let day=16;day<=22;day++){
 const editionDate='2026-12-'+day;
 test('All 22 December 16 additions enter the '+editionDate+' research plan once',()=>{
  const plan=buildEditorialResearchPlan({registry,editionDate});
  for(const id of additions){
   const role=id.split('-')[0];
   assert.equal(plan.resources.filter(r=>r.resource_id===id&&r.roles.includes(role)).length,1,id);
   if(role==='video'){
    assert.equal(plan.video_source_sweep.registry_snapshot.filter(r=>r.resource_id===id).length,1,id);
    assert.equal(plan.video_candidate_worklist.routes.filter(r=>r.resource_id===id).length,1,id);
   }
  }
 });
}
