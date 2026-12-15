import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {splitIndex,build} from '../continuity/catalog.mjs';
import {simulate} from '../continuity/rehearse.mjs';
const day='2026-12-15';
const rows=Array.from({length:10},(_,i)=>({story_id:'id'+i,brief_date:day,
 url:'/'+(i<6?'stories':i<8?'videos':'podcasts')+'/'+day+'/'+i+'/',
 content_type:i<6?'Article':i<8?'Video':'Podcast'}));
test('read-only route and HTTP contract',()=>execFileSync(process.execPath,['continuity/verify.mjs']));
test('archive split preserves every row, fails on duplicate, traversal and invalid dates',()=>{
 assert.deepEqual(JSON.parse(splitIndex(rows)[0].content),rows);
 assert.throws(()=>splitIndex(rows.concat(rows)));
 assert.throws(()=>splitIndex([{...rows[0],url:'/stories/'+day+'/../'}]));
 assert.throws(()=>splitIndex([{...rows[0],brief_date:'2026-13-01'}]));
});
test('archive index horizons include leap years',()=>{
 const results=simulate(rows,day);
 assert.deepEqual(results.map(r=>r.unique_routes),[3660,10960,18260]);
 assert.equal(results[2].through,'2031-12-14');
});
test('no catalog from incomplete release or missing permanent link',()=>{
 const paths=new Set(['briefs/'+day+'/index.html',...rows.map(r=>r.url.slice(1)+'index.html')]);
 const images={edition_date:day,result:'PENDING',images:rows.slice(0,6)};
 const read=p=>p.endsWith('release.json')?JSON.stringify(images):p.endsWith('readiness.json')?
  JSON.stringify({date:day,manifest:'edition-aaaaaaaaaaaaaaaa.js'}):p.endsWith('archive-index.json')?
  JSON.stringify({stories:rows}):'verified fixture';
 const run=()=>build('a'.repeat(40),paths,read);
 assert.throws(run);images.result='RELEASED_VERIFIED';
 assert.equal(run().catalog.publication_authority,false);
 paths.delete(rows[0].url.slice(1)+'index.html');
 assert.throws(run);
});
