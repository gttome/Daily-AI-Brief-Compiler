// Isolated, read-only delivery from a local mirror. The caller pins trusted
// history independently. The report never chooses a Git revision or host.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {baseline,build,deliveryRecord,treeAt} from './catalog.mjs';
import {stage,openEdition,switchTo} from './edition-store.mjs';
import {editionReader} from './edition-reader.mjs';

export function install(root,record,ref,base,tree,read,readMonth,expected){
 assert.equal(ref,record.history);
 const {catalog,months}=build(ref,new Set(tree.keys()),read);
 for(const m of months)assert.deepEqual(readMonth(m.month),Buffer.from(m.content));
 const archive=JSON.parse(read('data/archive-index.json'));
 const {key,meta,files}=stage(root,catalog,archive,base,tree,read);
 const hashes=Object.fromEntries([...files].map(([p,b])=>[p,createHash('sha256').update(b).digest('hex')]));
 assert.deepEqual(record,deliveryRecord(catalog,meta.receipt,hashes));
 if(expected){
  const previous=openEdition(root,expected).meta.receipt;
  assert.ok(previous.edition<=catalog.edition,'Stale edition');
 }
 switchTo(root,key,expected);
 return key;
}
const types={wasm:'application/wasm',ics:'text/calendar',html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',
 xml:'application/xml',md:'text/markdown',txt:'text/plain',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',
 webp:'image/webp',svg:'image/svg+xml',mp3:'audio/mpeg',woff2:'font/woff2',ico:'image/x-icon',pdf:'application/pdf'};
export function historyResolver(ref,tree,read,replicas=[]){
 return (revision,p,method,range)=>{
  const row=tree.get(p);
  if(revision!==ref||!row)return new Response(null,{status:404});
  let b;
  for(const source of [read,...replicas]){
   try{
    const candidate=source(p);
    if(!Buffer.isBuffer(candidate)||candidate.length!==row.bytes)continue;
    const oid=createHash('sha1').update('blob '+candidate.length+'\0').update(candidate).digest('hex');
    if(oid===row.oid){b=candidate;break}
   }catch{/* A replica may lack this path. Only an identical blob is eligible. */}
  }
  if(!b)return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});
  const ext=p.split('.').at(-1);
  const headers={'Content-Type':Object.hasOwn(types,ext)?types[ext]:'application/octet-stream',
   'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Brief-Revision':ref,
   'X-Robots-Tag':'noindex, nofollow','Accept-Ranges':'bytes'};
  let start=0,end=b.length-1;
  if(range){
   const [a,z]=range.slice(6).split('-');
   start=a?Number(a):Math.max(0,b.length-Number(z));
   if(a&&z)end=Math.min(end,Number(z));
   if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+b.length}});
   headers['Content-Range']='bytes '+start+'-'+end+'/'+b.length;
  }
  headers['Content-Length']=String(end-start+1);
  return new Response(method==='HEAD'?null:b.subarray(start,end+1),{status:range?206:200,headers});
 };
}

// Pass operator-pinned commit IDs, never browser input. No listener or public URL.
export function privateReader(root,ref,reports,expected,replicas=[]){
 assert.match(reports,/^[a-f0-9]{40}$/);
 const tree=treeAt(ref);
 const git=(...args)=>execFileSync('git',args,{maxBuffer:128*1024*1024});
 if(expected)git('merge-base','--is-ancestor',openEdition(root,expected).meta.requires_history,ref);
 const read=p=>git('cat-file','blob',tree.get(p).oid);
 const report=p=>git('show',reports+':daily/continuity-index/'+p+'.json');
 const record=JSON.parse(report('current'));
 const checkout=fs.realpathSync(git('rev-parse','--show-toplevel').toString().trim());
 const rel=path.relative(checkout,fs.realpathSync(root));
 assert.ok(rel.startsWith('..'+path.sep)||path.isAbsolute(rel),'Use a private store outside checkout');
 const key=install(root,record,ref,treeAt(baseline),tree,read,report,expected);
 return {key,fetch:editionReader([root],key,historyResolver(ref,tree,read,replicas))};
}
