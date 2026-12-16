"""Media storage by SHA-256. Only exact grant metadata enters Git."""
import argparse,concurrent.futures,hashlib,json,os,re,shutil,subprocess,sys,time
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError

BASE='https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/'
ANCHOR='1c79a3ebee69546afe3c9f8b114b239affac05e7'
MEDIA=set('mp3 png svg jpg jpeg gif webp avif bin enc mp4 wav ogg m4a webm'.split())
INDEX='data/media.json'
def check(ok,msg):
    if not ok:raise ValueError(msg)
def sha(data):return hashlib.sha256(data).hexdigest()
def encode(obj):return json.dumps(obj,sort_keys=True,separators=(',',':')).encode()
def digest(f):
    h=hashlib.sha256()
    with f.open('rb') as stream:
        for b in iter(lambda:stream.read(1048576),b''):h.update(b)
    return h.hexdigest()
def git(*args,data=None,env=None):
    return subprocess.check_output(['git','-c','user.name=Daily Brief','-c','user.email=actions@users.noreply.github.com',*args],input=data,env=env).decode().strip()
def grant(files):
    sizes={}
    for k,p in files.items():
        check(re.fullmatch('[a-f0-9]{64}[.][a-z0-9]+',k) and k.split('.')[1] in MEDIA and
              0<p.stat().st_size<=33554432 and digest(p)==k[:64],k)
        sizes[k]=p.stat().st_size
    check(0<len(files)<=512,'invalid grant size')
    ticket=encode(dict(schema='brief-objects-v1',files=sizes))
    return sha(ticket),ticket
def authorize(key,ticket):
    check(os.environ.get('GITHUB_REF')=='refs/heads/main' and os.environ.get('GITHUB_REPOSITORY')=='gttome/Daily-AI-Brief-Compiler','main only')
    ref='refs/heads/media-intake'
    obj=git('hash-object','-w','--stdin',data=ticket)
    import tempfile
    for attempt in range(3):
        git('fetch','--no-tags','origin',ref)
        parent=git('rev-parse','FETCH_HEAD')
        with tempfile.TemporaryDirectory() as d:
            env=dict(os.environ,GIT_INDEX_FILE=d+'/index')
            git('read-tree',parent,env=env)
            git('update-index','--add','--cacheinfo','100644',obj,'grants/'+key+'.json',env=env)
            tree=git('write-tree',env=env)
        if tree==git('rev-parse',parent+'^{tree}'):return
        head=git('commit-tree',tree,'-p',parent,'-m','Authorize verified media digests '+key[:12])
        try:git('push','origin',head+':'+ref);return
        except subprocess.CalledProcessError:
            if attempt==2:raise
def request(url,data=None):
    req=Request(url,data=data,headers={'Content-Type':'application/octet-stream','User-Agent':'Daily-Brief-Storage'})
    with urlopen(req,timeout=75) as r:
        check(r.url==url and r.status==(200 if data is None else 201),'unexpected media response')
        return r.read(33554433)
def transfer(files,sign=False,download=False,resume=False):
    if not files:return
    if not download:
        key,ticket=grant(files)
        if sign:authorize(key,ticket)
    def one(pair):
        k,f=pair
        url=BASE+'media/'+k
        for delay in (0,4,10,20,40):
            time.sleep(delay)
            try:
                if resume and not download:
                    try:
                        check(sha(request(url))==k[:64],'existing media mismatch '+k)
                        return
                    except HTTPError as e:
                        if e.code!=404:raise
                if not download:
                    payload=f.read_bytes()
                    check(sha(payload)==k[:64],'media changed after grant')
                    request(BASE+'upload/'+key+'/'+k,payload)
                data=request(url)
                check(sha(data)==k[:64],'stored media mismatch '+k)
                if download:
                    if not f.exists():
                        f.parent.mkdir(parents=True,exist_ok=True)
                        with f.open('xb') as stream:stream.write(data)
                    check(not f.is_symlink() and digest(f)==k[:64],'local digest mismatch')
                return
            except (OSError,ValueError, __import__("http.client").client.IncompleteRead):
                if delay==40:raise
    with concurrent.futures.ThreadPoolExecutor(4) as pool:list(pool.map(one,files.items()))
def package(day):
    check(re.fullmatch('20[0-9]{2}-[0-9]{2}-[0-9]{2}',day) and day>='2026-12-16','edition')
    root=Path('external-image-packages',day)
    m=json.loads((root/'manifest.json').read_bytes())
    rows=m['images']
    check(m['edition_date']==day and len(rows)==6,'wrong package')
    files={}
    for r in rows:
        check(re.fullmatch('[a-zA-Z0-9_-]+',r['story_id']),'story')
        path=root/'images'/(r['story_id']+'.png')
        check(str(path)==r['path'],'package path')
        files[r['sha256']+'.png']=path
    sheet=m['set_review']['editorial_diversity']
    path=root/'reviews/six-up-contact-sheet.png'
    check(sheet['contact_sheet_path']==str(path),'sheet path')
    files[sheet['contact_sheet_sha256']+'.png']=path
    check(len(files)==7,'seven unique reviewed objects')
    for k,p in files.items():
        check(re.fullmatch('[0-9a-f]{64}[.]png',k) and p.resolve()==Path.cwd()/p,'unsafe media')
    return files

def inventory(root):
    path=root/INDEX
    return json.loads(path.read_bytes()) if path.is_file() else {}
def originals():
    return {n[5:]:meta.split()[2] for line in git('ls-tree','-r',ANCHOR,'site').splitlines() for meta,n in [line.split('\t')]}
