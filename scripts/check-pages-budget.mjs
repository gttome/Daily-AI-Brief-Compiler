import {releaseScenario} from './release-capacity.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

// Use the existing reader reserve on a new written release. Completed sites
// (image release or a reader correction) use the documented Pages site limit.
const limits={reader:970_000_000,complete:1_000_000_000};

// Forecast is advisory: compare against actual archived audio files, not a guessed future byte receipt.
export function forecastPages(root,date){
 const archived=measurePages(root,'reader');
 const briefs=path.join(root,'briefs');
 const dates=fs.existsSync(briefs)?fs.readdirSync(briefs).filter(d=>/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(d)&&d<date&&
  fs.existsSync(path.join(briefs,d,'audio','readiness.json'))).sort().slice(-3):[];
 const samples=dates.map(edition_date=>({edition_date,bytes:measurePages(path.join(briefs,edition_date,'audio'),'complete').site_bytes}));
 let media_delivery=null;
 if(date>='2026-12-16'){
  try{media_delivery=releaseScenario(root,dates,archived.site_bytes,limits.reader)}
  catch{console.warn('::warning::Release scenario unavailable. Keep the full Pages checks.')}
 }
 const reader_audio_proxy_bytes=samples.length?Math.max(...samples.map(s=>s.bytes)):null;
 const projected_site_bytes=reader_audio_proxy_bytes===null?null:archived.site_bytes+reader_audio_proxy_bytes;
 return {schema_version:'daily-pages-capacity-forecast-v1',edition_date:date,advisory:true,
  archived_site_bytes:archived.site_bytes,working_limit_bytes:limits.reader,image_reserve_bytes:limits.complete-limits.reader,
  media_delivery,archived_audio_samples:samples,reader_audio_proxy_bytes,projected_site_bytes,
  projected_headroom_bytes:projected_site_bytes===null?null:limits.reader-projected_site_bytes,
  result:projected_site_bytes===null?'NEEDS_SAMPLE':projected_site_bytes>limits.reader?'PROJECTED_OVER_BUDGET':'WITHIN_PROXY_BUDGET',
  largest_audio:archived.largest_audio,
  scope:'Largest of up to three prior dated audio trees as a proxy. Excludes future non-audio changes and shared-runtime differences. Final assembled tree remains authoritative.'};
}

export function measurePages(root,mode,limit=limits[mode]){
 if(!Object.hasOwn(limits,mode)||!Number.isSafeInteger(limit)||limit<1)throw Error('Invalid Pages budget');
 const audio=[]; let total=0, count=0;
 function visit(dir){
  for(const name of fs.readdirSync(dir).sort()){
   const p=path.join(dir,name),stat=fs.lstatSync(p);
   if(stat.isDirectory())visit(p);
   else if(stat.isFile()){
    total+=stat.size;count++;
    if(/\.(mp3|wav|ogg|m4a|opus|flac|aac|webm|enc)$/i.test(name))audio.push({path:path.relative(root,p),bytes:stat.size});
   }else throw Error('Non-regular Pages artifact entry: '+path.relative(root,p));
  }
 }
 visit(root);
 if(!count)throw Error('Empty Pages artifact');
 audio.sort((a,b)=>b.bytes-a.bytes||a.path.localeCompare(b.path));
 return {schema_version:'daily-pages-budget-v1',mode,result:total<=limit?'PASS':'OVER_BUDGET',
   site_bytes:total,budget_bytes:limit,remaining_bytes:limit-total,files:count,largest_audio:audio.slice(0,8)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [root,mode,file,date]=process.argv.slice(2);
 if(!root||!file||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date||''))throw Error('Usage: check-pages-budget SITE MODE RECEIPT EDITION');
 const result=mode==='forecast'?forecastPages(root,date):{edition_date:date,...measurePages(root,mode)};
 const publisher=process.env.GITHUB_WORKFLOW;
 const protectedStage=(mode==='reader'&&publisher==='shadow-compile'&&root==='build/shadow')||
   (mode==='complete'&&publisher==='external-image-only-replacement'&&root==='build/patched');
 if(protectedStage&&date>='2026-12-16'){
  const {historicalParity}=await import('./publication-safety.mjs');
  result.history=historicalParity('history/site',root,date);
  if(!result.history.pass){
   console.error('::error::Historical paths or immutable bytes would be lost. Preserve the live edition.');
   if(result.result==='PASS')result.result='HISTORY_MISMATCH';
  }
 }
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify(result));
 if(result.media_delivery?.estimated_editions<=14)console.warn('::warning::At most 14 estimated editions of Pages space remain after audio delivery. Review residual media growth now.');
 if(process.env.BRIEF_SITES==='1'&&protectedStage&&date>='2026-12-16'){
  if(!result.history?.pass)process.exitCode=1;
  else if(result.result==='OVER_BUDGET')console.warn('Legacy Pages capacity exceeded. No Pages upload is authorized.');
  else if(result.result!=='PASS')process.exitCode=1;
 }else if(mode!=='forecast'&&result.result!=='PASS')process.exitCode=1;
}
