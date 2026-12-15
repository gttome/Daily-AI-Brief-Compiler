"""Publish immutable public reader data. Never request or write a Pages deployment."""
import datetime, hashlib, json, os, re, subprocess, sys, tempfile, time
from pathlib import Path
from urllib.request import Request, urlopen
from concurrent.futures import ThreadPoolExecutor

BASE = 'https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/'
REF = 'refs/heads/reader-live'
REPO = 'gttome/Daily-AI-Brief-Compiler'
RAW = 'https://raw.githubusercontent.com/'+REPO+'/'
AUTHOR = ['-c','user.name=Daily Brief','-c','user.email=actions@users.noreply.github.com']

sys.path.insert(0,str(Path(__file__).resolve().parent))
import objects

def git(*args, data=None, env=None):
    return subprocess.check_output(['git',*AUTHOR,*args],input=data,env=env).decode().strip()

def require(ok, message):
    if not ok:
        raise RuntimeError(message)

def commit(tree, parent, message):
    return git('commit-tree',tree,'-p',parent,'-m',message)

def aliases(root, day, stage, previous, entries):
    # Git aliases point at the same reviewed binaries. Never copy media to Pages.
    out={}
    for line in git('ls-tree','-r',previous,'site/briefs/images/').splitlines():
        meta,name=line.split('\t')
        key=name[5:]
        if not (root/key).exists():
            require(re.fullmatch(r'briefs/images/20[0-9-]+/dab-edition-20[0-9-]+-m[0-9]{2}[.]png',key),'unknown missing image')
            out[key]=meta.split()[2]
    if stage in ('images','final'):
        receipt=json.loads(Path('build/evidence/only-image-paths-prepared.json').read_text())
        require(receipt['edition_date']==day and len({i['route'] for i in receipt['images']})==6,'six images required')
        for item in receipt['images']:
            route=item['route']
            require(re.fullmatch(f'briefs/images/{day}/dab-edition-{day}-m(01|02|10|11|12|14)[.]png',route),'invalid alias')
            require(re.fullmatch('[a-zA-Z0-9_-]+',item['story_id']),'invalid story')
            binary=Path('external-image-packages',day,'images',item['story_id']+'.png').read_bytes()
            digest=hashlib.sha256(binary).hexdigest()
            require(digest==item['sha256'],'image mismatch')
            require(objects.inventory(root).get(route)==digest+'.png','missing R2 image alias')
            entries[route]=digest
    return out

def snapshot(root, parent, label, images=None):
    with tempfile.TemporaryDirectory() as tmp:
        env = dict(os.environ,GIT_INDEX_FILE=tmp+'/index')
        git('--work-tree='+str(root.resolve()),'add','--force','--all','--','.',env=env)
        for name,obj in (images or {}).items():
            git('update-index','--add','--cacheinfo','100644',obj,name,env=env)
        tree = git('write-tree',env=env)
    entries=git('ls-tree','-rz',tree).split('\0')
    require(all(not e or e.startswith('100644 blob ') or e.startswith('100755 blob ') for e in entries),'unsafe entry')
    return commit(git('mktree',data=f'040000 tree {tree}\tsite\n'.encode()),parent,label)

def switch(parent, record):
    data = (json.dumps(record,separators=(',',':'))+'\n').encode()
    require(len(data)<65536,'oversized pointer')
    obj=git('hash-object','-w','--stdin',data=data)
    tree=git('mktree',data=f'100644 blob {obj}\tactive.json\n'.encode())
    head=commit(tree,parent,'Reader sequence '+str(record['sequence']))
    git('push','origin',head+':'+REF)
    return head

def read(url, revision, digest):
    req=Request(url,headers={'X-Brief-Source':'1','Cache-Control':'no-cache','User-Agent':'Daily-Brief-Readback'})
    with urlopen(req,timeout=25) as res:
        require(res.status==200 and res.url==url,'wrong destination')
        if revision:
            require(res.headers.get('X-Brief-Revision')==revision,'old revision')
        require(hashlib.sha256(res.read(33554433)).hexdigest()==digest,'readback mismatch')

def verify(record, live):
    rev=record['history']
    def one(path):
        url=(BASE if live else RAW+rev+'/site/')+path+'?readback='+str(time.time_ns())
        if not live and path.startswith('briefs/images/') and record.get('media'):
            url=BASE+'media/'+record['entries'][path]+'.png'
        read(url,rev if live else None,record['entries'][path])
    pending=set(record['entries'])
    with ThreadPoolExecutor(4) as pool:
        for delay in [0,10,20,30,45,60,90,90]:
            time.sleep(delay)
            jobs={p:pool.submit(one,p) for p in pending}
            pending={p for p,j in jobs.items() if j.exception()}
            if not pending:
                return
            print('Waiting for verified readback',sorted(pending)[:3],flush=True)
    raise RuntimeError('unverified release')

def promote(old, new, revision):
    head=switch(revision,new)
    try:
        verify(new,True)
    except Exception:
        restored=dict(old,sequence=new['sequence']+1)
        switch(head,restored)
        verify(restored,True)
        raise

