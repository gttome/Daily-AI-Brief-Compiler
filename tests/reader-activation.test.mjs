import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
test('all active production jobs are Sites only',()=>{
 for(const name of ['late-top10','shadow-compile','external-image-only-replacement']){
  const wf=fs.readFileSync('.github/workflows/'+name+'.yml','utf8');
  assert.doesNotMatch(wf,/uses: actions\/(deploy-pages|upload-pages-artifact|configure-pages)|pages: write|id-token: write/);
  assert.match(wf,/continuity\/publish_reader.py/);
  assert.match(wf,/github.ref == 'refs\/heads\/main'/);
 }
});
test('isolated worktree, release readback failure and fast-forward restoration',()=>{
 execFileSync('python3',['-I','-c',String.raw`
import os,tempfile,pathlib,runpy,json
s=runpy.run_path('continuity/publish_reader.py')
g=s['git']
with tempfile.TemporaryDirectory() as d:
 os.chdir(d)
 for k in ("GIT_DIR","GIT_WORK_TREE","GIT_INDEX_FILE"): os.environ.pop(k,None)
 g('init','--bare','remote')
 g('init','runner')
 os.chdir('runner')
 g('remote','add','origin','../remote')
 open('secret','w').write('ignored')
 g('add','secret')
 g('commit','-m','seed')
 parent=g('rev-parse','HEAD')
 os.mkdir('site')
 open('site/index.html','w').write('public')
 rev=s['snapshot'](pathlib.Path('site'),parent,'sample')
 assert g('ls-tree','-r','--name-only',rev)=='site/index.html'
 assert g('show',rev+':site/index.html')=='public'
 assert g('ls-files')=='secret'
 old={'sequence':1,'stage':'archive'}
 new={'sequence':2,'stage':'reader'}
 def verify(rec,live):
  if rec==new:raise ConnectionError('negative test')
  assert rec['sequence']==3
 s['promote'].__globals__['verify']=verify
 try:s['promote'](old,new,rev)
 except ConnectionError:pass
 else:raise RuntimeError('rollback missing')
 g('fetch','origin',s['REF'])
 r=json.loads(g('show','FETCH_HEAD:active.json'))
 assert r==dict(old,sequence=3)
 print('PASS git isolation, public snapshot, failed activation and rollback',r)
`]);
});
