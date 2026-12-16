import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {verifyClaims,verifyRendered} from '../compiler/claim-runtime.mjs';
test('rate direction, magnitude, source and scope must agree',()=>{
 const story={id:'go',source:{url:'https://go.dev/blog/llm-era'},summary:'Acceptance halved to 30%.',why_it_matters:''};
 const b={edition_date:'2026-12-16',stories:[story]};
 const c={story_id:'go',url:story.source.url,metric:'acceptance',scope:'casual contributors',phrase:story.summary,evidence:'their rate of successfully landing has halved to only 30%'};
 const proof={edition_date:b.edition_date,claims:[c]};
 verifyClaims(b,proof);
 assert.throws(()=>verifyClaims(b,null));
 for(const phrase of ['Acceptance stayed near 30%.','Acceptance fell by 30%.','Acceptance rose to 30%.','Acceptance fell to 20%.']){
  story.summary=c.phrase=phrase;
  assert.throws(()=>verifyClaims(b,proof));
 }
});
test('both menus, details and the permanent video use rounded advancing playback',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'runtime-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const url='https://example.org/video.mp4',day='2026-12-16';
 const check={url,observed_duration_seconds:535.766667,expected_seconds:495,playback_verified:true,playback_start_seconds:7,playback_end_seconds:9};
 const run=()=>verifyRendered(root,day,{videos:[{url}]},{checks:[check]});
 const write=(dir,time,menu='8:56')=>{
  fs.mkdirSync(path.join(root,dir),{recursive:true});
  fs.writeFileSync(path.join(root,dir,'index.html'),'Video · '+menu+'<strong>Duration:</strong> '+time+'<a href="'+url+'">Source</a>');
 };
 const dirs=['','briefs/'+day,'videos/'+day+'/agent-skills'];
 for(const dir of dirs)write(dir,'8:56');
 run();
 for(const dir of dirs){write(dir,'8:15');assert.throws(run);write(dir,'8:56')}
 write('','8:56','8:15');assert.throws(run);write('','8:56');
 check.playback_end_seconds=7;assert.throws(run);
});