def collect(root,base):
    table=inventory(root)
    files={}
    for f in root.rglob('*'):
        check(not f.is_symlink(),'unsafe media')
        if not f.is_file():continue
        name=f.relative_to(root).as_posix()
        ext=f.suffix[1:].lower()
        if ext not in MEDIA:
            if ext not in ('html','js','mjs','css','md','json','xml','txt','ics'):
                check(name in base and git('hash-object',str(f))==base[name],'unknown binary '+name)
            continue
        if name in base:
            check(git('hash-object',str(f))==base[name],'historic media changed '+name)
            continue
        key=digest(f)+'.'+ext
        check(name not in table or table[name]==key,'asset replacement '+name)
        table[name]=key
        files[key]=f
    return table,files
def prepare(root,day,stage):
    table,files=collect(root,originals())
    prior=inventory(Path('history/site'))
    if stage=='reader':
        for p,k in prior.items():
            check(table.setdefault(p,k)==k,'alias conflict')
    if stage in ('images','final'):
        for row in json.loads(Path('build/evidence/only-image-paths-prepared.json').read_bytes())['images']:
            key=row['sha256']+'.png'
            check(table.setdefault(row['route'],key)==key,'image conflict')
    check(all(table.get(p)==k for p,k in prior.items()),'prior media index lost')
    if stage in ('images','final'):
        reviews=package(day)
        for k,p in reviews.items():
            if p.name=='six-up-contact-sheet.png':
                table['image-jobs/'+day+'/reviews/'+p.name]=k
                files[k]=p
            check(k in table.values(),'unmapped approved image')
    for offset in range(0,len(files),512):
        transfer(dict(list(files.items())[offset:offset+512]),sign=True)
    validate(table)
    print('Verified R2 objects', len(files), 'bytes',sum(p.stat().st_size for p in files.values()))
    path=root/INDEX
    if table and (not path.exists() or table!=inventory(root)):
        path.parent.mkdir(exist_ok=True)
        path.write_bytes(encode(table))
    return table
def validate(table):
    check(len(encode(table))<=16777216,'media manifest too large')
    for p,k in table.items():
        check(re.fullmatch('[a-zA-Z0-9_./-]+',p) and '..' not in p and not p.startswith('/') and
              re.fullmatch('[a-f0-9]{64}[.][a-z0-9]+',k) and k[64:]==Path(p).suffix and k[65:] in MEDIA,p)
def clean_text(f):
    raw=f.read_bytes()
    check(b'\0' not in raw and not re.search(rb'data:(?:image|audio|video)/[^,]{1,60};base64,[a-zA-Z0-9+/]{4096}',raw),'embedded media '+str(f))
    raw.decode('utf-8')
def copy_text(root,dest):
    # Build a separate filtered work tree before git add. No new media object is hashed into Git.
    table=inventory(root)
    base=originals()
    for f in root.rglob('*'):
        check(not f.is_symlink(),'symlink')
        if not f.is_file():continue
        n=f.relative_to(root).as_posix()
        if n in table:
            check(table[n]==digest(f)+f.suffix.lower(),'unverified exclusion '+n)
            continue
        if f.suffix.lower()[1:] not in ('html','js','mjs','css','md','json','xml','txt','ics'):
            check(n in base and git('hash-object',str(f))==base[n],'new binary in git view '+n)
        elif n not in base or git('hash-object',str(f))!=base[n]:clean_text(f)
        target=dest/n
        target.parent.mkdir(parents=True,exist_ok=True)
        try:os.link(f,target)
        except (OSError,ValueError, __import__("http.client").client.IncompleteRead):shutil.copyfile(f,target)

if __name__=='__main__':
    mode,arg=sys.argv[1:3]
    if mode=='captures':
        root=Path('build/patched')
        evidence=Path('build/evidence')
        table=inventory(root)
        files={}
        for f in evidence.rglob('*.png'):
            check(f.resolve()==Path.cwd()/f,'unsafe capture')
            k=digest(f)+'.png'
            files[k]=f
            name='image-jobs/'+arg+'/captures/'+f.relative_to(evidence).as_posix()
            check(table.setdefault(name,k)==k,'capture conflict')
        check(files,'missing browser evidence')
        validate(table)
        transfer(files,sign=True)
        (root/INDEX).write_bytes(encode(table))
    elif mode=='prepare':
        prepare(Path('build/shadow'),arg,'reader')
    elif mode=='check-run':
        for n in git('-C','run','diff','--cached','--name-only','--diff-filter=ACMRT').splitlines():
            f=Path('run',n)
            check(f.suffix in ('.md','.txt','.json','.jsonl','.csv','.html','.xml','.log','.yml','.yaml') and not f.is_symlink(),n)
            clean_text(f)
    elif mode=='audio':
        root=Path('history/site')
        table=inventory(root)
        validate(table)
        files={}
        for p,k in table.items():
            if p.startswith(('briefs/'+arg+'/audio/','reader-assets/')):
                files.setdefault(k,[]).append(root/p)
        check(files,'missing R2 audio')
        transfer({k:v[0] for k,v in files.items()},download=True)
        for k,v in files.items():
            for p in v[1:]:
                p.parent.mkdir(parents=True,exist_ok=True)
                if not p.exists():os.link(v[0],p)
                check(digest(p)==k[:64],str(p))
    elif mode=='prior':
        for manifest in Path('external-image-packages').glob('20??-??-??/manifest.json'):
            d=manifest.parent.name
            if '2026-12-16'<=d<arg:transfer(package(d),download=True)
    elif mode=='history':copy_text(Path(arg),Path('history/site'))
    elif mode in ('grant','upload','hydrate'):
        files=package(arg)
        if mode=='grant':
            key,ticket=grant(files)
            print('grants/'+key+'.json')
            print(ticket.decode())
        else:transfer(files,download=mode=='hydrate',resume=mode=='upload')
    else:raise ValueError(mode)
