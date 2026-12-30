import test from 'node:test';
import assert from 'node:assert/strict';
import {requireCurrentVideos} from '../compiler/video-publication-window.mjs';
const evidence = {fresh_pool_exhausted:true, educational:true, non_news:true,
  unpublished_in_brief:true, reason:'Newer independent candidates failed playback.'};
const check = (original_date, fields={}, edition='2026-12-30') =>
  requireCurrentVideos(edition,[{original_date, duration_minutes:5, educational_fallback:evidence,...fields}]);
test('Dec30 bounded educational fallback preserves normal and historical windows',()=>{
  check('2026-12-23',{educational_fallback:null});
  check('2026-12-22');
  check('2026-11-30');
  for(const date of ['2026-11-29','2026-12-31','2026-11-31']) assert.throws(()=>check(date));
  assert.throws(()=>check('2026-12-21',{},'2026-12-29'));
});
test('fallback requires evidence and preserves runtime and news constraints',()=>{
  for(const key of Object.keys(evidence)){
    assert.throws(()=>check('2026-12-12',{educational_fallback:{...evidence,[key]:undefined}}));
  }
  for(const duration_minutes of [2,10.1,NaN]) assert.throws(()=>check('2026-12-12',{duration_minutes}));
  assert.throws(()=>check('2026-12-12',{quality_review:{content_evidence:{kind:'news_analysis'}}}));
});
