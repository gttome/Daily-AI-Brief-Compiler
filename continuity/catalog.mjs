// Derive a small release catalog from a verified public history snapshot only.
// Run outside the publisher. No operations-report content is executed.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {gzipSync} from 'node:zlib';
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
 try{auditCurrent(dest,catalog)}
 catch{console.warn('::warning::Optional bounded rehearsal unavailable. Disregard older receipts.')}
 console.log(catalog.phase,head,catalog.items,'items in',months.length,'verified monthly files');
}

// Existing post-release reporter copies this module alone. Keep the additional
// observation offline and independent of publication and archive reconciliation.
export const baseline='1c79a3ebee69546afe3c9f8b114b239affac05e7';
const homePaths=['index.html','latest.html','latest.md'];
const sum=rows=>rows.reduce((n,x)=>n+x.bytes,0);
export function treeAt(ref){
 assert.match(ref,/^[a-f0-9]{40}$/);
 const entries=new Map();
 for(const line of git('ls-tree','-rlz',ref,'site/').toString().split('\0').filter(Boolean)){
  const match=/^100(?:644|755) blob ([0-9a-f]{40}) +([0-9]+)\tsite\/(.+)$/.exec(line);
  assert.ok(match,'Unexpected file type or malformed path');
  entries.set(match[3],{oid:match[1],bytes:Number(match[2])});
 }
 assert.ok(entries.size);
 return entries;
}

export function mediaBudget(day,images,audio){
 assert.equal(images.edition_date,day);
 assert.equal(images.result,'RELEASED_VERIFIED');
 assert.equal(audio.date,day);
 assert.equal(images.images.length,6);
 assert.equal(new Set(images.images.map(i=>i.story_id)).size,6);
 assert.equal(new Set(images.images.map(i=>i.route)).size,6);
 const valid=r=>Number.isSafeInteger(r.bytes)&&r.bytes>0&&/^[a-f0-9]{64}$/.test(r.sha256);
 const pins=images.images.filter(i=>Object.hasOwn(i,'delivery_url'));
 for(const i of images.images){
  assert.ok(valid(i)&&/^[\w-]+$/.test(i.story_id));
  assert.ok(i.route.startsWith('briefs/images/'+day+'/')&&/^[\w-]+\.png$/.test(i.route.slice(25)));
 }
 for(const i of pins){
  const commit=images.staged_package_head;
  assert.match(commit,/^[a-f0-9]{40}$/);
  assert.equal(i.delivery_url,'https://raw.githubusercontent.com/gttome/Daily-AI-Brief-Compiler/'+commit+
   '/external-image-packages/'+day+'/images/'+i.story_id+'.png');
 }
 const release=audio.audio_release;
 if(release!=null){
  assert.equal(release.date,day);
  const rows=release.assets;
  assert.ok(Array.isArray(rows)&&rows.length>0&&rows.length<=200);
  assert.equal(new Set(rows.map(r=>r.path)).size,rows.length);
  assert.equal(new Set(rows.map(r=>r.name)).size,rows.length);
  for(const r of rows){
   assert.ok(valid(r)&&/^[\w-]+\.mp3$/.test(r.name));
   assert.match(r.path,/^(?:[a-f0-9]{24}|podcasts\/(?:transitions\/)?[a-z0-9-]+)\.mp3$/);
   assert.ok(['short','full','chapter','podcast','deepDive','prompt','choice','transition'].includes(r.kind));
  }
  for(const kind of ['short','full','podcast','deepDive']){
   assert.equal(rows.filter(x=>x.kind===kind).length,['short','full'].includes(kind)?1:6);
  }
  assert.ok(sum(rows)<=700000000);
  const canonical=rows.map(r=>Object.fromEntries(Object.keys(r).sort().map(k=>[k,r[k]])));
  assert.equal(release.tag,'audio-'+day+'-'+digest(JSON.stringify(canonical)).slice(0,20));
 }
 return {pinned_images:pins.length,pinned_bytes:sum(pins),image_bytes:sum(images.images),
  audio_assets:release?.assets.length??0,audio_bytes:sum(release?.assets??[]),
  full_reads:audio.source_recordings??null,private_reads:audio.private_source_recordings??null};
}

