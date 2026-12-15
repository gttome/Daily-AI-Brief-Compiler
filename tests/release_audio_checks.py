import json,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,'edition-audio')
import release_audio as m

class Media(unittest.TestCase):
    def setUp(self):
        temp=tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.site=Path(temp.name)/'site'
        self.date=d='2026-12-16'
        self.history=Path(temp.name)/'history'
        self.folder=f=self.site/'briefs'/d/'audio'
        self.base=b='/Daily-AI-Brief-Compiler/briefs/'+d+'/audio/'
        def write(k):
            p=f/k
            p.parent.mkdir(parents=True,exist_ok=True)
            p.write_bytes(k.encode()*512)
            return b+k
        self.private=write('private/track.bin')
        self.publisher=write('publisher.mp3')
        for n in m.CHOICES:write('podcasts/'+n+'.mp3')
        for n in ['move-article','welcome']+['offer-'+str(i) for i in range(1,6)]:
            write('podcasts/transitions/'+n+'.mp3')
        chapters=[dict(article=True,file=write('%024x.mp3'%i),source=dict(file=self.publisher,
            deepDive=dict(file=write('podcasts/%020x.mp3'%i),prompt=write('podcasts/%020x.mp3'%99)),
            podcast=dict(file=write('podcasts/%020x.mp3'%(i+10))))) for i in range(6)]
        self.data=dict(date=d,choicePrompts=b+'podcasts/',versions={v:dict(chapters=chapters,
            download=write('%024x.mp3'%(100+i))) for i,v in enumerate(('short','full'))})
        raw='const readerRuntime="runtime";\nconst readerEdition='+json.dumps(self.data)+';\n'
        name='edition-'+m.sha(raw.encode())[:16]+'.js'
        (f/name).write_text(raw)
        (f/'readiness.json').write_text(json.dumps(dict(date=d,manifest=name)))
        for p in (self.site/'index.html',self.site/'latest.html',f.parent/'index.html'):p.write_text(b+name)
        self.index=m.plan(f,d,self.data)
    def test_mapping(self):
        data=m.remap(self.data,self.index)
        self.assertEqual(data['versions']['full']['chapters'][0]['source']['file'],self.publisher)
        self.assertTrue(data['versions']['short']['download'].startswith(m.HOST+self.index['tag']+'/'))
        self.assertNotIn('private/track.bin',[r['path'] for r in self.index['assets']])
        path=self.folder/self.index['assets'][0]['path']
        path.write_bytes(b'x'*600)
        self.assertNotEqual(m.plan(self.folder,self.date,self.data)['tag'],self.index['tag'])
    def test_reject(self):
        c=self.data['versions']['short']['chapters'][0]
        c['source']['file']=c['file']
        with self.assertRaises(ValueError):m.plan(self.folder,self.date,self.data)
        c['source']['file']=None
        p=self.folder/'podcasts/transitions/welcome.mp3'
        p.unlink()
        with self.assertRaises(ValueError):m.plan(self.folder,self.date,self.data)
        p.symlink_to(self.folder/'private/track.bin')
        with self.assertRaises(ValueError):m.plan(self.folder,self.date,self.data)
    def test_install(self):
        with patch.object(m,'publish'),patch.object(m,'verify_remote'):
            m.run(self.site,self.date,self.history)
        receipt=json.loads((self.folder/'readiness.json').read_text())
        self.assertEqual(receipt['audio_release'],self.index)
        for p in (self.site/'index.html',self.site/'latest.html',self.folder.parent/'index.html'):
            self.assertIn(receipt['manifest'],p.read_text())
        for r in self.index['assets']:
            archive=self.site.parent/('local-audio-'+self.date)/r['path']
            self.assertEqual(m.sha(archive.read_bytes()),r['sha256'])
        self.assertTrue((self.folder/'private/track.bin').exists() and (self.folder/'publisher.mp3').exists())
    def test_fallback(self):
        def state():return {p:m.sha(p.read_bytes()) for p in self.site.rglob('*') if p.is_file()}
        before=state()
        with patch.object(m,'publish'),patch.object(m,'verify_remote',side_effect=ValueError):
            m.run(self.site,self.date,self.history)
        self.assertEqual(state(),before)
        with (self.site/'large').open('wb') as f:f.truncate(970000000)
        with patch.object(m,'publish',side_effect=ValueError):
            with self.assertRaises(ValueError):m.run(self.site,self.date,self.history)
    def test_restore(self):
        import io,export_release
        refs={m.HOST+self.index['tag']+'/'+r['name']:r['path'] for r in self.index['assets']}
        def fetch(url,timeout):return io.BytesIO((self.folder/refs[url]).read_bytes())
        target=self.site.parent/'restore'
        with patch.object(export_release,'urlopen',fetch):
            export_release.export(self.index,target)
            with self.assertRaises(FileExistsError):export_release.export(self.index,target)
        self.assertEqual(json.loads((target/'verified.json').read_text()),self.index)
        for r in self.index['assets']:
            self.assertEqual((target/r['path']).read_bytes(),(self.folder/r['path']).read_bytes())
        self.index['assets'][0]['path']='../private.bin'
        with self.assertRaises(ValueError):export_release.validate(self.index)
    def test_retry_same_inventory(self):
        with patch.object(m.time,'sleep'),patch.object(m,'publish',side_effect=[TimeoutError(),None]) as up,patch.object(m,'verify_remote',side_effect=[ConnectionError(),None]) as verify:
            m.deliver(self.folder,self.index)
            self.assertEqual(up.call_count,2)
            self.assertEqual(verify.call_count,2)
            self.assertEqual(up.call_args_list[0],up.call_args_list[1])
        with patch.object(m,'publish'),patch.object(m,'verify_remote',side_effect=ValueError('mismatch')) as verify:
            with self.assertRaises(ValueError):m.deliver(self.folder,self.index)
            self.assertEqual(verify.call_count,1)
        with patch.object(m.time,'sleep'),patch.object(m,'public_metadata',side_effect=TimeoutError()),patch.object(m,'publish',side_effect=TimeoutError()) as up:
            with self.assertRaises(TimeoutError):m.deliver(self.folder,self.index)
            self.assertEqual(up.call_count,2)

    def test_lost_acknowledgment(self):
        rows=[dict(name=r['name'],state='uploaded',size=r['bytes'],digest='sha256:'+r['sha256'])
              for r in self.index['assets']]
        release=dict(id=7,draft=False,published_at='2026-12-16',tag_name=self.index['tag'])
        with patch.object(m.time,'sleep'),patch.object(m,'publish',side_effect=TimeoutError()), \
             patch.object(m,'public_metadata',side_effect=[release,rows]),patch.object(m,'verify_remote') as verify:
            m.deliver(self.folder,self.index)
            verify.assert_called_once_with(self.index)
        for meta,items in [(dict(release,draft=True),rows),(dict(release,tag_name='wrong'),rows),
                           (release,rows[1:]),(release,rows+[rows[0]]),
                           (release,[dict(rows[0],digest='bad')]+rows[1:])]:
            with patch.object(m,'public_metadata',side_effect=[meta,items]),self.assertRaises(ValueError):
                m.published_exactly(self.index)
        with patch.object(m,'publish',side_effect=ValueError('conflict')),patch.object(m,'public_metadata') as read:
            with self.assertRaises(ValueError):m.deliver(self.folder,self.index)
            read.assert_not_called()

    def test_recovery_pagination(self):
        entries=[dict(name=str(i),bytes=42,sha256='b'*64) for i in range(119)]
        rows=[dict(name=r['name'],state='uploaded',size=42,digest='sha256:'+r['sha256']) for r in entries]
        meta=dict(id=5,draft=False,published_at='2026-12-16',tag_name=self.index['tag'])
        with patch.object(m,'public_metadata',side_effect=[meta,rows[:100],rows[100:]]) as read:
            m.published_exactly(dict(self.index,assets=entries))
            self.assertEqual(read.call_count,3)

    def test_conflict(self):
        def api(path):
            if '/' not in path[9:]:return dict(tag_name=self.index['tag'],draft=False)
            return [dict(name=self.index['assets'][0]['name'],size=1,digest='bad')]
        with patch.object(m,'gh',return_value='url/9') as gh,patch.object(m,'api',api):
            with self.assertRaises(ValueError):m.publish(self.folder,self.index)
            self.assertEqual(gh.call_count,1)

if __name__=='__main__':unittest.main()
