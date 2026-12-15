// Derive a small release catalog from a verified public history snapshot only.
// Run outside the publisher. No operations-report content is executed.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const digest=b=>createHash('sha256').update(b).digest('hex');
export function splitIndex(rows){
 const groups=new Map(),ids=new Set(),urls=new Set();
 for(const row of rows){
  const {brief_date:d,url,story_id:id}=row;
  assert.match(d,/^20\d\d-\d\d-\d\d$/);
  assert.equal(new Date(d).toISOString().slice(0,10),d);
  assert.ok(typeof id==='string'&&id&&!ids.has(id),'Missing or duplicated item ID');
  assert.ok(/^\/(stories|videos|podcasts)\/20\d\d-\d\d-\d\d\/[\w.-]+\/$/.test(url)&&
    url.split('/')[2]===d&&!url.includes('..')&&!urls.has(url),'Unexpected archive route '+url);
  ids.add(id);urls.add(url);
  const key=d.slice(0,7);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(row);
 }
 assert.ok(groups.size);
 return [...groups].sort(([a],[b])=>b.localeCompare(a)).map(([month,items])=>{
  const content=JSON.stringify(items)+'\n';
  return {month,sha256:digest(content),bytes:Buffer.byteLength(content),items:items.length,content};
 });
}
export function build(head,paths,read){
 assert.match(head,/^[a-f0-9]{40}$/);
 const days=[...paths].map(p=>p.match(/^briefs\/(20\d\d-\d\d-\d\d)\/index.html$/)?.[1]).filter(Boolean).sort();
 const day=days.at(-1);
 assert.ok(day);
 const images=JSON.parse(read('image-jobs/'+day+'/release.json'));
 const audio=JSON.parse(read('briefs/'+day+'/audio/readiness.json'));
 assert.equal(images.edition_date,day);assert.equal(images.result,'RELEASED_VERIFIED');
 assert.equal(images.images.length,6);assert.equal(audio.date,day);
 const index=JSON.parse(read('data/archive-index.json'));
 const months=splitIndex(index.stories);
 for(const row of index.stories){
  assert.ok(paths.has(row.url.slice(1)+'index.html'),row.url);
  assert.ok(paths.has('briefs/'+row.brief_date+'/index.html'));
 }
 const entrypoints=['index.html','latest.html','briefs/'+day+'/index.html','briefs-archive/index.html',
   'data/archive-index.json','feed.json','feed.xml','daily-feed.xml','sources/index.html','subscribe/index.html',
   'briefs/'+day+'/trending-topics/index.html','briefs/'+day+'/audio/'+audio.manifest];
 assert.match(audio.manifest,/^edition-[0-9a-f]{16}\.js$/);
 const hashes=Object.fromEntries(entrypoints.map(p=>[p,digest(read(p))]));
 const records=months.map(({content,...meta})=>meta);
 const bound=Date.parse(day+'T00:00:00Z')-86400000;
 const cycle=new Date(bound).toISOString().slice(0,10);
 const catalog={schema:'brief-continuity-v1',phase:'SHADOW_ONLY',publication_authority:false,
  edition:day,cycle,history:head,editions:days.length,files:paths.size,items:index.stories.length,
  released_audio:audio.audio_release?.tag??null,pinned_pngs:images.images.filter(i=>i.delivery_url).length,
  entries:hashes,months:records};
 return {catalog,months};
}
function git(...a){return execFileSync('git',a,{maxBuffer:128*1024*1024})}
export function collect(){
 const head=git('rev-parse','refs/remotes/origin/shadow-pages-history').toString().trim();
 const paths=new Set(git('ls-tree','-rz','--name-only',head,'site/').toString().split('\0').filter(Boolean).map(p=>p.slice(5)));
 const {catalog,months}=build(head,paths,p=>git('show',head+':site/'+p));
 const dest=path.join('daily',catalog.cycle);
 const aar=JSON.parse(fs.readFileSync(path.join(dest,'combined.json')));
 assert.equal(aar.edition_date,catalog.edition);
 assert.equal(aar.compiler_verified,true);
 assert.equal(aar.images_released,true);
 // Only public discovery metadata. Never export narration text or private material.
 const folder='daily/continuity-index';
 fs.mkdirSync(folder,{recursive:true});
 for(const item of months){
  const file=path.join(folder,item.month+'.json');
  if(!fs.existsSync(file)||digest(fs.readFileSync(file))!==item.sha256)fs.writeFileSync(file,item.content);
  assert.equal(digest(fs.readFileSync(file)),item.sha256);
 }
 const manifest=path.join(dest,'continuity.json');
 fs.writeFileSync(manifest,JSON.stringify(catalog,null,2)+'\n');
 console.log(catalog.phase,head,catalog.items,'items in',months.length,'verified monthly files');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)collect();
