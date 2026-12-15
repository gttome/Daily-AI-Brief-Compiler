import test from 'node:test';
import {execFileSync} from 'node:child_process';
test('legacy artifact remains exact under five years of new pages, mixed revisions fail closed',()=>{
 execFileSync('python3',['-I','-c',`
import os, tempfile, subprocess, runpy
from pathlib import Path
s=runpy.run_path('continuity/split_delivery.py')
with tempfile.TemporaryDirectory() as tmp:
 os.chdir(tmp)
 def git(*args):return subprocess.check_output(['git',*args]).decode().strip()
 git('init','-q')
 Path('site/briefs/2026-12-15').mkdir(parents=True)
 Path('site/index.html').write_bytes(b'original')
 Path('site/briefs/2026-12-15/audio.mp3').write_bytes(bytes(range(256)))
 git('add','site')
 git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-qm','baseline')
 ref=git('rev-parse','HEAD')
 base=s['inventory'](ref)
 s['materialize'](base,Path('export'))
 assert Path('export/index.html').read_bytes()==b'original'
 assert Path('export/briefs/2026-12-15/audio.mp3').read_bytes()==bytes(range(256))
 try:s['materialize'](base,Path('export'))
 except ValueError:pass
 else:raise AssertionError('Reused destination')
 current=dict(base)
 current['index.html']=('b'*40,30)
 for n in range(1826*12):current['stories/'+str(n)+'/index.html']=('a'*40,100000)
 day='2026-12-16'
 record=dict(schema='brief-delivery-v1',publication_authority=False,history=ref,edition=day,
             routes=dict.fromkeys(list(current)[:17]),entries={})
 receipt=dict(schema='brief-distribution-v1',verified=True,edition=day,history=ref,
              tag='reader-'+day+'-'+'a'*20,sha256='a'*64,bytes=100)
 p=s['plan'](base,current,record,receipt)
 assert p['legacy']['bytes']==264 and p['external_files']==21913 and not p['publication_authority']
 for tree,r in [(current,dict(receipt,verified=False)),(current,dict(receipt,history='0'*40)),
                ({'index.html':current['index.html']},receipt),
                ({**current,'briefs/2026-12-15/audio.mp3':('f'*40,256)},receipt)]:
  try:s['plan'](base,tree,record,r)
  except ValueError:continue
  raise AssertionError('Unsafe plan')
`],{stdio:'inherit'});
});
