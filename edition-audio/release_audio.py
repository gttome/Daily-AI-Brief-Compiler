"""Publish new Brief-owned MP3s only. Existing editions, publisher and private files stay put."""
import concurrent.futures as futures
import datetime, hashlib, json, os, re, shutil, subprocess, sys, tempfile, time
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError, URLError

REPO='gttome/Daily-AI-Brief-Compiler'
HOST=f'https://github.com/{REPO}/releases/download/'
CHOICES='intro next videos unavailable article podcast practice article-podcast article-practice podcast-practice article-podcast-practice'.split()
def sha(data):
    return hashlib.sha256(data).hexdigest()

def plan(folder,date,data):
    if datetime.date.fromisoformat(date).isoformat()!=date or data['date']!=date:
        raise ValueError('Edition mismatch')
    prefix='/Daily-AI-Brief-Compiler/briefs/'+date+'/audio/'
    if data['choicePrompts']!=prefix+'podcasts/' or set(data['versions'])!={'short','full'}:
        raise ValueError('Unexpected edition format')
    if folder.is_symlink():raise ValueError('Symlinked audio folder')
    files={}
    def add(url,kind):
        key=url.removeprefix(prefix)
        if not url.startswith(prefix) or not re.fullmatch(r'(?:[a-f0-9]{24}|podcasts/[a-f0-9]{20}|podcasts/(?:transitions/)?[a-z0-9-]+)\.mp3',key):
            raise ValueError('Unexpected reader asset '+key)
        if kind not in ('choice','transition') and not re.fullmatch(r'([a-f0-9]{24}|podcasts/[a-f0-9]{20})\.mp3',key):
            raise ValueError('Invalid public audio path')
        p=folder/key
        if p.resolve()!=folder.resolve()/key or not p.is_file() or p.stat().st_size<512:
            raise ValueError('Invalid local recording '+key)
        name=key.removeprefix('podcasts/').replace('transitions/','transition-')
        if kind in ('short','full'):name='brief-'+date+'-'+kind+'.mp3'
        files.setdefault(key,dict(path=key,name=name,bytes=p.stat().st_size,sha256=sha(p.read_bytes()),kind=kind))
    for version in ('short','full'):
        book=data['versions'][version]
        add(book['download'],version)
        if len([c for c in book['chapters'] if c.get('article')])!=6:raise ValueError('Missing articles')
        for c in book['chapters']:
            add(c['file'],'chapter')
            if c.get('article'):
                source=c['source']
                for kind in ('deepDive','podcast'):
                    add(source[kind]['file'],kind)
                add(source['deepDive']['prompt'],'prompt')
    for name in CHOICES:add(prefix+'podcasts/'+name+'.mp3','choice')
    for p in (folder/'podcasts/transitions').glob('*.mp3'):
        if re.fullmatch(r'(welcome|move-(article|video|page|trending-topic|podcast)|offer-[0-9]+)\.mp3',p.name):
            add(prefix+'podcasts/transitions/'+p.name,'transition')
    required={'welcome'} | {'offer-'+str(i) for i in range(1,len(data['versions']['short']['chapters']))}
    for c in data['versions']['short']['chapters']:
        required.add('move-'+('trending-topic' if c.get('trend') else 'article' if c.get('article') else 'video' if '-video-' in c['id'] else 'podcast' if '-podcast-' in c['id'] else 'page'))
    if any('podcasts/transitions/'+n+'.mp3' not in files for n in required):raise ValueError('Missing transition')
    for book in data['versions'].values():
        for c in book['chapters']:
            external=c.get('source',{}).get('file')
            if external and external.removeprefix(prefix) in files:raise ValueError('Publisher recording collision')
    rows=[files[k] for k in sorted(files)]
    if len(set(r['name'] for r in rows))!=len(rows) or len(rows)>200 or sum(r['bytes'] for r in rows)>700000000:
        raise ValueError('Release inventory outside limits')
    key=sha(json.dumps(rows,sort_keys=True,separators=(',',':')).encode())[:20]
    return dict(date=date,tag='audio-'+date+'-'+key,assets=rows)

def remap(obj,index):
    local='/Daily-AI-Brief-Compiler/briefs/'+index['date']+'/audio/'
    remote=HOST+index['tag']+'/'
    urls={local+r['path']:remote+r['name'] for r in index['assets']}
    def visit(v):
        if isinstance(v,dict):return {k:(remote if k=='choicePrompts' else visit(x)) for k,x in v.items()}
        if isinstance(v,list):return [visit(x) for x in v]
        if isinstance(v,str):return urls.get(v,v)
        return v
    return visit(obj)

def gh(*args):
    return subprocess.check_output(['gh',*args,'--repo',REPO],text=True).strip()

def api(path):
    return json.loads(subprocess.check_output(['gh','api',f'repos/{REPO}/'+path],text=True))

