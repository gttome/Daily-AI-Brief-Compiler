import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {build,mediaBudget,observe} from '../continuity/catalog.mjs';
import {stage,switchTo,openEdition} from '../continuity/edition-store.mjs';
import {editionReader} from '../continuity/edition-reader.mjs';
const day='2026-12-15',ref='c'.repeat(40);
const digest=(s,alg='sha256')=>createHash(alg).update(s).digest('hex');
function fixture(revision='v1'){
 const data=new Map(),tree=new Map();
 function add(p,s=day+revision){
  const b=Buffer.from(s);data.set(p,b);
  tree.set(p,{bytes:b.length,oid:digest(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1')});
 }
 const images={result:'RELEASED_VERIFIED',edition_date:day,staged_package_head:ref,images:[]};
 const archive={stories:[]};
 for(let i=0;i<10;i++){
  const type=i<6?'stories':i<8?'videos':'podcasts';
  const url='/'+type+'/'+day+'/'+i+'/';
  archive.stories.push({story_id:'id'+i,brief_date:day,url,headline:'story '+i,
   content_type:i<6?'Article':i<8?'Video':'Podcast'});
  add(url.slice(1)+'index.html');
  if(i<6){
   const route='briefs/images/'+day+'/'+i+'.png';
   add(route,'png');
   images.images.push({route,story_id:'id'+i,bytes:3,sha256:digest('png')});
  }
 }
 const audio={date:day,manifest:'edition-aaaaaaaaaaaaaaaa.js'};
 const prefix='briefs/'+day+'/';
 add('image-jobs/'+day+'/release.json',JSON.stringify(images));
 add(prefix+'audio/readiness.json',JSON.stringify(audio));
 add('data/archive-index.json',JSON.stringify(archive));
 for(const p of ['index.html','latest.html','latest.md',prefix+'index.html',prefix+'trending-topics/index.html',
  prefix+'audio/'+audio.manifest,'briefs-archive/index.html','feed.json','feed.xml','daily-feed.xml',
  'sources/index.html','subscribe/index.html','legacy/foo.mp3'])add(p);
 const read=p=>data.get(p);
 const {catalog}=build(ref,new Set(tree.keys()),read);
 const base=new Map(tree);
 return {images,audio,archive,tree,base,data,args:[catalog,archive,base,tree,read]};
}
function temp(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'brief-package-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 return root;
}
test('stage is idempotent, overlays only current files and supports explicit rollback',t=>{
 const root=temp(t),f=fixture(),a=stage(root,...f.args);
 assert.equal(a.files.size,17);
 assert.equal(a.meta.receipt.publication_authority,false);
 assert.equal(stage(root,...f.args).key,a.key);
 assert.equal(fs.readdirSync(root).length,2);
 switchTo(root,a.key,null);
 const b=stage(root,...fixture('v2').args);
 assert.notEqual(b.key,a.key);
 assert.throws(()=>switchTo(root,b.key,null),/Stale/);
 assert.equal(openEdition(root).key,a.key);
 switchTo(root,b.key,a.key);switchTo(root,a.key,b.key);
 assert.equal(openEdition(root).key,a.key);
});
test('reject lost historical paths, mismatched home, excess bytes and missing article',t=>{
 const root=temp(t);
 for(const mutate of [f=>f.tree.delete('legacy/foo.mp3'),f=>f.data.set('index.html',Buffer.from(day+'xx')),
  f=>f.tree.set('large',{bytes:971000000}),f=>f.archive.stories.pop()]){
  const f=fixture();mutate(f);assert.throws(()=>stage(root,...f.args));
 }
 assert.deepEqual(fs.readdirSync(root),[]);
});
test('read through a missing or corrupt replica, fail closed on double loss',async t=>{
 const a=temp(t),b=temp(t),f=fixture();
 const {key,meta}=stage(a,...f.args);
 stage(b,...f.args);
 fs.writeFileSync(path.join(a,meta.pack),'corrupt');
 assert.throws(()=>switchTo(a,key,null));
 const call=(p,o)=>new Request('https://example.org/Daily-AI-Brief-Compiler/'+p,o);
 const get=editionReader([a,b],key,async(...args)=>{
  assert.deepEqual(args,[ref,'legacy/foo.mp3','GET','bytes=1-2']);
  return new Response('bc',{status:206});
 });
 for(const [p,v] of f.data)if(p.startsWith('stories/')||p==='index.html')
  assert.equal(await (await get(call(p))).text(),v.toString());
 assert.equal((await get(call(''))).status,200);
 assert.equal((await get(call('latest.html',{method:'HEAD'}))).body,null);
 assert.equal((await get(call('index.html',{method:'POST'}))).status,405);
 assert.equal((await get(call('a%2fb'))).status,404);
 assert.equal((await get(call('legacy/foo.mp3',{headers:{range:'bytes=1-2',cookie:'ignored'}}))).status,206);
 fs.unlinkSync(path.join(b,meta.pack));
 assert.equal((await editionReader([a,b],key)(call(''))).status,503);
});
test('30-day window omits older summaries only, all historical paths remain counted',()=>{
 const f=fixture();
 for(let i=1;i<=60;i++){
  const d=new Date(Date.parse(day)-86400000*i).toISOString().slice(0,10);
  f.archive.stories.push({brief_date:d,story_id:d,url:'/stories/'+d+'/x/',headline:d});
  f.tree.set('briefs/'+d+'/index.html',{bytes:10,oid:ref});
 }
 const {window,receipt}=observe(...f.args);
 assert.equal(window.dates.length,30);assert.equal(receipt.extra_paths,60);
 assert.equal(receipt.extra_path_bytes,600);
});
test('media receipts reject missing audio, wrong pin, private prefix and inconsistent tag',()=>{
 const {images,audio}=fixture();
 images.images[0].delivery_url='https://example.org/bad.png';
 assert.throws(()=>mediaBudget(day,images,audio));
 delete images.images[0].delivery_url;
 const rows=['short','full',...Array(6).fill('podcast'),...Array(6).fill('deepDive')].map((kind,i)=>({
  bytes:555,kind,name:i+'.mp3',path:'podcasts/'+i+'.mp3',sha256:digest('audio')}));
 audio.audio_release={assets:rows,date:day,tag:'audio-'+day+'-'+digest(JSON.stringify(rows)).slice(0,20)};
 assert.equal(mediaBudget(day,images,audio).audio_assets,14);
 rows[0].bytes++;assert.throws(()=>mediaBudget(day,images,audio));
 rows[0].path='private/1.mp3';assert.throws(()=>mediaBudget(day,images,audio));
 rows.pop();assert.throws(()=>mediaBudget(day,images,audio));
});

import {editionPack,deliveryRecord,recordDelivery,splitIndex} from '../continuity/catalog.mjs';
import {install,historyResolver} from '../continuity/delivery.mjs';
test('delivery reconstructs all routes and refuses mixed revisions and corrupted month data',t=>{
 const f=fixture(),root=temp(t),{receipt,routesByHash}=editionPack(...f.args);
 const record=deliveryRecord(f.args[0],receipt,routesByHash);
 const month=()=>Buffer.from(splitIndex(f.archive.stories)[0].content);
 const run=(r,m,prev)=>install(root,r,ref,f.base,f.tree,f.args[4],m,prev);
 const key=run(record,month,null);
 assert.equal(run(record,month,key),key);
 assert.throws(()=>run({...record,history:'d'.repeat(40)},month,key));
 assert.throws(()=>run({...record,routes:{}},month,key));
 assert.throws(()=>run(record,()=>Buffer.from('[]'),key));
 assert.throws(()=>run(record,month,null));
 assert.equal(openEdition(root).key,key);
 const dest=path.join(root,'cycle');
 fs.mkdirSync(dest);fs.mkdirSync(path.join(root,'continuity-index'));
 recordDelivery(dest,record);
 recordDelivery(dest,record);
 assert.throws(()=>recordDelivery(dest,{...record,edition:'2026-12-14'}));
 assert.throws(()=>recordDelivery(dest,{...record,history:'d'.repeat(40)},()=>{throw Error('fork')}));
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root,'continuity-index/current.json'))),record);
});
test('legacy media uses pinned blobs, ranges, HEAD and fails closed on bad bytes',async t=>{
 const f=fixture(),root=temp(t),{key}=stage(root,...f.args);
 const resolver=historyResolver(ref,f.tree,f.args[4]);
 const reader=editionReader([root],key,resolver);
 const p='legacy/foo.mp3';
 const get=(range,method='GET')=>reader(new Request('https://example.org/Daily-AI-Brief-Compiler/'+p,
  {headers:range?{range}:{},method}));
 assert.equal((await get(null,'HEAD')).headers.get('content-type'),'audio/mpeg');
 assert.equal((await get('bytes=2-5')).status,206);
 assert.equal(await (await get('bytes=-2')).text(),'v1');
 assert.equal((await get('bytes=99-')).status,416);
 assert.equal((await get('bytes=-0')).status,416);
 assert.equal(resolver('x',p,'GET').status,404);
 f.data.set(p,Buffer.alloc(f.tree.get(p).bytes));
 assert.equal((await get()).status,503);
});
test('calendar and WebAssembly preserve MIME during verified history failover',async t=>{
 const f=fixture(),root=temp(t),{key}=stage(root,...f.args);
 for(const [p,type] of [['calendar.ics','text/calendar'],['voice.wasm','application/wasm']]){
  const b=Buffer.from('immutable');
  f.tree.set(p,{bytes:b.length,oid:digest('blob '+b.length+'\0'+b,'sha1')});
  const url='https://example.invalid/Daily-AI-Brief-Compiler/'+p;
  const serve=replicas=>editionReader([root],key,historyResolver(ref,f.tree,()=>{throw Error('offline')},replicas))(new Request(url));
  assert.equal((await serve([()=>Buffer.alloc(b.length)])).status,503);
  const r=await serve([()=>Buffer.alloc(b.length),name=>name===p?b:null]);
  assert.equal(r.status,200);
  assert.equal(r.headers.get('content-type'),type);
  assert.deepEqual(Buffer.from(await r.arrayBuffer()),b);
 }
});
