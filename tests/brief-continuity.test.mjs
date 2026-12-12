import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {controller,incidentHistory,centralClock,milestones,preflight,reserves,priorities} from '../operations/brief-continuity.mjs';
import {nextPublicationHealth} from '../scripts/record-publication-health.mjs';
const date='2026-12-13',now='2026-12-13T12:55:00Z',head='e'.repeat(40);
const health={edition_date:date,status:'BLOCKED_PUBLICATION',outstanding_blocker:{stage:'VIDEO_PLAYBACK'}};
const ctx={activeRun:false,editionDate:date,observedAt:now,expectedHead:head,observedHead:head,health,
 state:{execution_id:'one',edition_date:date,state:'RESEARCH'},ownership:{writer:'existing_recovery_guard',checked_at:now,
 primary_active:false,pending_publication_pr:false,healthy_image_lease:false,recent_semantic_progress:false}};
const temp=t=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'brief-continuity-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir};
const rules=JSON.parse(fs.readFileSync('config/brief-recovery-registry.json')).rules;
test('active owner, stale lease, CAS change, repeated error, exhausted guard and different edition cannot write',()=>{
 assert.equal(controller(ctx).guard_write_allowed,true);
 for(const delta of [{activeRun:null},{activeRun:true},{ownership:{...ctx.ownership,primary_active:true}},{ownership:{...ctx.ownership,checked_at:'2026-12-12T01:00Z'}},{observedHead:'a'.repeat(40)},{attempts:1},{state:{edition_date:'2026-12-14'}},{priorFailure:{stage:'VIDEO_PLAYBACK',digest:head,error:'x'},error:'x',inputDigest:head}])
  assert.equal(controller({...ctx,...delta}).guard_write_allowed,false);
});
test('terminal, pending and missing image handoffs preserve reader and accepted art',()=>{
 for(const [status,expected] of [['RELEASED_VERIFIED','VERIFY_LIVE_ONLY'],['PUBLISHED_PENDING','EXISTING_IMAGE_WORKER'],[null,'RECONCILE_IMAGE_HANDOFF']]){
  const c=controller({...ctx,state:{edition_date:date,state:'SHADOW_VERIFIED'},imageIndex:{editions:[{edition_date:date,status}]}});
  assert.equal(c.next,expected);assert(!c.guard_write_allowed&&!c.regenerate_accepted_images);
 }
});
test('Chicago milestones in winter, summer, DST, stalls and overdue runs',()=>{
 assert.equal(centralClock(now),'2026-12-13T06:55');
 assert.equal(centralClock('2026-07-01T13:00Z'),'2026-07-01T08:00');
 assert.equal(centralClock('2026-03-08T08:00Z'),'2026-03-08T03:00');
 assert.equal(milestones(date,now).filter(m=>m.reached).length,7);
 assert(controller({...ctx,progressAt:'2026-12-13T12:10Z'}).stalled);
 assert.equal(controller({...ctx,observedAt:'2026-12-13T14:00Z'}).deadline,'OVERDUE');
});
test('reserve bins discard stale, repeated, disabled by qualification, or unproven alternatives',()=>{
 const bundle={edition_date:date,stories:[{source:{url:'https://example.org/used'}}]};
 const a={edition_date:date,kind:'video',qualified:true,reviewed_at:'2026-12-13T01:00Z',expires_at:'2026-12-13T15:00Z',url:'https://example.org/v',evidence:'record',playback_pass:true,history_clear:true};
 const rows=[{...a,url:'https://example.org/used'},{...a,qualified:false},{...a,expires_at:now},{...a,history_clear:false},{...a,playback_pass:false},{...a,edition_date:'2026-12-12'}];
 assert.equal(reserves(bundle,rows,date,now).video.length,0);
 const b=reserves(bundle,[a,a,{...a,kind:'article',url:'https://example.org/skill',focus:'Agents for Everyone',agent_skills:true,public_narration:true}],date,now);
 assert.equal(b.video.length,1);assert.equal(b.skills.length,1);assert.equal(b.public_original.length,0);
});
test('preflight finds broken counts, source duplication, skills, identity, and mix without publication authority',()=>{
 const p=preflight({stories:[{id:'a',source:{url:'https://example.org'}},{id:'a',source:{url:'https://example.org'}}]},date);
 for(const x of ['EDITION','STORY_IDS','COUNT_videos','CHECK_URL_stories','FOCUS','SKILLS'])assert(p.issues.includes(x));
 assert(p.advisory);
});
test('same-run retries remain distinct, idempotent, evidence bound and ranked',()=>{
 let h=null;
 const base={editionDate:date,status:'BLOCKED_PUBLICATION',stage:'VIDEO_PLAYBACK',runUrl:'https://github.com/gttome/Daily-AI-Brief-Compiler/actions/runs/123',observedAt:now};
 for(const attempt of [1,1,2])h=nextPublicationHealth({...base,previous:h,attempt});
 assert.equal(incidentHistory(h)[0].seconds_to_reader,null);
 h=nextPublicationHealth({...base,previous:h,status:'READER_VERIFIED',stage:'READER_PUBLICATION',observedAt:'2026-12-13T13:00Z'});
 const incidents=incidentHistory(h);assert.equal(incidents.length,2);assert.equal(incidents[1].seconds_to_reader,300);
 assert.equal(priorities(h,rules,incidents)[0].count,2);
});
for(const kind of ['audio','trends'])test(kind+' partial output, command failure and successful atomic promotion',t=>{
 const cwd=temp(t),root=kind==='audio'?'build/shadow':'build/current',dated='briefs/'+date+'/index.html';
 fs.mkdirSync(path.join(cwd,root,'briefs',date),{recursive:true});
 for(const r of ['index.html','latest.html',dated])fs.writeFileSync(path.join(cwd,root,r),'core');
 const run=cmd=>execFileSync('bash',[path.resolve('scripts/stage-optional-component.sh'),kind,'bash','-c',cmd],{cwd,env:{...process.env,TARGET_DATE:date}});
 const home=()=>fs.readFileSync(path.join(cwd,root,'index.html'),'utf8');
 run('echo partial > "$BRIEF_STAGE_DIR/index.html";exit 1');assert.equal(home(),'core');
 run('rm "$BRIEF_STAGE_DIR/latest.html"');assert.equal(home(),'core');
 run('printf enhanced > "$BRIEF_STAGE_DIR/index.html"');assert.equal(home(),'enhanced');
});
test('upload waits for matching listings and rejects stale and ambiguous artifacts',t=>{
 const cwd=temp(t);
 fs.writeFileSync(cwd+'/sleep','#!/bin/sh\nexit 0\n',{mode:0o755});
 const env={...process.env,PATH:cwd+':'+process.env.PATH,GITHUB_RUN_ID:'42',GITHUB_RUN_ATTEMPT:'2',GITHUB_REPOSITORY:'test/fixture'};
 const name='daily-compiler-pages-42-2',a={name,expired:false,size_in_bytes:24,id:11};
 const run=(list,expected=name)=>{
  fs.writeFileSync(cwd+'/gh',"#!/bin/sh\necho '"+JSON.stringify({artifacts:list})+"'\n",{mode:0o755});
  return execFileSync('bash',['scripts/wait-image-pages-artifact.sh',expected,cwd+'/evidence.json'],{env,stdio:'pipe'}).toString();
 };
 assert.match(run([a]),/STABLY_VISIBLE/);assert.throws(()=>run([a,a]));assert.throws(()=>run([a],name+'-old'));
});
