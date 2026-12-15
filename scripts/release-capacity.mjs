import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

// Advisory only. Never credit a release transfer to the authoritative site count.
export function releaseScenario(root,dates,total,limit){
 const bytes=p=>!fs.existsSync(p)?0:fs.readdirSync(p,{recursive:true,withFileTypes:true})
   .reduce((sum,e)=>sum+(e.isFile()?fs.statSync(path.join(e.parentPath??e.path,e.name)).size:0),0);
 const model=path.join(root,'reader-assets/heart-v1/model.onnx');
 const pinned=fs.existsSync(model)&&fs.statSync(model).size===92361271&&
   createHash('sha256').update(fs.readFileSync(model)).digest('hex')==='6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb';
 const pending_model_savings=pinned?92359870:0;
 const samples=dates.map(d=>{
   const f=path.join(root,'briefs',d,'audio');
   const r=JSON.parse(fs.readFileSync(path.join(f,'readiness.json'),'utf8'));
   const released=r.audio_release?.assets?.reduce((a,v)=>a+v.bytes,0)||0;
   const audio=bytes(f);
   const other=['briefs','briefs/images','stories','videos','podcasts','image-jobs'].reduce((a,v)=>a+bytes(path.join(root,v,d)),0)-audio;
   // Only the byte-matched rehearsal has an estimate before a live receipt exists.
   const local=released?audio:d==='2026-12-15'&&r.manifest==='edition-4cfe887db8e6e887.js'&&audio===45938436?185348:null;
   const receipt=path.join(root,'image-jobs',d,'release.json');
   const rows=fs.existsSync(receipt)?JSON.parse(fs.readFileSync(receipt,'utf8')).images||[]:[];
   const delivered=rows.filter(i=>i.delivery_url).reduce((n,i)=>n+i.bytes,0);
   // Only for a forward projection. Never subtract any historical bytes from the site.
   const rehearsal=d==='2026-12-15'&&local===185348&&rows.length===6&&
     rows.reduce((n,i)=>n+i.bytes,0)===3985984;
   const projected_other=rehearsal?other-3985984+60000:other;
   return {date:d,other,local,full_audio:released+audio,delivered,projected_other};
 });
 const usable=samples.filter(s=>s.local!==null);
 if(!usable.length)return null;
 const available=limit-total+pending_model_savings;
 const daily=Math.max(1500000,...usable.map(s=>s.projected_other+s.local+750000));
 return {pending_model_savings,available_after_model:available,samples,
    planning_bytes_per_edition:daily,estimated_editions:Math.max(0,Math.floor(available/daily)),
    next_local_fallback_margin:available-Math.max(...samples.map(s=>s.full_audio+s.other+s.delivered+750000)),
    assumptions:'Successful audio and PNG delivery. December 15 proxy includes 60 KB for viewer and links. Later samples use actual residual sizes. Add 750 KB for common growth, 1.5 MB minimum. Larger private tracks or runtime changes reduce runway. No historical removals.'};
}