export function observe(catalog,archive,base,now,read){
 const day=catalog.edition;
 assert.equal(catalog.publication_authority,false);
 const rows=archive.stories.filter(x=>x.brief_date===day);
 assert.deepEqual(['Article','Video','Podcast'].map(k=>rows.filter(r=>r.content_type===k).length),[6,2,2]);
 const images=JSON.parse(read('image-jobs/'+day+'/release.json'));
 const audio=JSON.parse(read('briefs/'+day+'/audio/readiness.json'));
 const media=mediaBudget(day,images,audio);
 for(const row of images.images){
  if(!row.delivery_url)assert.equal(now.get(row.route)?.bytes,row.bytes);
 }
 const recent=[...new Set(archive.stories.map(r=>r.brief_date))].sort().reverse().slice(0,30);
 assert.equal(recent[0],day);
 const window={schema:'brief-window-v1',history:catalog.history,edition:day,
  dates:recent.map(date=>({date,items:archive.stories.filter(r=>r.brief_date===date).map(r=>[r.story_id,r.headline,r.url])}))};
 for(const item of window.dates)assert.ok(now.has('briefs/'+item.date+'/index.html'));
 const home=Object.fromEntries(homePaths.map(p=>{
  const bytes=read(p);
  assert.equal(bytes.length,now.get(p).bytes);
  assert.ok(bytes.includes(day),p+' stale');
  return [p,{bytes:bytes.length,sha256:digest(bytes)}];
 }));
 const missing=[...base.keys()].filter(p=>!now.has(p));
 const changed=[...base].filter(([p,x])=>now.has(p)&&now.get(p).oid!==x.oid&&!homePaths.includes(p));
 const added=[...now].filter(([p])=>!base.has(p));
 const total=sum([...now.values()]);
 const fixed=sum([...base.values()])-sum(homePaths.map(p=>base.get(p)));
 const candidate=fixed+sum(Object.values(home))+Buffer.byteLength(JSON.stringify(window)+'\n');
 const fallback=970000000-total-media.audio_bytes-media.pinned_bytes;
 const receipt={schema:'brief-bounded-v1',publication_authority:false,history:catalog.history,edition:day,
  baseline,baseline_paths:base.size,missing_paths:missing.length,changed_outside_home:changed.length,
  extra_paths:added.length,extra_path_bytes:sum(added.map(([,v])=>v)),
  actual_bytes:total,reader_margin:970000000-total,final_margin:1000000000-total,
  home,window_days:recent.length,window_sha256:digest(JSON.stringify(window)+'\n'),
  projected_home_overlay_bytes:candidate,overlay_within_target:candidate<=964807579,
  media,local_media_margin_before_overhead:fallback,
  fallback_alert:fallback<0||media.audio_assets===0||media.pinned_images!==6,
  scope:'Home overlay only. New routes and changes outside home require separate delivery. No capacity credit.'};
 return {receipt,window};
}

// Dry-run packing is part of the existing reporter. Only counts and digests
// are emitted. Dated documents are never written to operations-reports.
export function editionPack(catalog,archive,base,now,read){
 const encode=x=>Buffer.from(JSON.stringify(x)+'\n');
 const sha=digest;
 const {receipt,window}=observe(catalog,archive,base,now,read);


 const day=catalog.edition;
 const prefix='briefs/'+day+'/';
 const routes=archive.stories.filter(x=>x.brief_date===day).map(r=>r.url.slice(1)+'index.html');
 const names=[...Object.keys(receipt.home),prefix+'index.html',prefix+'trending-topics/index.html',...routes];
 const audio=JSON.parse(read(prefix+'audio/readiness.json'));
 assert.match(audio.manifest,/^edition-[0-9a-f]{16}\.js$/);
 names.push(prefix+'audio/'+audio.manifest);
 assert.equal(new Set(names).size,16);
 const bundle={};
 function add(p,b){bundle[p]={digest:sha(b),body:b.toString('base64')}}
 for(const p of names){
  assert.ok(!p.includes('..')&&/^[\w./-]+$/.test(p)&&now.has(p));
  const bytes=read(p);
  assert.ok(Buffer.isBuffer(bytes)&&bytes.length>0);
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(blob,now.get(p).oid,'Snapshot mismatch '+p);
  if(catalog.entries[p])assert.equal(sha(bytes),catalog.entries[p]);
  add(p,bytes);
 }
 add('window.json',encode(window));
 const data=encode(bundle);
 assert.ok(data.length<=32*1024*1024);
 const packed=gzipSync(data);
 const routesByHash=Object.fromEntries(Object.entries(bundle).map(([name,x])=>[name,x.digest]));
 return {packed,routesByHash,receipt:{...receipt,package_bytes:packed.length,
  package_sha256:digest(packed),package_files:Object.keys(bundle).length}};
}

