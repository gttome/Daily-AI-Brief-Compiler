"""Private recovery of one released edition. No serving, writes to GitHub or Drive credentials."""
import argparse, concurrent.futures, datetime, hashlib, json, re, time, zipfile
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import quote

REPO = 'gttome/Daily-AI-Brief-Compiler'
RAW = 'https://raw.githubusercontent.com/' + REPO + '/'
RELEASE = 'https://github.com/' + REPO + '/releases/download/'
MAX = 700000000

def check(ok, message):
    if not ok:
        raise ValueError(message)

def digest(b):
    return hashlib.sha256(b).hexdigest()

def encode(data):
    return json.dumps(data, sort_keys=True, separators=(',', ':')).encode()

def get(url, limit):
    for retry in range(3):
        try:
            with urlopen(url, timeout=60) as r:
                check(r.status == 200, 'Failed public read')
                b = r.read(limit+1)
                check(len(b) <= limit, 'Response too large')
                return b
        except OSError:
            if retry == 2:
                raise
            time.sleep(3*(retry+1))

def legal(name):
    return bool(re.fullmatch(r'[A-Za-z0-9_./-]+', name)) and not any(
        part in ('', '.', '..') for part in name.split('/'))

def plan_media(day, audio, images):
    check(audio['date'] == images['edition_date'] == day and images['result']=='RELEASED_VERIFIED',
          'Release not confirmed')
    items = {}
    def register(name, url, r):
        check(legal(name) and name not in items and 0 < r['bytes'] <= MAX and
              re.fullmatch('[a-f0-9]{64}', r['sha256']), 'Invalid media record')
        items[name] = (url, r['bytes'], r['sha256'])
    release = audio.get('audio_release')
    if release is not None:
        rows = release['assets']
        tag = 'audio-'+day+'-'+digest(encode(rows))[:20]
        check(release['date']==day and release['tag']==tag and 0<len(rows)<=200 and
              len({r['name'] for r in rows})==len(rows) and sum(r['bytes'] for r in rows)<=MAX,
              'Invalid release catalog')
        for r in rows:
            check(re.fullmatch(r'[a-z0-9-]+\.mp3', r['name']) and
                  re.fullmatch(r'(?:podcasts/(?:transitions/)?)?[a-z0-9-]+\.mp3', r['path']),
                  'Invalid release path')
            register('briefs/'+day+'/audio/'+r['path'], RELEASE+tag+'/'+r['name'], r)
    check(len(images['images'])==6 and len({r['story_id'] for r in images['images']})==6,
          'Expected six images')
    for r in images['images']:
        check(r['route'].startswith('briefs/images/'+day+'/') and r['route'].endswith('.png'),
              'Wrong image date')
        url=None
        if 'delivery_url' in r:
            head=images['staged_package_head']
            check(re.fullmatch('[a-f0-9]{40}',head) and re.fullmatch('[a-zA-Z0-9_-]+',r['story_id']),
                  'Invalid image pin')
            url=RAW+head+'/external-image-packages/'+day+'/images/'+r['story_id']+'.png'
            check(r['delivery_url']==url,'Untrusted image URL')
        register(r['route'],url,r)
    return items

def selection(day, tree):
    check(tree['truncated'] is False, 'Incomplete history tree')
    paths={}
    for entry in tree['tree']:
        if entry['type']!='blob' or not entry['path'].startswith('site/'):
            continue
        p=entry['path'][5:]
        if p in ('index.html','latest.html','latest.md','data/archive-index.json') or any(
            p.startswith(k+'/'+day+'/') for k in ('briefs','briefs/images','stories','podcasts','videos','image-jobs','image-revisions')):
            check(legal(p) and entry['mode'] in ('100644','100755') and p not in paths,'Unsafe path')
            paths[p]=entry
    for kind,n in [('stories',6),('videos',2),('podcasts',2)]:
        check(sum(p.startswith(kind+'/') and p.endswith('/index.html') for p in paths)==n,
              'Missing published item')
    for p in ['index.html','latest.html','data/archive-index.json','briefs/'+day+'/index.html',
              'briefs/'+day+'/trending-topics/index.html']:
        check(p in paths,'Missing edition page')
    return paths

def archive(day, ref, target, fetch=get):
    check(datetime.date.fromisoformat(day).isoformat()==day and re.fullmatch('[a-f0-9]{40}',ref),
          'Use date and immutable commit')
    tree=json.loads(fetch('https://api.github.com/repos/'+REPO+'/git/trees/'+ref+'?recursive=1',32000000))
    check(tree['sha']==ref,'Wrong revision')
    paths=selection(day,tree)
    def site(p):
        info=paths[p]
        check(0<=info['size']<=MAX,'Invalid history size')
        b=fetch(RAW+ref+'/site/'+quote(p),info['size'])
        oid=hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest()
        check(len(b)==info['size'] and oid==info['sha'],'History mismatch '+p)
        return b
    readiness='briefs/'+day+'/audio/readiness.json'
    pictures='image-jobs/'+day+'/release.json'
    fixed={p:site(p) for p in (readiness,pictures,'index.html')}
    check(day.encode() in fixed['index.html'],'Home revision is for another edition')
    audio,images=(json.loads(fixed[p]) for p in (readiness,pictures))
    media=plan_media(day,audio,images)
    check('briefs/'+day+'/audio/'+audio['manifest'] in paths, 'Reader catalog missing')
    names=sorted(set(paths)|set(media))
    def download(p):
        if p in fixed:
            b=fixed[p]
        elif p in paths:
            b=site(p)
        else:
            url,size,_=media[p]
            check(url,'Missing local original')
            b=fetch(url,size)
        if p in media:
            _,size,sha=media[p]
            check(len(b)==size and digest(b)==sha,'Media mismatch '+p)
        return b
    manifest={'edition':day,'history':ref,'audio_tag':(audio.get('audio_release') or {}).get('tag'),
              'scope':'Private dated files and remote media. Requires baseline and shared runtime.','files':{}}
    # Use an exclusive private output. Incomplete runs have no final manifest.
    with zipfile.ZipFile(target,'x') as z, concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        def add(p,b):
            info=zipfile.ZipInfo(p)
            info.external_attr=0o600<<16
            z.writestr(info,b)
        for start in range(0,len(names),4):
            batch=names[start:start+4]
            for p,b in zip(batch,pool.map(download,batch)):
                add(p,b)
                manifest['files'][p]=digest(b)
        add('RESTORE.json',encode(manifest))
    return verify(target)

def verify(target):
    with zipfile.ZipFile(target) as z:
        m=json.loads(z.read('RESTORE.json'))
        check(sorted(z.namelist())==sorted([*m['files'],'RESTORE.json']),'Archive member mismatch')
        for p,h in m['files'].items():
            check(legal(p) and z.getinfo(p).file_size<=MAX and digest(z.read(p))==h,'Restore mismatch')
    with open(target,'rb') as f:
        return dict(edition=m['edition'],history=m['history'],files=len(m['files']),
                    bytes=Path(target).stat().st_size,sha256=hashlib.file_digest(f,'sha256').hexdigest())

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('zipfile')
    cli.add_argument('--build',nargs=2,metavar=('EDITION','HISTORY_SHA'))
    args=cli.parse_args()
    print(json.dumps(archive(*args.build,args.zipfile) if args.build else verify(args.zipfile)))
