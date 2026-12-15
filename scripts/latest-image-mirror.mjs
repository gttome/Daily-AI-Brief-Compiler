import {attachZoom} from './pinned-images.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
export function mirrorLatest(latest,dated,date,images){
 assert.match(date,/^20\d\d-\d\d-\d\d$/);
 assert.equal(images.length,6);
 const pending='/briefs/images/'+date+'/illustration-pending.svg';
 if(!latest.includes(pending))return latest;
 const seen=new Set();
 function tag(html,row){
  const marker='data-story-url="/stories/'+date+'/'+row.story_id+'/"';
  const parts=html.split(marker);
  assert.equal(parts.length,2,'Missing or duplicate article identity');
  const block=parts[1].split('data-feedback-story-id="')[0];
  const tags=block.match(/<img\b[^>]*>/g)||[];
  assert.equal(tags.length,1);
  return tags[0];
 }
 let result=latest;
 for(const row of images){
  assert.match(row.sha256,/^[0-9a-f]{64}$/);
  assert(row.route.startsWith('briefs/images/'+date+'/')&&!row.route.includes('..'));
  const before=tag(latest,row),after=tag(dated,row);
  assert(before.includes(pending));
  assert(after.includes('src="'+(row.delivery_url||'https://gttome.github.io/Daily-AI-Brief-Compiler/'+row.route+'?v='+row.sha256.slice(0,12))+'"'));
  assert.equal(latest.split(before).length,2);
  seen.add(row.route);
  result=result.replace(before,()=>after);
 }
 assert.equal(seen.size,6);
 assert(!result.includes(pending));
 return images.every(r=>r.delivery_url)?attachZoom(result,images):result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const root='build/patched/',route='latest.html',date='2026-12-12';
 const release=JSON.parse(fs.readFileSync(root+'image-jobs/'+date+'/release.json'));
 assert.equal(release.result,'RELEASED_VERIFIED');
 assert.equal(release.edition_date,date);
 const old=fs.readFileSync(root+route,'utf8');
 assert.equal(hash(old),'a7e3fdd46d3e329f92297b52d480a9b85694e8651f7462ab8edbc9794528c94d');
 const next=mirrorLatest(old,fs.readFileSync(root+'briefs/'+date+'/index.html','utf8'),date,release.images);
 assert.notEqual(next,old);
 for(const row of release.images)assert.equal(hash(fs.readFileSync(root+row.route)),row.sha256);
 fs.writeFileSync(root+route,next);
 fs.writeFileSync('build/reading-copy-receipt.json',JSON.stringify({schema_version:'latest-six-v1',result:'PASS',
  files_changed:1,changed:[{route,current_sha256:hash(next)}]}));
}
