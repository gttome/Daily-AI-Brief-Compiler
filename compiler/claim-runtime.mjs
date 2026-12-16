import fs from 'node:fs';
import path from 'node:path';
const rates=t=>[...String(t).matchAll(/\b\d+(?:\.\d+)?\s*(?:%|percent\b)/gi)].map(m=>[parseFloat(m[0]),m.index]);
function direction(s,i){
 const left=s.slice(0,i).split(/[;!?]|\.(?!\d)/).at(-1).slice(-95);
 const hits=[...left.matchAll(/\b(halv(?:ed|ing)|fell|fallen|falling|down|declin\w*|decreas\w*|dropp\w*|shrank|reduc\w*|rose|risen|up|grew|increas\w*|doubl\w*|tripl\w*|climb\w*|stay\w*|remain\w*|unchanged|flat|steady|stable)\b/gi)];
 const w=hits.at(-1)?.[1]||'';
 if(!w)return 'level';
 if(/^(stay|remain|unchanged|flat|steady|stable)/i.test(w))return 'flat';
 if(/^(halv|fell|fallen|falling|down|declin|decreas|dropp|shrank|reduc)/i.test(w))return 'down';
 return 'up';
}
export function verifyClaims(bundle,proof){
 // Video-only replays have no story rows. Production validates all six before this step.
 for(const story of bundle.stories ?? []){
  const prose=story.summary+' '+story.why_it_matters;
  for(const [value,i] of rates(prose)){
   const fail=reason=>{throw Error('Percentage evidence: '+story.id+' '+value+'% '+reason)};
   const rows=proof?.edition_date===bundle.edition_date && Array.isArray(proof.claims)?proof.claims:[];
   const claim=rows.find(x=>x.story_id===story.id && x.url===story.source.url &&
    typeof x.phrase==='string' && x.phrase.length>=8 && prose.includes(x.phrase) &&
    prose.lastIndexOf(x.phrase,i)>=0 && prose.lastIndexOf(x.phrase,i)+x.phrase.length>i &&
    rates(x.phrase).some(([v])=>v===value));
   if(!claim||!claim.metric?.trim()||!claim.scope?.trim()||typeof claim.evidence!=='string')fail('supply matching source, metric, scope and phrase');
   const matches=rates(claim.evidence).filter(([v])=>v===value);
   if(matches.length!==1)fail('isolate one source observation with this value');
   const actual=direction(claim.evidence,matches[0][1]);
   const rendered=direction(prose,i);
   if(actual!==rendered)fail('source '+actual+', copy '+rendered);
   const form=(s,n)=>/\bby\s+(?:only\s+)?$/i.test(s.slice(0,n))?'by':'level';
   if(form(claim.evidence,matches[0][1])!==form(prose,i))fail('change by versus level');
  }
 }
}
export function verifyRendered(root,day,bundle,receipt){
 const load=p=>fs.readFileSync(path.join(root,p,'index.html'),'utf8');
 const pages=['','briefs/'+day].map(load);
 const folder='videos/'+day;
 const permanent=fs.readdirSync(path.join(root,folder),{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>load(folder+'/'+e.name));
 const decode=x=>x.replaceAll('&amp;','&').replaceAll('&#38;','&');
 for(const [i,v] of bundle.videos.entries()){
  const url=new URL(v.url).href;
  const c=receipt.checks.find(x=>x.url===url);
  const n=Math.round(c?.observed_duration_seconds);
  if(!Number.isFinite(n)||!c.playback_verified||!(c.playback_end_seconds>c.playback_start_seconds))throw Error('Missing advancing player: '+url);
  const time=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
  const matches=permanent.filter(t=>decode(t).includes(v.url));
  if(matches.length!==1)throw Error('Missing or ambiguous video page: '+url);
  for(const t of [...pages,matches[0]]){
   const html=decode(t);
   const loc=html.indexOf(v.url,html.indexOf('<strong>Duration:</strong>'));
   const before=html.slice(0,loc);
   const detail=before.slice(before.lastIndexOf('<strong>Duration:</strong>')).match(/^<strong>Duration:<\/strong>\s*([\d:]+)/)?.[1];
   const menu=[...html.matchAll(/Video · ([\d:]+)/g)];
   if(loc<0||detail!==time||(t!==matches[0]&&menu[i]?.[1]!==time))throw Error('Rendered duration must be '+time+' for '+url);
  }
 }
}