def publish(folder,index):
    tag=index['tag']
    # A failed retry resumes the same draft. Published assets are never replaced.
    try:
        rid=int(gh('release','view',tag,'--json','apiUrl','--jq','.apiUrl').rsplit('/',1)[1])
    except subprocess.CalledProcessError:
        gh('release','create',tag,'--draft','--prerelease','--target',os.environ['GITHUB_SHA'],
           '--title','Daily AI Brief audio • '+index['date'],'--notes',
           'Public MP3 files for the [Daily AI Brief](https://gttome.github.io/Daily-AI-Brief-Compiler/briefs/'+index['date']+'/). Original analysis and reader narration. No private recordings.')
        rid=int(gh('release','view',tag,'--json','apiUrl','--jq','.apiUrl').rsplit('/',1)[1])
    def inventory():
        release=api('releases/'+str(rid))
        if release['tag_name']!=tag:raise ValueError('Unexpected release tag')
        parts=[]
        for n in (1,2,3):
            rows=api(f'releases/{rid}/assets?per_page=100&page={n}')
            parts.extend(rows)
            if len(rows)<100:break
        expected={r['name']:r for r in index['assets']}
        for r in parts:
            x=expected.pop(r['name'])
            if r['size']!=x['bytes'] or r['digest']!='sha256:'+x['sha256']:
                raise ValueError('Conflicting release asset')
        return release['draft'],list(expected.values())
    draft,missing=inventory()
    if missing and not draft:raise ValueError('Incomplete published release')
    with tempfile.TemporaryDirectory() as tmp:
        for r in missing:
            target=Path(tmp)/r['name']
            shutil.copyfile(folder/r['path'],target)
            if sha(target.read_bytes())!=r['sha256']:raise ValueError('Asset changed')
            gh('release','upload',tag,str(target))
            time.sleep(1)
    if draft:
        if inventory()[1]:raise ValueError('Incomplete draft')
        gh('release','edit',tag,'--draft=false','--prerelease','--latest=false')
    print('Verified release inventory',tag,len(index['assets']),flush=True)

def verify_remote(index):
    root=HOST+index['tag']+'/'
    def verify(r):
        for attempt in range(3):
            try:
                req=Request(root+r['name'],headers={'User-Agent':'Daily-Brief-Media-Verification'})
                with urlopen(req,timeout=45) as resp:
                    if resp.status!=200 or sha(resp.read(r['bytes']+1))!=r['sha256']:
                        raise ValueError('Remote digest mismatch')
                return
            except (OSError,ValueError):
                if attempt==2:raise
                time.sleep(4*(attempt+1))
    with futures.ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(verify,index['assets']))
    samples=[]
    for kind in ('chapter','short','full','podcast','deepDive','transition'):
        r=next(row for row in index['assets'] if row['kind']==kind)
        if kind in ('short','full'):
            request=Request(root+r['name'],headers={'Range':'bytes=512-1023'})
            with urlopen(request,timeout=30) as resp:
                if resp.status!=206 or resp.headers.get('Content-Range')!=f"bytes 512-1023/{r['bytes']}" or len(resp.read(513))!=512:
                    raise ValueError('Download is not seekable')
        samples.append({'name':r['name'],'download':kind in ('short','full'),'sha256':r['sha256']})
    with tempfile.TemporaryDirectory() as tmp:
        check=Path(tmp)/'checks.json'
        check.write_text(json.dumps(samples))
        env={k:v for k,v in os.environ.items() if k not in ('GH_TOKEN','GITHUB_TOKEN')}
        subprocess.run(['node','scripts/verify-release-speech.cjs',str(check),root],check=True,env=env,timeout=240)

def install(site,date,folder,receipt,data,runtime,index):
    # Site is an unpublished build. Save the original catalog and recordings outside
    # the Pages root for this run, even after the release passes all checks.
    old=receipt['manifest']
    receipt=remap(receipt,index)
    data=remap(data,index)
    data["releaseTransitions"]=True
    catalog=runtime+'\nconst readerEdition='+json.dumps(data,ensure_ascii=True,separators=(',',':'))+';\n'
    new='edition-'+sha(catalog.encode())[:16]+'.js'
    receipt['manifest']=new
    receipt['audio_release']=index
    changed={}
    for p in (site/'index.html',site/'latest.html',folder.parent/'index.html'):
        html=p.read_text()
        if '/audio/'+old not in html:raise ValueError('Missing current audio catalog')
        changed[p]=html.replace('/audio/'+old,'/audio/'+new)
    backup=site.parent/('local-audio-'+date)
    backup.mkdir()
    shutil.copyfile(folder/'readiness.json',backup/'readiness.json')
    for p,html in changed.items():
        shutil.copyfile(p,backup/('dated.html' if p.parent!=site else p.name))
        p.write_text(html)
    (folder/new).write_text(catalog)
    (folder/old).rename(backup/old)
    for row in index['assets']:
        dst=backup/row['path']
        dst.parent.mkdir(exist_ok=True,parents=True)
        (folder/row['path']).rename(dst)
    report=folder/'readiness.json'
    receipt['projected_site_bytes']=sum(p.stat().st_size for p in site.rglob('*') if p.is_file() and p!=report)
    report.write_text(json.dumps(receipt,indent=2)+'\n')

