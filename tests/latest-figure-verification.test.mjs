import test from 'node:test';
import assert from 'node:assert/strict';
import {expectedLatestWithLessons} from '../scripts/verify-external-image-live.mjs';
import {refreshFigures} from '../scripts/figure-lesson.mjs';
import {mirrorLatest} from '../scripts/latest-image-mirror.mjs';

test('Latest verification binds exact lessons and rejects mismatched image revisions',()=>{
 const date='2026-12-27',phase={date,stories:{}},images=[];
 let before='<html><head></head><body data-brief-date="">',dated=before;
 for(let i=1;i<=6;i++){
   const id='item'+i,key='dab-story-compiler-'+date+'-'+id,sha256=String(i).repeat(64);
   const url='https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/media/'+sha256+'.png';
   images.push({story_id:id,sha256,url,delivery_url:url,route:'briefs/images/'+date+'/'+i+'.png'});
   phase.stories[key]={question:'Which object is visible?',visualCue:'Object '+i,explanation:'Look for object '+i+'.',imageRevision:sha256};
   const block=src=>'<article data-story-url="/stories/'+date+'/'+id+'/"><p><img alt="item '+i+'" src="'+src+'"></p><div data-feedback-story-id="'+key+'"></div></article>';
   before+=block('/briefs/images/'+date+'/illustration-pending.svg');
   dated+=block(url);
 }
 before+='</body></html>';dated+='</body></html>';
 const rendered=refreshFigures(mirrorLatest(before,dated,date,images),date,images,phase,'latest.html');
 const expected=expectedLatestWithLessons(before,dated,date,images,phase);
 assert.equal(expected,rendered);
 assert.equal(expected.split('Show explanation').length,7);
 assert.notEqual(expected,rendered.replace('object 4','object 2'));
 assert.notEqual(expected,rendered.replace('item 3','wrong alt'));
 Object.values(phase.stories)[0].imageRevision=images[1].sha256;
 assert.throws(()=>expectedLatestWithLessons(before,dated,date,images,phase),/latest_six_lessons_required/);
});