def run(root, day, stage):
    require(datetime.date.fromisoformat(day).isoformat()==day and day>='2026-12-16','frozen edition')
    require(os.environ.get('GITHUB_REF')=='refs/heads/main' and os.environ.get('GITHUB_REPOSITORY')==REPO,'protected main only')
    require(git('ls-remote','origin','refs/heads/main').split()[0]==git('rev-parse','HEAD')==os.environ['GITHUB_SHA'],'stale code')
    outputs={'reader':'build/shadow','images':'build/patched','final':'build/patched','ranking':'history/site'}
    require(stage in outputs and root==Path(outputs[stage]),'wrong output')
    if stage=='reader':
        table=objects.inventory(root)
        objects.validate(table)
        require(any(n.startswith('briefs/'+day+'/audio/') and n.endswith('.mp3') for n in table),'no external audio')
        require((root/'briefs'/day/'trending-topics/index.html').is_file(),'missing Top 10')
        print('Isolated candidate only. Activation requires protected image merge.')
        return
    git('fetch','origin',REF)
    parent=git('rev-parse','FETCH_HEAD')
    old=json.loads(git('show',parent+':active.json'))
    require(old['schema']=='brief-live-v1' and old['edition']<=day and (stage=='images' or old['edition']==day),'stale or premature release')
    require(not (day==old['edition'] and stage=='reader' and old['stage'] in ('images','final')),'would overwrite released images')
    edition='briefs/'+day+'/'
    names=['index.html','latest.html','daily-feed.xml','feed.xml','feed.json','data/archive-index.json','briefs-archive/index.html','sources/index.html','subscribe/index.html',edition+'index.html',edition+'audio/readiness.json']
    names.extend(str(p.relative_to(root)) for category in ('stories','videos','podcasts','briefs') for p in (root/category/day).rglob('index.html'))
    require(len(set(names))>=21 and day in (root/'index.html').read_text(),'incomplete edition')
    entries={p:hashlib.sha256((root/p).read_bytes()).hexdigest() for p in sorted(set(names))}
    if stage=='ranking':
        # Only an additive catch-up on the active edition is permitted.
        require((root/edition/'trending-topics/index.html').is_file(),'ranking absent')
        before=git('-C','history','rev-parse','HEAD:site/index.html')
        require(before==git('rev-parse',old['history']+':site/index.html'),'stale reader backup')
        for name,digest in old['entries'].items():
            if name.startswith('briefs/images/'):
                entries[name]=digest
    if stage=='final':
        names=['image-jobs/index.json','image-jobs/'+day+'/release.json']
        entries.update({n:objects.digest(root/n) for n in names})
    if stage!='ranking':
        objects.prepare(root,day,stage)
    table=objects.inventory(root)
    objects.validate(table)
    require(table and (root/edition/'trending-topics/index.html').is_file(),'incomplete staged reader')
    entries[objects.INDEX]=objects.digest(root/objects.INDEX)
    images=aliases(root,day,stage,old['history'],entries)
    with tempfile.TemporaryDirectory() as tmp:
        view=Path(tmp)/'site'
        objects.copy_text(root,view)
        revision=snapshot(view,parent,stage+' '+day+' '+os.environ['GITHUB_RUN_ID']+'-'+os.environ['GITHUB_RUN_ATTEMPT'],images)
    if stage=='ranking':
        delta=set(git('diff','--name-only',old['history'],revision,'--','site').splitlines())
        allowed={'site/'+x['route'] for x in json.loads(Path('late-top10-changes.json').read_text())['changed']}
        require(delta and delta<=allowed,'unrelated changes in ranking')
    record=dict(schema='brief-live-v1',edition=day,sequence=old['sequence']+1,stage=old['stage'] if stage=='ranking' else stage,history=revision,entries=entries,media=entries[objects.INDEX])
    # Publish data before advancing the selector. A failed preflight leaves active.json unchanged.
    git('push','origin',revision+':refs/tags/reader-data-'+revision)
    verify(record,False)
    if stage=='images':
        Path('build/previous-reader.json').write_text(json.dumps(dict(old=old,candidate=revision,sequence=record['sequence'])))
    promote(old,record,revision)
    with open(os.environ['GITHUB_OUTPUT'],'a') as f:
        print('page_url='+BASE,file=f)
        print('revision='+revision,file=f)

def undo_candidate(path):
    require(os.environ.get('GITHUB_REF')=='refs/heads/main' and os.environ.get('GITHUB_REPOSITORY')==REPO,'protected main only')
    saved=json.loads(path.read_bytes())
    git('fetch','origin',REF)
    parent=git('rev-parse','FETCH_HEAD')
    current=json.loads(git('show',parent+':active.json'))
    if current.get('history')!=saved['candidate'] or current.get('sequence')!=saved['sequence']:
        print('Selector changed or rollback already complete. No write.')
        return
    restored=dict(saved['old'],sequence=current['sequence']+1)
    switch(parent,restored)
    verify(restored,True)

if __name__=='__main__':
    if sys.argv[1]=='undo':
        undo_candidate(Path('build/previous-reader.json'))
    else:
        run(Path(sys.argv[1]),*sys.argv[2:])
