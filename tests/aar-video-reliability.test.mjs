import test from 'node:test';
import assert from 'node:assert/strict';
import {videoReliability,renderVideoReliability} from '../scripts/aar-improvement-metrics.mjs';
const probe=(run_url,results)=>results.map((result,i)=>({run_url,url:'https://publisher.test/'+i,result}));
const assess=attempts=>videoReliability({edition_date:'2026-12-20',evidence_reconciliation:{video_preseal_attempts:{attempts}}});
const pass='PLAYBACK_PASS';
test('one substitution retains the failed attempt and all three new passes',()=>{
 const a=probe('one',['PLAYBACK_UNVERIFIED',pass,pass]),b=probe('two',[pass,pass,pass]);
 const v=assess([...a,...b,...b]);
 assert.equal(v.recorded_probes,2);
 assert.equal(v.all_three_passed,1);
 assert.equal(v.playback_failures,1);
 assert.equal(v.published_verified,null);
 assert.match(renderVideoReliability(v),/P0 recurring issue/);
});
test('archive, incomplete and conflicting runs are not successful probes',()=>{
 const v=assess([...probe('one',['ARCHIVE_REPEAT']),...probe('two',[pass,pass]),...probe('three',[pass,pass,pass]),...probe('three',['UNCLASSIFIED'])]);
 assert.equal(v.archive_blocks,1);
 assert.equal(v.unresolved_probes,2);
 assert.equal(v.all_three_passed,0);
 assert.equal(v.playback_failures,0);
});
test('missing evidence remains unknown',()=>{
 assert.equal(assess([]).playback_failures,null);
 assert.equal(assess([null,{}]).recorded_probes,null);
});
