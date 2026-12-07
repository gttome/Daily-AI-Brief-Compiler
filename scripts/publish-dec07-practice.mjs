import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const [site,receipt]=process.argv.slice(2),date='2026-12-07',base='/Daily-AI-Brief-Compiler/';
const dir='briefs/'+date+'/audio/',prior=dir+'dots-in-practice/',folder=dir+'in-practice/';
const source='edition-audio/deep-dives/'+date+'/',assets=source+'release/';
const scripts=JSON.parse(fs.readFileSync(source+'in-practice.json')).articles;
const additions=JSON.parse(fs.readFileSync(assets+'recordings.json'));
const old=fs.readFileSync(path.join(site,prior+'edition.js'),'utf8');
const {edition,runtime}=vm.runInNewContext(old+';({edition:readerEdition,runtime:readerRuntime})');
const current=edition.versions.short.chapters.filter(c=>c.article);
assert.equal(current.length,6);assert.equal(current[0].source.deepDive.file,base+prior+'in-practice.mp3');
assert.deepEqual(Object.keys(additions).sort(),Array.from(current.slice(1),c=>c.id).sort());
const changed=[];
const hash=v=>createHash('sha256').update(v).digest('hex');
function write(route,bytes){
 const target=path.join(site,route);
 fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
 changed.push({route,current_sha256:hash(bytes)});
}
for(const c of current.slice(1)){
 const t=additions[c.id],entry=scripts[c.id];
 assert.equal(entry.url,c.source.url);
 assert.equal(t.captions.map(c=>c.text).join('\n'),entry.paragraphs.join('\n'));
 assert(t.duration>=120&&t.duration<=180);
 for(const file of [t.file,t.prompt]){
  assert(file.startsWith(base+folder));
  const name=file.slice((base+folder).length);
  assert(/^[a-f0-9]{24}\.mp3$/.test(name));
  write(folder+name,fs.readFileSync(assets+name));
 }
 for(const version of Object.values(edition.versions)){
  const ch=version.chapters.find(x=>x.id===c.id);
  assert.equal(ch.source.url,entry.url);assert(!ch.source.deepDive);ch.source.deepDive=t;
 }
}
const catalog='const readerRuntime='+JSON.stringify(runtime)+';\nconst readerEdition='+JSON.stringify(edition)+';\n';
const manifest='edition-'+hash(catalog).slice(0,16)+'.js';
write(dir+manifest,catalog);
write(folder+'reader.js',fs.readFileSync('edition-audio/player/reader.js'));
const ready=JSON.parse(fs.readFileSync(path.join(site,dir,'readiness.json')));
ready.manifest=manifest;
ready.in_practice=current.map(c=>({story_id:c.id,publisher_url:c.source.url,file:c.source.deepDive.file,duration:c.source.deepDive.duration}));
write(dir+'readiness.json',JSON.stringify(ready,null,2)+'\n');
for(const route of ['index.html','latest.html','briefs/'+date+'/index.html']){
 const html=fs.readFileSync(path.join(site,route),'utf8');
 if(!html.includes(base+prior+'edition.js')){assert(!route.startsWith('briefs/'));continue}
 assert.equal(html.split(base+prior+'reader.js').length,2);
 write(route,html.replace(base+prior+'edition.js',base+dir+manifest).replace(base+prior+'reader.js',base+folder+'reader.js'));
}
fs.writeFileSync(receipt,JSON.stringify({schema_version:'dec07-six-in-practice-v1',edition_date:date,result:'PASS',files_changed:changed.length,changed},null,2));
