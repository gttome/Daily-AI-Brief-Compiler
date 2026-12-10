"""Replace only the preview chapter, preserving existing chapter recordings."""
import hashlib,json,re,sys,subprocess,tempfile
from pathlib import Path
from trend_narration import trend_chapters
from narrate import Narrator, encode
from transitions import render_transitions

site,models,receipt=map(Path,sys.argv[1:])
base='/Daily-AI-Brief-Compiler/'
dated='briefs/2026-12-10/'
folder=site/dated/'audio'
readyfile=folder/'readiness.json'
ready=json.loads(readyfile.read_text())
old=ready['manifest']
runtime,definition=(folder/old).read_text().strip().split('\n',1)
edition=json.loads(definition.removeprefix('const readerEdition=').removesuffix(';'))
topics=trend_chapters((site/dated/'trending-topics/index.html').read_bytes(),'2026-12-10')
voice=Narrator(models,models/'pcm')
changed=set()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,s):
    if not p.exists() or p.read_text()!=s:
        p.write_text(s);changed.add(p)
def local(url):
    assert url.startswith(base)
    return site/url.removeprefix(base)
def duration(p):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(p)]))
with tempfile.TemporaryDirectory() as tmp:
    raw=Path(tmp)/'cue.pcm'
    for mode,v in edition['versions'].items():
        before=list(v['chapters'])
        idx=next(i for i,c in enumerate(before) if c['id']=='trending')
        assert not before[idx].get('trend')
        new=[]
        for item in topics:
            captions=voice.record([item['title'],*item[mode]],raw)
            existing=set(folder.glob('*.mp3'))
            url=encode(raw,folder,base+dated+'audio/')
            p=local(url)
            if p not in existing:changed.add(p)
            new.append(dict(**{k:item[k] for k in ('id','anchor','title','trend')},start=0,paragraphs=captions,file=url))
        chapters=before[:idx]+new+before[idx+1:]
        # Rebuild the continuous download from the existing and new chapter MP3 bytes.
        # Use the measured file durations for the new combined timeline.
        start=0
        for c in chapters:
            offset=start-c['start']
            c['paragraphs']=[dict(p,start=p['start']+offset) for p in c['paragraphs']]
            c['start']=start
            start+=duration(local(c['file']))
        concat=Path(tmp)/'concat.txt'
        concat.write_text(''.join("file '"+str(local(c['file']).resolve()).replace("'","'\\''")+"'\n" for c in chapters))
        out=Path(tmp)/(mode+'.mp3')
        subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-f','concat','-safe','0','-i',str(concat),'-c','copy',str(out)],check=True)
        dest=folder/(sha(out)[:24]+'.mp3')
        if not dest.exists():dest.write_bytes(out.read_bytes());changed.add(dest)
        v.update(chapters=chapters,duration=duration(dest),download=base+dest.relative_to(site).as_posix())
        assert [c['trend'] for c in chapters if c.get('trend')]==list(range(1,11))
        assert all(c['source']==b['source'] and c['file']==b['file'] for c,b in zip(chapters[:6],before[:6]))
    # Use a version-specific transition directory so the previous manifest remains valid.
    prev=local(edition['choicePrompts'])
    target=folder/'trend-transition-v1'
    target.mkdir(exist_ok=True)
    import shutil
    for p in prev.glob('*.mp3'):
        q=target/p.name
        if not q.exists():shutil.copyfile(p,q);changed.add(q)
    render_transitions(edition['versions']['short']['chapters'],target/'transitions',models)
    changed.update((target/'transitions').glob('*.mp3'))
    edition['choicePrompts']=base+target.relative_to(site).as_posix()+'/'
    payload=runtime+'\nconst readerEdition='+json.dumps(edition,separators=(',',':'))+';\n'
    catalog=folder/('edition-'+hashlib.sha256(payload.encode()).hexdigest()[:16]+'.js')
    write(catalog,payload)
    player=Path(__file__).parent/'player'
    controls=(player/'controls.html').read_text()
    help_pattern=r'<dialog id="reader-help".*?</dialog>'
    help_text=re.search(help_pattern,controls,re.S)[0]
    for route in (dated+'index.html','index.html','latest.html'):
        p=site/route
        markup=p.read_text()
        if old not in markup:
            assert route!=dated+'index.html'
            continue
        old_js,=re.findall(r'src="('+base+r'reader-assets/[^/]+/navigation-[a-f0-9]+\.js)"',markup)
        code=(player/'reader.js').read_text()
        dest=local(old_js).with_name('trending-'+hashlib.sha256(code.encode()).hexdigest()[:16]+'.js')
        write(dest,code)
        markup=markup.replace(old,catalog.name).replace(old_js,base+dest.relative_to(site).as_posix())
        markup,n=re.subn(help_pattern,lambda _:help_text,markup,flags=re.S)
        assert n==1
        write(p,markup)
    ready.update(manifest=catalog.name,chapters=len(edition['versions']['short']['chapters']),trending_topics=10)
    write(readyfile,json.dumps(ready,indent=2)+'\n')
    assert sum(p.stat().st_size for p in site.rglob('*') if p.is_file())<970000000
    rows=[dict(route=p.relative_to(site).as_posix(),current_sha256=sha(p)) for p in sorted(changed)]
    assert all(re.fullmatch(r'[a-zA-Z0-9._/-]+',r['route']) and '..' not in r['route'] for r in rows), 'Unsafe correction route'
    receipt.write_text(json.dumps(dict(schema_version='dec10-trending-narration-v1',result='PASS',files_changed=len(rows),changed=rows,short_topics=10,full_topics=10)))
