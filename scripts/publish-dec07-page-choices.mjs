import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const [site,receipt,privateReceipt]=process.argv.slice(2);
const base='/Daily-AI-Brief-Compiler/',date='2026-12-07';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const source='edition-audio/player/';
const files=['reader.js',...fs.readdirSync(source+'page-prompts').sort().map(name=>'page-prompts/'+name)];
const contents=files.map(file=>fs.readFileSync(source+file));
const folder='reader-assets/page-choices/'+hash(Buffer.concat(contents)).slice(0,16)+'/';
const changed=[];
function write(route,bytes){
  const target=path.join(site,route);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,bytes);
  changed.push({route,current_sha256:hash(bytes)});
}
files.forEach((file,i)=>write(folder+file,contents[i]));
const privateAssets=JSON.parse(fs.readFileSync(privateReceipt,'utf8')).changed.filter(f=>f.route.endsWith('.js'));
assert.equal(privateAssets.length,1);
assert.match(privateAssets[0].route,/^briefs\/2026-12-07\/audio\/private\/[a-f0-9]{16}\/player-[a-f0-9]{16}\.js$/);
changed.push(...privateAssets);
const prior=base+'briefs/'+date+'/audio/in-practice/reader.js';
const help=fs.readFileSync(source+'controls.html','utf8').match(/<p>Before each optional page,[^<]+<\/p>/)[0];
for(const route of ['index.html','latest.html','briefs/'+date+'/index.html']){
  let page=fs.readFileSync(path.join(site,route),'utf8');
  if(!page.includes(prior)){assert(!route.startsWith('briefs/'),'Unexpected dated reader');continue;}
  const end='After six seconds of silence the brief continues.</p>';
  assert.equal(page.split(prior).length,2);
  assert.equal(page.split(end).length,2);
  page=page.replace(prior,base+folder+'reader.js').replace(end,end+help)
    .replace('aria-label="Full article choice"','aria-label="Reader choice"');
  write(route,page);
}
fs.writeFileSync(receipt,JSON.stringify({schema_version:'dec07-page-choices-v1',result:'PASS',edition_date:date,
  files_changed:changed.length,changed},null,2));
