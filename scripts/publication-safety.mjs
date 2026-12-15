// Read-only measurements. The upload decision still uses the exact final tree.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

export function preflight(tree,date){
 const rows=tree.split('\0').filter(Boolean).map(line=>{
  const m=/^100(?:644|755) blob [0-9a-f]{40} +(\d+)\tsite\/(.+)$/.exec(line);
  if(!m)throw Error('Unexpected history entry');
  return {path:m[2],size:Number(m[1])};
 });
 if(!rows.length)throw Error('No history snapshot');
 const bytes=rows.reduce((n,r)=>n+r.size,0);
 const dated=new Map();
 for(const row of rows){
  const m=/^briefs\/(20\d\d-\d\d-\d\d)\/audio\//.exec(row.path);
  if(m&&m[1]<date)dated.set(m[1],(dated.get(m[1])||0)+row.size);
 }
 const days=[...dated.keys()].sort().slice(-3);
 const proxy=days.length?Math.max(...days.map(d=>dated.get(d))):null;
 const room=970000000-bytes;
 return {edition:date,history_files:rows.length,site_bytes:bytes,reader_margin:room,
  final_margin:1000000000-bytes,planning_floor_margin:room-1500000,
  prior_audio_proxy:proxy,local_audio_proxy_margin:proxy===null?null:room-proxy,
  advisory:true};
}

export function earlyWarning(date){
 try{
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8',timeout:15000,maxBuffer:64*1024*1024});
  const ref=git('rev-parse','--verify','refs/remotes/origin/shadow-pages-history').trim();
  const result=preflight(git('ls-tree','-rlz',ref,'site/'),date);
  console.error('CAPACITY_PREFLIGHT',ref,JSON.stringify(result));
  if(result.reader_margin<21000000||result.local_audio_proxy_margin===null||result.local_audio_proxy_margin<0)
   console.error('::warning::Capacity risk. Verify remote audio and image receipts. Measure both complete candidate trees before deployment.');
 }catch{
  console.error('::warning::History capacity unavailable before compilation. Retain both actual deployment checks.');
 }
}

// Require every old path to survive a new edition. Hash historical media and
// permanent dated pages on both sides. Shared views and current-date updates
// can evolve, but cannot make an existing path disappear.
export function historicalParity(history,site,date){
 let paths=0,immutable=0;
 const lost=[],changed=[];
 const digest=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 function visit(dir,sub=''){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
   const rel=sub+e.name;
   const prev=path.join(dir,e.name);
   if(e.isDirectory()){visit(prev,rel+'/');continue}
   if(!e.isFile())throw Error('Unexpected historical file type');
   paths++;
   const current=path.join(site,rel);
   const stat=fs.lstatSync(current,{throwIfNoEntry:false});
   if(!stat?.isFile()){lost.push(rel);continue}
   const stamp=/^(?:stories|videos|podcasts|briefs(?:\/images)?)\/(20\d\d-\d\d-\d\d)\//.exec(rel);
   if((stamp&&stamp[1]<date)||(!stamp&&/^reader-assets\//.test(rel)&&/\.(?:mp3|onnx|bin|enc|wasm)$/.test(rel))){
    immutable++;
    if(stat.size!==fs.statSync(prev).size||digest(prev)!==digest(current))changed.push(rel);
   }
  }
 }
 visit(history);
 if(!paths)throw Error('No historical files');
 return {paths,immutable,missing_count:lost.length,changed_count:changed.length,
  missing:lost.slice(0,10),changed:changed.slice(0,10),pass:!lost.length&&!changed.length};
}
