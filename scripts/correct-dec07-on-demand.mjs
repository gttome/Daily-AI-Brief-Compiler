import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const [site,receipt]=process.argv.slice(2);
const base='/Daily-AI-Brief-Compiler/', date='2026-12-07';
const hash=b=>createHash('sha256').update(b).digest('hex');
const changed=[];
function register(route){changed.push({route,current_sha256:hash(fs.readFileSync(path.join(site,route)))})}
function write(route,b){fs.mkdirSync(path.dirname(path.join(site,route)),{recursive:true});fs.writeFileSync(path.join(site,route),b);register(route)}
for(const file of fs.readdirSync(path.join(site,'reader-assets/heart-v1')).sort())register('reader-assets/heart-v1/'+file);
const tags=['on-demand.js','reader.js'].map(name=>{
 const b=fs.readFileSync('edition-audio/player/'+name), route='reader-assets/on-demand/'+hash(b).slice(0,16)+'-'+name;
 write(route,b);return '<script defer src="'+base+route+'"></script>';
});
const old='<script defer src="'+base+'reader-assets/voice-startup/995adf20079173fe-reader.js"></script>';
for(const route of ['index.html','latest.html','briefs/'+date+'/index.html']){
 const html=fs.readFileSync(path.join(site,route),'utf8');
 if(!html.includes('<script defer src="'+base+'briefs/'+date+'/audio/edition-')){
  if(route.startsWith('briefs/'))throw Error('Incorrect edition');
  continue;
 }
 if(html.split(old).length!==2)throw Error('Unexpected player on '+route);
 write(route,html.replace(old,tags.join('\n')));
}
fs.writeFileSync(receipt,JSON.stringify({schema_version:'dec07-on-demand-v1',result:'PASS',edition_date:date,files_changed:changed.length,changed},null,2));
