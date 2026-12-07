import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';

const [site,receipt]=process.argv.slice(2);
const base='/Daily-AI-Brief-Compiler/',date='2026-12-07';
const audio='briefs/'+date+'/audio/',folder=audio+'dots-deep-dive/';
const assets='edition-audio/deep-dives/'+date+'/dots/';
const oldCatalog=audio+'edition-73ada79166cb767f.js';
const oldPlayer='reader-assets/article-access/4944c97156fe5d9f/';
const original=fs.readFileSync(path.join(site,oldCatalog),'utf8');
const script=JSON.parse(fs.readFileSync(assets+'script.json'));
const timing=JSON.parse(fs.readFileSync(assets+'timing.json'));
assert.equal(timing.starts.length,script.paragraphs.length);
const deepDive={title:script.title,description:script.description,question:script.question,
 file:base+folder+'deep-dive.mp3',prompt:base+folder+'invitation.mp3',duration:timing.duration,
 captions:script.paragraphs.map((text,i)=>({start:timing.starts[i],text}))};
const edition=vm.runInNewContext(original+'\nreaderEdition');
for(const version of Object.values(edition.versions)){
 const chapter=version.chapters[0];
 assert.equal(chapter.id,'dab-story-compiler-2026-12-07-dec07-e1-dot-draft-not-send');
 assert.equal(chapter.source.url,script.url);
 assert(!chapter.source.file && !chapter.source.deepDive);
}
const append='\nfor(const version of Object.values(readerEdition.versions)){version.chapters[0].source.deepDive='+JSON.stringify(deepDive)+';}\n';
const changed=[];
function write(route,bytes){
 const target=path.join(site,route);
 fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
 changed.push({route,current_sha256:createHash('sha256').update(bytes).digest('hex')});
}
for(const file of ['deep-dive.mp3','invitation.mp3'])write(folder+file,fs.readFileSync(assets+file));
write(folder+'edition.js',original+append);
write(folder+'reader.js',fs.readFileSync('edition-audio/player/reader.js'));
for(const route of ['index.html','latest.html','briefs/'+date+'/index.html']){
 const html=fs.readFileSync(path.join(site,route),'utf8');
 if(!html.includes(base+oldCatalog)){assert(!route.startsWith('briefs/'));continue}
 const player='<script defer src="'+base+oldPlayer+'reader.js"';
 assert.equal(html.split(player).length,2);
 write(route,html.replace(base+oldCatalog,base+folder+'edition.js')
  .replace(player,'<script defer data-media="'+base+oldPlayer+'media/" src="'+base+folder+'reader.js"'));
}
fs.writeFileSync(receipt,JSON.stringify({schema_version:'dec07-first-deep-dive-v1',edition_date:date,result:'PASS',files_changed:changed.length,changed},null,2));
