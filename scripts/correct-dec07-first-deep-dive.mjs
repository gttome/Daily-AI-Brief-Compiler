import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';

const [site,receipt]=process.argv.slice(2);
const base='/Daily-AI-Brief-Compiler/',date='2026-12-07';
const audio='briefs/'+date+'/audio/',previous=audio+'dots-deep-dive/',folder=audio+'dots-in-practice/';
const assets='edition-audio/deep-dives/'+date+'/dots/';
const oldCatalog=audio+'edition-73ada79166cb767f.js';
const original=fs.readFileSync(path.join(site,oldCatalog),'utf8');
const script=JSON.parse(fs.readFileSync(assets+'script.json'));
const timing=JSON.parse(fs.readFileSync(assets+'timing.json'));
assert.equal(timing.starts.length,script.paragraphs.length);
assert(timing.duration>=120 && timing.duration<=180);
const deepDive={title:script.title,description:script.description,question:script.question,
 file:base+folder+'in-practice.mp3',prompt:base+folder+'invitation.mp3',duration:timing.duration,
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
const recording=fs.readFileSync(assets+'deep-dive.mp3');
write(folder+'in-practice.mp3',recording);
write(folder+'invitation.mp3',fs.readFileSync(assets+'invitation.mp3'));
write(folder+'edition.js',original+append);
write(folder+'reader.js',fs.readFileSync('edition-audio/player/reader.js'));
// Keep the previously shared direct MP3 link current.
write(previous+'deep-dive.mp3',recording);
for(const route of ['index.html','latest.html','briefs/'+date+'/index.html']){
 const html=fs.readFileSync(path.join(site,route),'utf8');
 const catalogTag=base+previous+'edition.js';
 const readerTag=base+previous+'reader.js';
 if(!html.includes(catalogTag)){assert(!route.startsWith('briefs/'));continue}
 assert.equal(html.split(catalogTag).length,2);
 assert.equal(html.split(readerTag).length,2);
 write(route,html.replace(catalogTag,base+folder+'edition.js').replace(readerTag,base+folder+'reader.js'));
}
fs.writeFileSync(receipt,JSON.stringify({schema_version:'dec07-first-in-practice-v1',edition_date:date,result:'PASS',files_changed:changed.length,changed},null,2));