// Three distinct consecutive completed editions, never three checks of one date.
// A transport observation cannot authorize a cutover or prove offsite recovery.
export function transportWindow(day,fetchDay){
 const observations=[];
 for(let lag=0;lag<3;lag++){
  const d=new Date(Date.parse(day+'T00:00:00Z')-lag*86400000).toISOString().slice(0,10);
  let status='UNKNOWN';
  try{
   const {bounded:b,storage:s,continuity:c,combined:a}=fetchDay(d);
   const checks=[b.edition===d,c.edition===d,s.edition===d,a.edition_date===d,
    /^[0-9a-f]{40}$/.test(c.history),c.history===s.history,c.history===b.history,
    a.compiler_verified===true,a.images_released===true,b.publication_authority===false,
    b.missing_paths===0,b.overlay_within_target===true,b.package_files===17,
    /^[0-9a-f]{64}$/.test(b.package_sha256),b.media.pinned_images===6,c.pinned_pngs===6,
    s.pinned_images===6,b.media.audio_assets>0,b.media.audio_bytes>0,
    b.media.audio_bytes===s.audio_release_bytes,s.audio_tag===c.released_audio,
    typeof s.audio_tag==='string'&&s.audio_tag.startsWith('audio-'+d+'-'),
    b.actual_bytes===s.site_bytes&&s.site_bytes>0&&s.site_bytes<=1000000000];
   status=checks.every(Boolean)?'OBSERVED':'CHECK';
  }catch{/* Missing, malformed or stale data cannot count as a pass. */}
  observations.push({edition:d,status});
 }
 const gap=observations.findIndex(o=>o.status!=='OBSERVED');
 return {observations,consecutive:gap===-1?3:gap,publication_authority:false};
}

