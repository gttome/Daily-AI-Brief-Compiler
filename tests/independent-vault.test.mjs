import test from 'node:test';
import {execFileSync} from 'node:child_process';

test('offline archive verifies chunks, deduplicates replay, rejects corruption and missing history',()=>{
 execFileSync('python3',['-I','-c',String.raw`
import sys,tempfile,pathlib
sys.path.insert(0,str(pathlib.Path('continuity').resolve()))
import vault as v,restore as r
v.BLOCK=64
P=pathlib.Path
day='2026-12-15'
paths=['index.html','latest.html','latest.md','data/archive-index.json','briefs/'+day+'/index.html','briefs/'+day+'/trending-topics/index.html']
for category,n in [('stories',6),('podcasts',2),('videos',2)]:
 paths.extend(category+'/'+day+'/'+str(i)+'/index.html' for i in range(n))
files={p:p.encode()*5 for p in paths}
files['also.html']=files['index.html']
def tree():
 return dict(sha='a'*40,truncated=False,tree=[dict(path='site/'+p,type='blob',mode='100644',sha=v.oid(b),size=len(b)) for p,b in files.items()])
with tempfile.TemporaryDirectory() as d:
 d=P(d)
 m=v.build(tree(),day,d/'first',lambda p,n:files[p])
 replay=v.build(tree(),day,d/'replay',lambda p,n:files[p])
 assert replay.name==m.name and replay.read_bytes()==m.read_bytes()
 snap=r.load(m)
 assert len(snap['objects'])==len(files)-1
 r.restore(m,d/'copy')
 for p,b in files.items():assert (d/'copy/Daily-AI-Brief-Compiler'/p).read_bytes()==b
 same=v.build(tree(),day,d/'repeat',lambda *args:1/0,snap)
 assert not list((d/'repeat').glob('pack*'))
 files.pop('also.html')
 try:v.build(tree(),day,d/'lost',lambda *args:1/0,snap)
 except ValueError:pass
 else:raise AssertionError('missing history accepted')
 next((d/'first').glob('pack*')).write_bytes(b'broken')
 try:r.restore(m,d/'broken')
 except ValueError:pass
 else:raise AssertionError('corruption accepted')
 assert not (d/'broken').exists()
`],{stdio:'inherit'});
});
