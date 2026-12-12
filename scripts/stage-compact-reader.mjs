import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root='build/patched/',changed=[];
const digest=data=>createHash('sha256').update(data).digest('hex');
function save(route,data){
 fs.writeFileSync(root+route,data);
 changed.push({route,current_sha256:digest(data)});
}
const dir='reader-assets/f130385a456b39b3/';
const assets=['js','css'].map(ext=>{
 const data=fs.readFileSync('edition-audio/player/reader.'+ext);
 const route=dir+'compact-'+digest(data).slice(0,16)+'.'+ext;
 save(route,data);
 return [dir+'reader.'+ext,route];
});
const help='Read along shows the spoken passage.';
const updated=fs.readFileSync('edition-audio/player/controls.html','utf8').split(help)[1].split(' During a video')[0];
assert(updated.includes('article heading'));
for(const route of ['index.html','latest.html','briefs/2026-12-12/index.html']){
 let html=fs.readFileSync(root+route,'utf8');
 assert(html.includes('briefs/2026-12-12/audio/edition-'));
 for(const [old,next] of assets){
  assert.equal(html.split(old).length,2);
  html=html.replace(old,next);
 }
 assert.equal(html.split(help).length,2);
 save(route,html.replace(help,help+updated));
}
fs.writeFileSync('build/reading-copy-receipt.json',JSON.stringify({schema_version:'compact-reader-v1',result:'PASS',files_changed:changed.length,changed},null,2));
