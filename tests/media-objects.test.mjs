import test from 'node:test';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {publicImage} from '../scripts/pinned-images.mjs';
test('digest binding for reviewed images',()=>{
 const row={story_id:'test',sha256:'a'.repeat(64),delivery_url:'https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/media/'+'a'.repeat(64)+'.png'};
 assert.equal(publicImage(row,'2026-12-16','f'.repeat(40)),row.delivery_url);
 assert.throws(()=>publicImage({...row,sha256:'b'.repeat(64)},'2026-12-16','f'.repeat(40)));
});
test('isolated upload recovery, digest rejection and text-only reader',()=>{
 execFileSync('python3',['-I','-c',String.raw`
import sys,tempfile,os
from pathlib import Path as P
sys.path.insert(0,str(P('continuity').resolve()))
import objects as o
from unittest.mock import patch
with tempfile.TemporaryDirectory() as tmp:
 os.chdir(tmp)
 root=P('site')
 root.mkdir()
 b=b'isolated'
 f=root/'sound.mp3'
 f.write_bytes(b)
 (root/'index.html').write_text('test')
 table,files=o.collect(root,{})
 o.validate(table)
 assert len(files)==1
 with patch.object(o,'request',return_value=b) as get:
  o.transfer(files,resume=True)
  assert get.call_count==1 and len(get.call_args.args)==1
 with patch.object(o,'request',side_effect=[o.HTTPError('url',404,'absent',{},None),b'',b]) as send:
  o.transfer(files,resume=True)
  assert send.call_count==3 and send.call_args_list[1].args[1]==b
 with patch.object(o.time,'sleep'),patch.object(o,'request',side_effect=[ConnectionResetError(),b'',b'bad',b'',b]):
  o.transfer(files)
 for err in (OSError(),ValueError()):
  with patch.object(o.time,'sleep'),patch.object(o,'request',side_effect=err):
   try:o.transfer(files)
   except type(err):pass
   else:raise AssertionError('storage failure ignored')
 o.originals=lambda:{}
 try:o.copy_text(root,P('bad'))
 except ValueError:pass
 else:raise AssertionError('unmapped binary')
 (root/'data').mkdir()
 (root/o.INDEX).write_bytes(o.encode(table))
 o.copy_text(root,P('view'))
 assert not P('view/sound.mp3').exists() and P('view/index.html').is_file()
 f.write_bytes(b'changed')
 try:o.grant(files)
 except ValueError:pass
 else:raise AssertionError('digest drift')
`]);
});

test('production origin preserves historical job URLs in the continuity check',()=>{
 execFileSync('python3',['-I','-c',String.raw`
import os,runpy,tempfile,shutil
from pathlib import Path as P
configure=runpy.run_path('continuity/reader_origin.py')['configure']
src=P('scripts').resolve()
with tempfile.TemporaryDirectory() as tmp:
 os.chdir(tmp)
 P('scripts').mkdir()
 for f in ('assert-published-image-continuity.mjs','pinned-images.mjs'):shutil.copy(src/f,'scripts')
 configure()
 assert (src/'assert-published-image-continuity.mjs').read_bytes()==P('scripts/assert-published-image-continuity.mjs').read_bytes()
 assert 'gttome.github.io' not in P('scripts/pinned-images.mjs').read_text()
`]);
});