export function safetySnapshot(dest,catalog){
 const json=(dir,name)=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
 const receipt=json(dest,'bounded'),storage=json(dest,'storage');
 if(receipt.history!==catalog.history||storage.history!==catalog.history)throw Error('Stale history');
 const series=transportWindow(catalog.edition,d=>{
  const cycle=new Date(Date.parse(d+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  const dir=path.join(path.dirname(dest),cycle);
  return Object.fromEntries(['bounded','storage','continuity','combined'].map(k=>[k,json(dir,k)]));
 });
 const alerts=[];
 if(receipt.missing_paths)alerts.push('HISTORY_GAP');
 if(receipt.fallback_alert)alerts.push('LOCAL_FALLBACK_AT_RISK');
 if(!receipt.overlay_within_target)alerts.push('OVERLAY_TARGET');
 if(storage.estimated_days<=14)alerts.push('CAPACITY');
 if(series.consecutive<3)alerts.push('TRANSPORT_WINDOW_INCOMPLETE');
 if(storage.backup_verified!==true)alerts.push('CHECK_PRIVATE_RECOVERY_RECEIPT');
 const result={schema:'brief-safety-v1',edition:catalog.edition,history:catalog.history,
  publication_authority:false,alerts,transport_window:series,actual_site_bytes:receipt.actual_bytes,
  reader_margin:receipt.reader_margin,final_margin:receipt.final_margin,
  fallback_margin_before_overhead:receipt.local_media_margin_before_overhead,
  forecast_days:storage.estimated_days,observed_growth:storage.growth_bytes,
  repository_kib_delta:storage.repo_kib_delta,review_bytes:storage.review_bytes??null,
  recovery:'Private verification is separate. Never infer coverage from a public release.'};
 const file=path.join(dest,'safety.json'),bytes=JSON.stringify(result,null,2)+'\n';
 if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==bytes){
  const tmp=file+'.tmp';
  fs.writeFileSync(tmp,bytes,{flag:'wx'});fs.renameSync(tmp,file);
 }
 console.log('SAFETY',catalog.edition,series.consecutive,'consecutive transport observations',alerts.join(','));
}

function auditCurrent(dest,catalog){
 const ref=catalog.history;
 const read=p=>git('show',ref+':site/'+p);
 const {receipt,routesByHash}=editionPack(catalog,JSON.parse(read('data/archive-index.json')),treeAt(baseline),treeAt(ref),read);
 const file=path.join(dest,'bounded.json');
 const bytes=JSON.stringify(receipt,null,2)+'\n';
 if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==bytes){
  const temp=path.join(path.dirname(file),".bounded-"+process.pid);
  try{fs.writeFileSync(temp,bytes,{flag:'wx'});fs.renameSync(temp,file)}
  finally{fs.rmSync(temp,{force:true})}
 }
 if(receipt.missing_paths||receipt.fallback_alert||!receipt.overlay_within_target||receipt.reader_margin<1500000)
  console.warn('::warning::Inspect bounded.json for '+catalog.edition+' before relying on fallback or projected capacity');
 try{recordDelivery(dest,deliveryRecord(catalog,receipt,routesByHash),gitAncestor)}
 catch{console.warn('::warning::Delivery index unavailable. Retain the previous private reader.')}
 try{safetySnapshot(dest,catalog)}
 catch{console.warn('::warning::Safety summary incomplete. Check matching edition and revision before use.')}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)collect();

// The reporter persists identities only. Reconstruct content from trusted history.
export function deliveryRecord(catalog,receipt,routes){
 assert.equal(receipt.history,catalog.history);
 assert.equal(receipt.edition,catalog.edition);
 assert.equal(receipt.publication_authority,false);
 assert.equal(receipt.missing_paths,0);
 assert.ok(receipt.overlay_within_target&&receipt.reader_margin>=0&&receipt.final_margin>=0);
 assert.equal(Object.keys(routes).length,17);
 assert.equal(routes['window.json'],receipt.window_sha256);
 return {schema:'brief-delivery-v1',publication_authority:false,edition:catalog.edition,
  history:catalog.history,routes,months:catalog.months,entries:catalog.entries,
  audio:catalog.released_audio,pinned_images:catalog.pinned_pngs};
}
function gitAncestor(old,next){
 git('merge-base','--is-ancestor',old,next);
}
export function recordDelivery(dest,record,ancestor){
 const folder=path.join(path.dirname(dest),'continuity-index');
 const file=path.join(folder,'current.json');
 const data=JSON.stringify(record)+'\n';
 assert.match(record.history,/^[a-f0-9]{40}$/);
 if(fs.existsSync(file)){
  const old=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(old.schema,record.schema);
  assert.match(old.history,/^[a-f0-9]{40}$/);
  assert.ok(old.edition<=record.edition,'Stale edition');
  if(old.history===record.history)assert.deepEqual(old,record);
  else ancestor(old.history,record.history);
 }
 // Both files are published together by the existing single Git commit.
 for(const target of [path.join(dest,'delivery.json'),file]){
  if(fs.existsSync(target)&&fs.readFileSync(target,'utf8')===data)continue;
  const tmp=path.join(path.dirname(target),'.delivery-'+process.pid);
  try{fs.writeFileSync(tmp,data,{flag:'wx'});fs.renameSync(tmp,target)}
  finally{fs.rmSync(tmp,{force:true})}
 }
}
