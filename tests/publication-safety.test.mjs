import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {preflight,historicalParity} from '../scripts/publication-safety.mjs';
const day='2026-12-16';
test('forecast counts paths separately and reports unknown audio honestly',()=>{
 const entry=(p,n)=>'100644 blob '+'a'.repeat(40)+' '+n+'\tsite/'+p+'\0';
 const a=entry('index.html',916000000);
 assert.equal(preflight(a,day).local_audio_proxy_margin,null);
 const r=preflight(a+entry('briefs/2026-12-15/audio/a.mp3',45000000)+entry('x',1000000),day);
 assert.equal(r.reader_margin,8000000);
 assert.equal(r.local_audio_proxy_margin,-37000000);
 assert.throws(()=>preflight('',day));
});
test('publication commands reject a lost URL, byte drift and oversized staging',t=>{
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'brief-safety-'));
 t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
 const old='stories/2026-12-15/test/index.html';
 const history=path.join(cwd,'history/site');
 function write(dir,p,data){
  const f=path.join(cwd,dir,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,data);
 }
 for(const dir of ['history/site','build/shadow','build/patched']){
  write(dir,old,'prior');write(dir,'index.html',dir);
  write(dir,'reader-assets/audio.mp3','saved');
 }
 for(const [root,mode,job] of [['build/shadow','reader','shadow-compile'],['build/patched','complete','external-image-only-replacement']]){
  const invoke=()=>spawnSync(process.execPath,[path.resolve('scripts/check-pages-budget.mjs'),root,mode,'out.json',day],
    {cwd,env:{...process.env,GITHUB_WORKFLOW:job}});
  const result=()=>JSON.parse(fs.readFileSync(path.join(cwd,'out.json')));
  assert.equal(invoke().status,0);assert.equal(result().history.paths,3);
  write(root,old,'alter');
  assert.equal(invoke().status,1);assert.equal(result().result,'HISTORY_MISMATCH');
  write(root,old,'prior');fs.unlinkSync(path.join(cwd,root,'reader-assets/audio.mp3'));
  assert.equal(invoke().status,1);assert.equal(result().history.missing_count,1);
  write(root,'reader-assets/audio.mp3','saved');
  fs.truncateSync(path.join(cwd,root,'index.html'),1000000001);
  assert.equal(invoke().status,1);assert.equal(result().result,'OVER_BUDGET');
  assert.equal(historicalParity(history,path.join(cwd,root),day).pass,true);
 }
});
import {transportWindow} from '../continuity/catalog.mjs';
test('three real dates required, missing, stale or incomplete receipts never qualify',()=>{
 function dayRecord(d){
  const history='a'.repeat(40),edition=d,tag='audio-'+d+'-fixture';
  return {bounded:{edition,history,actual_bytes:500,missing_paths:0,publication_authority:false,
    package_files:17,package_sha256:'b'.repeat(64),overlay_within_target:true,
    media:{pinned_images:6,audio_assets:20,audio_bytes:1000}},
   storage:{edition,history,site_bytes:500,audio_tag:tag,pinned_images:6,audio_release_bytes:1000},
   continuity:{edition,history,released_audio:tag,pinned_pngs:6},
   combined:{edition_date:d,compiler_verified:true,images_released:true}};
 }
 const window=transportWindow('2027-01-01',dayRecord);
 assert.equal(window.consecutive,3);assert.equal(window.observations[2].edition,'2026-12-30');
 assert.equal(window.publication_authority,false);
 assert.equal(transportWindow(day,()=>dayRecord(day)).consecutive,1);
 assert.equal(transportWindow(day,()=>{throw Error()}).consecutive,0);
 assert.equal(transportWindow(day,d=>{const r=dayRecord(d);r.bounded.history='x';return r}).consecutive,0);
});
test('private backup detects damaged copies and rejects untrusted delivery paths',()=>{
 const code=`
import runpy,tempfile,zipfile,json
from pathlib import Path
r=runpy.run_path('continuity/recover_edition.py')
d='2026-12-16'
with tempfile.TemporaryDirectory() as root:
 p=Path(root)/'sample.zip'
 with zipfile.ZipFile(p,'x') as z:
  z.writestr('sample','broken')
  z.writestr('RESTORE.json',json.dumps({'files':{'sample':r['digest'](b'original')}}))
 try:r['verify'](p)
 except ValueError:pass
 else:raise AssertionError('corruption accepted')
 check=r['legal']
 assert all(not check(n) for n in ('/absolute','../file','foo/../file','a//x','a?b'))
 rows=[dict(story_id='id'+str(i),route='briefs/images/'+d+'/'+str(i)+'.png',bytes=50,sha256='a'*64) for i in range(6)]
 images={'result':'RELEASED_VERIFIED','edition_date':d,'images':rows,'staged_package_head':'a'*40}
 assert len(r['plan_media'](d,{'date':d},images))==6
 rows[0]['delivery_url']='https://example.invalid/bad'
 try:r['plan_media'](d,{'date':d},images)
 except ValueError:pass
 else:raise AssertionError('foreign host accepted')
`;
 const result=spawnSync('python3',['-B','-c',code],{encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
});