def public_metadata(path):
    # Public, read-only check after a lost CLI acknowledgment. No credentials.
    request=Request('https://api.github.com/repos/'+REPO+'/releases/'+path,
                    headers={'User-Agent':'Daily-Brief-Public-Release-Recovery'})
    with urlopen(request,timeout=15) as response:
        if response.status!=200 or response.geturl()!=request.full_url:
            raise ValueError('Unexpected release metadata response')
        return json.loads(response.read(2097152))


def published_exactly(index):
    tag=index['tag']
    if not re.fullmatch(r'audio-\d{4}-\d{2}-\d{2}-[a-f0-9]{20}',tag):
        raise ValueError('Unexpected recovery tag')
    release=public_metadata('tags/'+tag)
    if (release.get('draft') is not False or not release.get('published_at')
            or release.get('tag_name')!=tag or type(release.get('id')) is not int):
        raise ValueError('No matching public release')
    expected={r['name']:(r['bytes'],'sha256:'+r['sha256']) for r in index['assets']}
    if len(expected)!=len(index['assets']) or not 1<=len(expected)<=200:
        raise ValueError('Invalid recovery inventory')
    for page in (1,2,3):
        rows=public_metadata(str(release['id'])+'/assets?per_page=100&page='+str(page))
        if not isinstance(rows,list) or len(rows)>100:
            raise ValueError('Invalid public asset page')
        for row in rows:
            if (row.get('state')!='uploaded' or
                    expected.pop(row.get('name'),None)!=(row.get('size'),row.get('digest'))):
                raise ValueError('Conflicting public audio inventory')
        if len(rows)<100:break
    if expected:raise ValueError('Missing public audio')
    print('Recovered exact public audio inventory. Rechecking media before installation.',flush=True)


def deliver(folder,index):
    """Resume the exact draft or retry verification. Never replay an identity error."""
    for operation,args in ((publish,(folder,index)),(verify_remote,(index,))):
        for attempt in range(2):
            try:
                operation(*args)
                break
            except (URLError, TimeoutError, ConnectionError, subprocess.CalledProcessError,
                    subprocess.TimeoutExpired) as exc:
                if (isinstance(exc,HTTPError) and exc.code not in (408,429,500,502,503,504)):
                    raise
                # Re-entering publish rechecks every existing asset before any upload.
                # Do not replay a deterministic digest or permission failure.
                if isinstance(exc,subprocess.CalledProcessError):
                    if not exc.cmd or exc.cmd[0]!='gh':
                        raise
                if attempt:
                    if operation is not publish:raise
                    try:
                        published_exactly(index)
                    except (OSError,ValueError,TypeError,KeyError,AttributeError):
                        raise exc
                    break  # Always continue to the full verify_remote operation.
                print('::warning::Rechecking sealed audio '+index['tag']+' after '+type(exc).__name__,flush=True)
                time.sleep(4)


def run(site,date,history):
    if date<'2026-12-16' or os.environ.get('READER_PRESERVE_HISTORY')=='1':return
    folder=site/'briefs'/date/'audio'
    if site.resolve()/'briefs'/date/'audio'!=folder.resolve():
        raise ValueError('Unexpected staging path')
    previous=history/'briefs'/date/'audio'
    if previous.exists() and not json.loads((previous/'readiness.json').read_text()).get('audio_release'):
        print('Keep existing dated media unchanged');return
    receipt=json.loads((folder/'readiness.json').read_text())
    if receipt['date']!=date or not re.fullmatch(r'edition-[0-9a-f]{16}\.js',receipt['manifest']):
        raise ValueError('Invalid local receipt')
    raw=(folder/receipt['manifest']).read_text()
    if receipt['manifest']!='edition-'+sha(raw.encode())[:16]+'.js':raise ValueError('Catalog digest mismatch')
    runtime,body=raw.split('\nconst readerEdition=')
    data=json.loads(body.strip()[:-1])
    index=plan(folder,date,data)
    if previous.exists():
        prior=json.loads((previous/'readiness.json').read_text())['audio_release']
        if prior['tag']!=index['tag']:
            print('Rebuilt audio has new content. Preserve the earlier release and all its URLs.')

    total=sum(r['bytes'] for r in index['assets'])
    print('Public audio candidate bytes',total,flush=True)
    before=sum(p.stat().st_size for p in site.rglob('*') if p.is_file())
    print('Audio staging margins', json.dumps(dict(local_bytes=before,
          local_margin=970000000-before, best_possible_margin=970000000-before+total,
          excluded_from_transfer=before-total)),flush=True)
    if before-total>970000000:
        raise ValueError('Even a complete release would exceed the reader budget')
    try:
        deliver(folder,index)
    except Exception as exc:
        print('::warning::Audio release check failed ('+type(exc).__name__+'). Keeping all local audio. Enforce the original Pages limit.',flush=True)
        if before>970000000:raise
        return
    install(site,date,folder,receipt,data,runtime,index)
    print('Verified remote audio',index['tag'],total,flush=True)

if __name__=='__main__':
    if os.environ.get('GITHUB_REPOSITORY')!=REPO or os.environ.get('GITHUB_REF')!='refs/heads/main':
        raise SystemExit('Only protected main publishes media')
    run(Path(sys.argv[1]),sys.argv[2],Path(sys.argv[3]))
