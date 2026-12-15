import test from 'node:test';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
test('three pre-upload candidates retain mandatory production checks',()=>{
 for(const [flow,count] of [['shadow-compile',1],['external-image-only-replacement',2]]){
  const y=fs.readFileSync('.github/workflows/'+flow+'.yml','utf8');
  assert.equal(y.split('continuity/prepare_delivery.py').length-1,count);
  for(const part of y.split('continuity/prepare_delivery.py').slice(1)){
   assert.ok(part.includes('scripts/check-pages-budget.mjs'));
   assert.ok(part.indexOf('scripts/check-pages-budget.mjs')<part.indexOf('actions/upload-pages-artifact'));
  }
 }
});
test('preflight verifies archive, stages changes separately, refuses lost history and preserves rollback',()=>{
 execFileSync('python3',['-I','-c',`
from pathlib import Path
import runpy,tempfile,zipfile,json
s=runpy.run_path('continuity/prepare_delivery.py')
split=runpy.run_path('continuity/split_delivery.py')
with tempfile.TemporaryDirectory() as d:
 root=Path(d)/'source'
 day='2026-12-16'
 paths=list(s['ENTRY']+s['FEEDS'])+['briefs/'+day+'/'+n for n in ['index.html','trending-topics/index.html','audio/readiness.json']]+['briefs/2026-12-15/a.mp3']
 base={}
 for p in paths:
  x=root/p
  x.parent.mkdir(exist_ok=True,parents=True)
  data=day.encode()*100
  x.write_bytes(data)
  if day not in p:base[p]=(s['blob'](data),len(data))
 out=Path(d)/'stage'
 r=s['stage'](root,base,day,out)
 assert r['within_cap'] and not r['publication_authority']
 assert day in (root/'index.html').read_text() and s['ORIGIN'] in (out/'pages/index.html').read_text()
 assert not (out/'pages/briefs'/day).exists()
 with zipfile.ZipFile(out/'changes.zip') as z:assert z.read('briefs/'+day+'/index.html')==data
 (root/paths[-1]).unlink()
 try:s['stage'](root,base,day,Path(d)/'bad')
 except ValueError:pass
 else:raise AssertionError('lost history')
 prev=dict(history='a'*40,edition=day,schema='brief-split-v1',legacy={'tree':split['TREE']},publication_authority=False,package={'sha256':'a'*64})
 new=dict(prev,history='b'*40)
 split['preserve_previous'](out,prev,new)
 split['preserve_previous'](out,new,new)
 assert json.loads((out/'previous.json').read_text())==prev
`],{stdio:'inherit'});
});
