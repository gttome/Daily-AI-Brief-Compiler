import test from 'node:test';
import assert from 'node:assert/strict';
import {mirrorLatest} from '../scripts/latest-image-mirror.mjs';
const date='2026-12-13';
const rows=Array.from({length:6},(_,i)=>({story_id:'s'+i,route:'briefs/images/'+date+'/'+i+'.png',sha256:String(i).repeat(64)}));
const html=published=>rows.map(r=>'<span data-story-url="/stories/'+date+'/'+r.story_id+'/"></span><img src="https://gttome.github.io/Daily-AI-Brief-Compiler/'+(published?r.route+'?v='+r.sha256.slice(0,12):'briefs/images/'+date+'/illustration-pending.svg')+'" alt="'+r.story_id+'"><div data-feedback-story-id="id"></div>').join('');
test('six latest images pair by permanent route even with reordered input, preserving all other markup',()=>{
 const actual=mirrorLatest('keep'+html(false),html(true),date,[...rows].reverse());
 assert.equal(actual,'keep'+html(true));assert.equal(mirrorLatest(actual,html(true),date,rows),actual);
 assert.equal(mirrorLatest('old edition',html(true),date,rows),'old edition');
});
test('latest mirror rejects ambiguous or stale image identities',()=>{
 for(const bad of [html(true).replace('s0/','s1/'),html(true).replace('?v=0','?v=f'),html(true)+html(true)])
  assert.throws(()=>mirrorLatest(html(false),bad,date,rows));
 assert.throws(()=>mirrorLatest(html(false),html(true),date,rows.slice(1)));
});
