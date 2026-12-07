import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const [site,receipt]=process.argv.slice(2);
const date='2026-12-07';
const original='reader-assets/on-demand/';
const base='/Daily-AI-Brief-Compiler/';
const names=[['b5ad8ae07ff43e6f-on-demand.js','on-demand.js'],['07c8fddf832c7c2c-reader.js','reader.js']];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const changed=[];
function write(route,bytes){
 const file=path.join(site,route);
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,bytes);
 changed.push({route,current_sha256:hash(bytes)});
}
const replacements=names.map(([previous,name])=>{
 const bytes=fs.readFileSync(path.join('edition-audio/player',name));
 const route='reader-assets/editorial-prefill/'+hash(bytes).slice(0,16)+'-'+path.basename(name);
 write(route,bytes);
 return [base+original+previous,base+route];
});
for(const route of ['index.html','latest.html','briefs/'+date+'/index.html']){
 let html=fs.readFileSync(path.join(site,route),'utf8');
 if(!html.includes('<script defer src="'+base+'briefs/'+date+'/audio/edition-')){
  if(route.startsWith('briefs/'))throw Error('Dated page does not match the edition');
  continue;
 }
 for(const [from,to] of replacements){
  const tag='<script defer src="'+from+'"></script>';
  if(html.split(tag).length!==2)throw Error('Unexpected reader script on '+route);
  html=html.replace(tag,'<script defer src="'+to+'"></script>');
 }
 write(route,html);
}
fs.writeFileSync(receipt,JSON.stringify({schema_version:'dec07-reader-prefill-v1',result:'PASS',edition_date:date,files_changed:changed.length,changed},null,2));
