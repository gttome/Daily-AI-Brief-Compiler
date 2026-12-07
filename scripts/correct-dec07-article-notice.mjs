import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const [site,receipt]=process.argv.slice(2);
const base='/Daily-AI-Brief-Compiler/',date='2026-12-07';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const player=fs.readFileSync('edition-audio/player/reader.js');
const notice=fs.readFileSync('edition-audio/player/media/article-unavailable.mp3');
const prompt=fs.readFileSync('edition-audio/player/media/ask-publisher-text.mp3');
const folder='reader-assets/article-access/'+hash(Buffer.concat([player,notice,prompt])).slice(0,16)+'/';
const changed=[];
function write(route,bytes){
 const target=path.join(site,route);
 fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
 changed.push({route,current_sha256:hash(bytes)});
}
write(folder+'reader.js',player);write(folder+'media/article-unavailable.mp3',notice);write(folder+'media/ask-publisher-text.mp3',prompt);
const old='<script defer src="'+base+'reader-assets/editorial-prefill/5762791494728a26-reader.js"></script>';
for(const route of ['index.html','latest.html','briefs/'+date+'/index.html']){
 const html=fs.readFileSync(path.join(site,route),'utf8');
 if(!html.includes('<script defer src="'+base+'briefs/'+date+'/audio/edition-')){
  if(route.startsWith('briefs/'))throw Error('Incorrect edition');
  continue;
 }
 if(html.split(old).length!==2)throw Error('Unexpected reader on '+route);
 write(route,html.replace(old,'<script defer src="'+base+folder+'reader.js"></script>'));
}
fs.writeFileSync(receipt,JSON.stringify({schema_version:'dec07-article-notice-v1',result:'PASS',edition_date:date,files_changed:changed.length,changed},null,2));
