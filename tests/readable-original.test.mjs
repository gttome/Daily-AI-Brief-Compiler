import test from 'node:test';
import assert from 'node:assert/strict';
import {preferReadableOriginal,originalSearchSources} from '../operations/readable-original.mjs';
const registry={resources:['a','b','c','d'].map(resource_id=>({resource_id,enabled:resource_id!=='c',content_types:[resource_id==='d'?'video':'article']}))};
const story=i=>({id:'s'+i,focus:['tech','applied','agents'][Math.floor(i/2)],agent_skills:i===5,source:{url:'https://example.org/'+i}});
const stories=Array.from({length:6},(_,i)=>story(i));
const value_order=stories.map(s=>s.id);
const approval=s=>({url:s.source.url,public_narration:true,permission:'Approved credit',permission_reference:'License record',full_text_reviewed:true,paragraphs:['Complete synthetic fixture']});
const extra={...story(2),id:'extra',source:{url:'https://example.org/extra'}};
const candidate={story:extra,quality_passed:true,resource_id:'a',validated_replacements:['s2','s3']};
const run=opts=>preferReadableOriginal({stories,value_order,attempted_ids:['a'],alternatives:[candidate],approvals:{extra:approval(extra)},...opts},registry);
test('one or more readable originals keeps the first six and skips the sweep',()=>{
 for(const ids of [[0],[1,4]]){
  const d=run({approvals:Object.fromEntries(ids.map(i=>['s'+i,approval(stories[i])]))});
  assert.equal(d.action,'KEEP_SIX');assert.equal(d.readable_ids.length,ids.length);assert(!d.remaining);
 }
});
test('all article sources in scope, with qualification leads separate and no duplicates of completed checks',()=>{
 assert.deepEqual(originalSearchSources(registry).map(x=>x.resource_id),['a','b','c']);
 const d=run({alternatives:[]});assert.deepEqual(d.remaining.map(x=>x.resource_id),['b','c']);assert(d.remaining[1].qualification_only);
});
test('lowest compatible editorial value wins independently of display order',()=>{
 assert.equal(run({}).remove,'s3');
 const d=run({value_order:['s0','s1','s3','s4','s5','s2']});
 assert.equal(d.remove,'s2');assert.equal(d.add,'extra');
});
test('private, incomplete, uncredited and mismatched originals never qualify',()=>{
 for(const change of [{public_narration:false},{url:'other'},{permission:''},{paragraphs:[]},{full_text_reviewed:false},{permission_reference:''}]){
  assert.equal(run({approvals:{extra:{...approval(extra),...change}}}).action,'KEEP_SIX');
 }
});
test('no swap for a weak, unqualified, duplicate or incompatible candidate',()=>{
 for(const change of [{quality_passed:false},{resource_id:'c'},{validated_replacements:[]},{story:{...extra,agent_skills:true}},{story:{...extra,focus:'tech'}},{story:story(2)}])
  assert.equal(run({alternatives:[{...candidate,...change}],attempted_ids:['a','b','c']}).action,'KEEP_SIX');
});
test('exhaustion, missing rank and failed research remain advisory',()=>{
 for(const d of [run({alternatives:[],attempted_ids:['a','b','c']}),run({value_order:null}),run({alternatives:null})]){
  assert.equal(d.action,'KEEP_SIX');assert.equal(d.publication_blocked,false);
 }
});
