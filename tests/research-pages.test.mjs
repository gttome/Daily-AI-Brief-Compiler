import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {addResearchCopy} from '../compiler/research-pages.mjs';
import {renderSourcesMarkdown} from '../compiler/source-transparency.mjs';
const read=p=>readFileSync(p,'utf8');

test('research sections preserve original links and appear once on the three builder inputs',()=>{
  const registry=JSON.parse(read('config/resource-registry.json'));
  for(const [page,raw] of [
    ['sources',renderSourcesMarkdown(registry)],
    ['about',read('vendor/production-reader/snapshot/about.md')],
    ['build-your-own-brief-compiler',read('site-content/build-your-own-brief-compiler.md')]
  ]){
    const html=addResearchCopy(page,raw,true);
    assert.equal(html.split('id="research-coverage"').length,2);
    assert.deepEqual(html.match(/href="[^"]+"/g),raw.match(/href="[^"]+"/g));
    assert.match(html,/transcript/i);
    assert.throws(()=>addResearchCopy(page,html,true));
    assert.throws(()=>addResearchCopy(page,'missing anchor',true));
  }
});
test('December qualification decisions match the dated public comparison',()=>{
  const rows=JSON.parse(read('config/source-qualification/2026-12-10-expansion.json')).candidates;
  const html=addResearchCopy('sources','<section class="src-section" id="source-featured">');
  for(const [lane,base,added] of [['Articles',111,143],['Videos',37,50],['Podcasts',36,52],['Top 10',14,32]]){
    assert.equal(rows.filter(x=>x.lane===lane&&x.status==='Qualified').length,added);
    assert.ok(html.includes('<td>'+base+'</td><td>'+added+'</td><td>'+(base+added)+'</td>'));
  }
  assert.equal(rows.filter(x=>x.status==='Held').length,90);
  assert.equal(rows.filter(x=>x.status==='Reuse existing coverage').length,5);
});
