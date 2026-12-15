import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pinned,publicImage,rewritePage,siteBase} from '../scripts/pinned-images.mjs';
import {planImageElementTargets} from '../scripts/capture-image-element24.mjs';
import {releaseScenario} from '../scripts/release-capacity.mjs';
import os from 'node:os';
import path from 'node:path';

const date='2026-12-16',sha='a'.repeat(40);
const images=['01','02','10','11','12','14'].map((n,i)=>{
 const story_id='article-'+i,route='briefs/images/'+date+'/dab-edition-'+date+'-m'+n+'.png';
 return {story_id,route,sha256:n.repeat(32),url:siteBase+route+'?v='+n.repeat(6),delivery_url:pinned(date,story_id,sha,n.repeat(32))};
});
test('only the reviewed commit, day and story resolve. Historical routes stay local',()=>{
 for(const r of images){
  assert.equal(publicImage(r,date,sha),r.delivery_url);
  const {delivery_url,...local}=r;
  assert.equal(publicImage(local,date,sha),r.url);
  for(const value of [r.delivery_url+'?x',r.delivery_url.replace(r.sha256,'main'),images[(images.indexOf(r)+1)%6].delivery_url])
   assert.throws(()=>publicImage({...r,delivery_url:value},date,sha));
 }
 assert.throws(()=>pinned(date,'../outside',sha));
});
test('a single checked URL serves the article, social previews and full-size viewer',()=>{
 const r=images[0],article='<head><meta content="'+r.url+'"><meta content="'+r.url+'"><script type="application/ld+json">{"image":"'+r.url+'"}</script></head><body><img src="'+r.url+'" alt="Exact text"></body>';
 const result=rewritePage(article,images,true);
 assert.ok(!result.includes(r.url)&&result.includes('alt="Exact text"')&&result.includes('data-pinned-viewer'));
 assert.equal(result.split(r.delivery_url).length-1,5);
 assert.throws(()=>rewritePage(article+article,images,true));
 assert.throws(()=>rewritePage(article,images,false));
});
test('planned pixel checks cover 24 exact placements with the pinned assets',()=>{
 const job={edition_date:date,schema_version:'external-compiler-image-job-v1',stories:images.map((r,i)=>({
  story_id:r.story_id,permanent_url:siteBase+'stories/'+date+'/'+r.story_id+'/',
  complete_compiler_story:{focus:['Technical AI Engineering','Applied Generative AI for Knowledge Workers','Agents for Everyone'][i>>1]}
 }))};
 const manifest={edition_date:date,schema_version:'external-compiler-image-package-v1',images:images.map(r=>({...r,width:1200,height:630,accepted_locked:true,alt_text:'Reviewed explanation',visual_review:{result:'PASS',inspected_png_sha256:r.sha256}}))};
 const prepared={images,edition_date:date,staged_package_head:sha};
 const targets=planImageElementTargets({job,manifest,prepared});
 assert.equal(targets.length,24);
 for(const i of images)assert.equal(targets.filter(t=>t.image_url===i.delivery_url).length,4);
 assert.throws(()=>planImageElementTargets({job,manifest,prepared:{...prepared,staged_package_head:'invalid'}}));
});
test('forecast keeps historical bytes and budgets both local fallback types',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'pinned-scenario-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 function write(f,obj){const p=path.join(root,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(obj))}
 write('briefs/'+date+'/audio/readiness.json',{audio_release:{assets:[{bytes:40000000}]}});
 write('image-jobs/'+date+'/release.json',{images:images.map(i=>({...i,bytes:700000}))});
 const s=releaseScenario(root,[date],900000000,970000000);
 assert.equal(s.available_after_model,70000000);
 assert.equal(s.samples[0].delivered,4200000);
 assert.ok(s.next_local_fallback_margin<25800000);
});
