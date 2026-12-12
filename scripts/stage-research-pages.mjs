import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {addResearchCopy} from '../compiler/research-pages.mjs';

const [revision,source,out,receipt] = process.argv.slice(2);
const rev=JSON.parse(fs.readFileSync(revision,'utf8'));
assert.equal(rev.correction_type,'RESEARCH_INFORMATION_PAGES');
assert.equal(rev.requested_by,'owner');
assert.equal(rev.schema_version,'daily-compiler-reading-copy-correction-v1');
assert.equal(rev.edition_date,'2026-12-11');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const pages=['sources','about','build-your-own-brief-compiler'];
assert.deepEqual(Object.keys(rev.expected_previous_pages),pages.map(p=>p+'/index.html'));
assert.ok(!fs.existsSync(out));
const updates=pages.map(page=>{
  const route=page+'/index.html';
  const before=fs.readFileSync(path.join(source,route));
  assert.equal(blob(before),rev.expected_previous_pages[route],route);
  const html=addResearchCopy(page,before.toString('utf8'));
  assert.equal(html.split('id="research-coverage"').length,2);
  if(page==='sources'){
    assert.equal((html.match(/data-source-id="/g)||[]).length,463);
    assert.ok(html.includes('Browse the 46 Top 10 sources'));
  }
  return {route,html,previous_sha256:sha(before),current_sha256:sha(html)};
});
fs.cpSync(source,out,{recursive:true});
for(const {route,html} of updates) fs.writeFileSync(path.join(out,route),html);
fs.mkdirSync(path.dirname(receipt),{recursive:true});
fs.writeFileSync(receipt,JSON.stringify({schema_version:'research-information-pages-v1',
  result:'PASS',files_changed:updates.length,changed:updates.map(({html,...row})=>row)},null,2)+'\n');
