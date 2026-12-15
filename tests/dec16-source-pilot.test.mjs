import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEditorialResearchPlan,sourcePilot} from '../operations/editorial-research-plan.mjs';
import {renderSourcesExperience} from '../compiler/source-transparency.mjs';
const registry=JSON.parse(readFileSync('config/resource-registry.json','utf8'));
const plan=editionDate=>buildEditorialResearchPlan({registry,editionDate});
for(let day=16;day<=22;day++){
 test('Trial has matching discovery routes in both lanes on December '+day,()=>{
  const date='2026-12-'+day;
  const brief=plan(date),top=sourcePilot(date,'top10');
  assert.equal(top.scan_date,'2026-12-'+(day-1));
  assert.equal(brief.source_pilot.lane,'brief');
  assert.deepEqual(brief.source_pilot.resources,top.resources);
  assert.equal(top.resources.length,21);
  for(const k of ['id','url','name'])assert.equal(new Set(top.resources.map(r=>r[k])).size,21);
  assert.deepEqual(['Agent Skills','Watchlist','Top 10','Video','Research','Podcast'].map(k=>top.resources.filter(r=>r.section===k).length),[3,3,4,4,4,3]);
  for(const r of top.resources){
   assert.equal(new URL(r.url).protocol,'https:');
   assert.equal(r.inspection_status,'NOT_YET_RECORDED');
   assert.equal(r.top10_role==='attention_when_explicitly_measured',r.section==='Top 10');
   assert.ok(!brief.resources.some(x=>x.resource_id===r.id));
  }
 });
}
test('Pilot does not run outside seven editions',()=>{
 for(const date of ['2026-12-15','2026-12-23']){
  assert.equal(plan(date).source_pilot,undefined);
  assert.equal(sourcePilot(date,'top10'),null);
 }
});
test('Public trial directory has one link per route',()=>{
 const section=renderSourcesExperience(registry).split('id="dec16-source-pilot"')[1].split('</section>')[0];
 assert.equal(section.match(/target="_blank" rel="noopener noreferrer"/g).length,21);
 for(const r of sourcePilot('2026-12-16','brief').resources)
  assert.equal(section.split('href="'+new URL(r.url).href+'" target="_blank" rel="noopener noreferrer">'+r.name+'</a>').length,2);
});
