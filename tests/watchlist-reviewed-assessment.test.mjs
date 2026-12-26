import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {adaptCompilerBundle} from '../compiler/reader-adapter.mjs';

const bundle=()=>JSON.parse(fs.readFileSync('fixtures/complete-edition/edition-bundle.json','utf8'));
const review={
  audience:'Teachers and workplace trainers',
  confidence:'limited',
  status:'early_signal',
  limitations:'Classes were not assigned randomly.',
  next_action:'Compare two groups that received the same coaching.'
};
function adapt(b,priorWatchlist){
  return adaptCompilerBundle(b,{priorWatchlist}).watchlist;
}
function topic(watch,name){
  return watch.topics.find(t=>t.name===name);
}
for(const kind of ['new','updated']){
  test('Watchlist preserves the approved assessment for '+kind+' topics',()=>{
    const b=bundle();
    const item=b.watchlist[kind][0];
    const prior=adapt(b);
    const old=topic(prior,item.topic);
    Object.assign(old,{confidence:'strong',status:'gaining_evidence',limitations:'Previous caveat',next_action:'Previous step'});
    if(kind==='new')prior.topics=prior.topics.filter(t=>t!==old);
    const before=structuredClone(prior);
    const baseline=topic(adapt(b,prior),item.topic);
    Object.assign(item,review,{owner_notes:'internal only'});
    const result=topic(adapt(b,prior),item.topic);
    assert.deepEqual(result,{...baseline,...review});
    assert.deepEqual(prior,before);
  });
}
test('Observation and retirement preserve the previous assessment and archive rules',()=>{
  const b=bundle(),prior=adapt(b);
  const baseline=adapt(b,prior);
  for(const kind of ['carried_forward','dropped'])Object.assign(b.watchlist[kind][0],review);
  assert.deepEqual(adapt(b,prior),baseline);
});
test('Missing assessment fields retain previous values without changing publication status',()=>{
  const b=bundle(),prior=adapt(b);
  const baseline=adapt(b,prior);
  Object.assign(b.watchlist.updated[0],{confidence:' ',limitations:null,audience:'',next_action:' ',status:null});
  assert.deepEqual(adapt(b,prior),baseline);
  b.watchlist.updated[0].status='archived';
  assert.throws(()=>adapt(b,prior),/Only dropped/);
});
