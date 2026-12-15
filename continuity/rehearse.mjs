// Offline only. Use a real verified archive. Never write into the publication tree.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import reader from './reader.mjs';
import {splitIndex} from './catalog.mjs';
const base='https://sample.invalid/Daily-AI-Brief-Compiler/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const textBytes=s=>Buffer.byteLength(s);
const body=s=>JSON.stringify(s)+'\n';
const dateAt=(day,offset)=>new Date(Date.parse(day+'T00:00:00Z')+86400000*offset).toISOString().slice(0,10);
export function simulate(rows,day,horizons=[365,1095,1825]){
 const sample=rows.filter(x=>x.brief_date===day);
 for(const [kind,n] of [['Article',6],['Video',2],['Podcast',2]])
  assert.equal(sample.filter(x=>x.content_type===kind).length,n);
 const records=rows.slice(),results=[];
 for(let i=1;i<=Math.max(...horizons);i++){
  const d=dateAt(day,i);
  for(const [j,item] of sample.entries()){
   records.push({...item,brief_date:d,event_date:d,story_id:'simulation-'+d+'-'+j,
      url:'/'+item.url.split('/')[1]+'/'+d+'/simulation-'+j+'/'});
  }
  if(!horizons.includes(i))continue;
  let count=0,max=0,total=0;
  const manifest=[];
  const parts=splitIndex(records);
  for(const {month,content,sha256} of parts){
   const bytes=content,n=textBytes(bytes);
   const hash=sha(bytes);assert.equal(hash,sha256);
   const parsed=JSON.parse(bytes);
   assert.equal(sha(body(parsed)),hash);
   for(const row of parsed){
    assert.equal(row.brief_date.slice(0,7),month);
    count++;
   }
   manifest.push({month,sha256:hash,bytes:n,items:parsed.length});
   total+=n;max=Math.max(max,n);
  }
  assert.equal(count,rows.length+i*10);
  assert.equal(JSON.parse(parts[0].content).filter(x=>x.brief_date===d).length,10);
  results.push({additional_editions:i,through:d,indexed_items:count,unique_routes:count,
   months:manifest.length,manifest_bytes:textBytes(body(manifest)),largest_month_bytes:max,all_index_bytes:total,
   planned_site_growth:i*1500000,planned_release_growth:i*45788787});
 }
 return results;
}
export async function rehearse(site){
 const load=p=>fs.readFileSync(path.join(site,p));
 const rows=JSON.parse(load('data/archive-index.json')).stories;
 const days=fs.readdirSync(path.join(site,'briefs')).filter(d=>/^20\d\d-\d\d-\d\d$/.test(d)).sort();
 const day=days.at(-1);
 const files=fs.readdirSync(site,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
   .map(e=>path.relative(site,path.join(e.parentPath??e.path,e.name)));
 const available=new Set(files);
 for(const row of rows)assert.ok(available.has(row.url.slice(1)+'index.html'),row.url);
 for(const d of days)assert.ok(available.has('briefs/'+d+'/index.html'));
 const realFetch=globalThis.fetch;
 let bytes=0,matched=0;
 try{
  globalThis.fetch=async u=>{
   const p=new URL(u).pathname.split('/site/')[1];
   if(!available.has(p))return new Response(null,{status:404});
   return new Response(load(p));
  };
  for(const file of files){
   const route=file.replace(/(^|\/)index\.html$/,'$1');
   const r=await reader.fetch(new Request(base+route));
   assert.equal(r.status,200,file);
   assert.ok(r.headers.get('content-type'));
   const b=load(file);
   assert.equal(sha(Buffer.from(await r.arrayBuffer())),sha(b),file);
   matched++;bytes+=b.length;
  }
 }finally{globalThis.fetch=realFetch}
 return {test:'fixture transport only',edition:day,dated_editions:days.length,matched,bytes,
  archive_records:rows.length,horizons:simulate(rows,day)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 console.log(JSON.stringify(await rehearse(process.argv[2]),null,2));
