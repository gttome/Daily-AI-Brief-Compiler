"""Immutable, deduplicated backup for the Daily AI Brief. Python 3.10+, no cloud credentials."""
import gzip, argparse, datetime, hashlib, json, os, re, sys, zipfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from restore import load
from recover_edition import check, digest, encode, legal, get, RAW, REPO, plan_media, selection

BLOCK=32*1024*1024
def oid(b):
    return hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest()
def filehash(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1048576),b''):h.update(b)
    return h.hexdigest()
def build(tree,day,out,read,previous=None,remote=get):
    ref=tree['sha']
    check(re.fullmatch('[a-f0-9]{40}',ref) and datetime.date.fromisoformat(day).isoformat()==day,'invalid snapshot')
    selection(day,tree)
    old=previous or {}
    check(not old or (old.get('schema')=='brief-vault-1' and old['edition']<=day),'invalid predecessor')
    paths={}; objects=dict(old.get('objects',{})); packs=dict(old.get('packs',{}))
    known={r['git']:h for h,r in objects.items()}
    out.mkdir(parents=True,exist_ok=True)
    z=None
    def close():
        nonlocal z
        if not z:return
        z.close()
        path=Path(z.filename)
        code=filehash(path)
        name='pack-'+code+'.zip'
        path.rename(out/name)
        packs[code]=(out/name).stat().st_size
        for h in pending:objects[h].setdefault('parts',[]).append(code)
        pending.clear()
        z=None
    pending=[]
    def record(b):
        nonlocal z
        sha=digest(b)
        if sha not in objects:
            pieces=[]
            objects[sha]=dict(git=oid(b),size=len(b))
            for k in range(0,max(1,len(b)),BLOCK):
                piece=b[k:k+BLOCK]
                if z and z.fp.tell()+len(piece)>BLOCK:close()
                if not z:z=zipfile.ZipFile(out/'pending.tmp','x',zipfile.ZIP_DEFLATED,compresslevel=2)
                key=sha+'.'+str(k//BLOCK)
                # Use a fixed ZIP timestamp so independent retries converge on one pack.
                entry=zipfile.ZipInfo(key,(1980,1,1,0,0,0))
                entry.create_system=3
                z.writestr(entry,piece,compress_type=zipfile.ZIP_DEFLATED,compresslevel=2)
                pieces.append(key)
                pending.append(sha)
                if k+BLOCK<len(b):close()
        return sha
    for r in sorted(tree['tree'],key=lambda r:r['path']):
        if r['type']!='blob' or not r['path'].startswith('site/'):continue
        p=r['path'][5:]
        check(legal(p) and p not in paths and r['mode'] in ('100644','100755') and r['size']<=100000000,p)
        h=known.get(r['sha'])
        if h is None:
            b=read(p,r['size'])
            check(len(b)==r['size'] and oid(b)==r['sha'],'wrong blob '+p)
            h=record(b)
            known[r['sha']]=h
        paths[p]=h
    aliases=dict(old.get('aliases',{}))
    if 'data/media.json' in paths:
        raw=read('data/media.json',16777216)
        check(digest(raw)==paths['data/media.json'],'corrupt R2 map')
        table=json.loads(raw)
        from objects import validate,BASE
        validate(table)
        for route,key in table.items():
            url=BASE+'media/'+key
            h=key[:64]
            if h not in objects:
                b=remote(url,33554432)
                check(digest(b)==h,'corrupt R2 asset '+key)
                record(b)
            check(paths.get(route,h)==h and old.get('paths',{}).get(route,h)==h,route)
            paths[route]=h
            aliases[url]=route
    for path in list(paths):
        m=re.fullmatch(r'briefs/(20\d\d-\d\d-\d\d)/audio/readiness.json',path)
        if not m or m[1]<'2026-12-16':continue
        date=m[1]
        if 'data/media.json' in paths:
            check(sum(n.startswith('briefs/images/'+date+'/') and n.endswith('.png') for n in paths)==6,'missing images')
            check(any(n.startswith('briefs/'+date+'/audio/') and n.endswith('.mp3') for n in paths),'missing audio')
            continue
        job='image-jobs/'+date+'/release.json'
        if all(paths.get(n) and paths[n]==old.get('paths',{}).get(n) for n in (path,job)):
            for n in old['paths']:
                if n.startswith(('briefs/'+date+'/audio/','briefs/images/'+date+'/')) and n in aliases.values():
                    paths.setdefault(n,old['paths'][n])
            continue
        def meta(n):
            b=read(n,16000000)
            check(digest(b)==paths[n],n)
            return json.loads(b)
        audio=meta(path)
        images=meta('image-jobs/'+date+'/release.json')
        for n,(url,size,h) in plan_media(date,audio,images).items():
            if h not in objects:
                check(url and n.endswith(('.mp3','.png')),'missing verified media')
                b=remote(url,size)
                check(len(b)==size and digest(b)==h,n)
                record(b)
            check(paths.get(n,h)==h and objects[h]['size']==size,n)
            paths[n]=h
            if url:aliases[url]=n
    check(set(old.get('paths',{}))<=set(paths),'missing retained history')
    close()
    manifest=dict(schema='brief-vault-1',edition=day,revision=ref,paths=paths,objects=objects,packs=packs,aliases=aliases)
    data=gzip.compress(encode(manifest),compresslevel=6,mtime=0)
    path=out/('snapshot-'+day+'-'+digest(data)+'.json.gz')
    path.write_bytes(data)
    return path

def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('previous',type=Path)
    cli.add_argument('output',type=Path)
    cli.add_argument('edition')
    cli.add_argument('history')
    args=cli.parse_args()
    old=load(args.previous)
    ref=args.history
    check(re.fullmatch('[0-9a-f]{40}',ref),'expected verified history SHA')
    if old['revision']==ref:
        check(old['edition']==args.edition,'date mismatch')
        print('Already captured');return
    url='https://api.github.com/repos/'+REPO+'/git/trees/'+ref+'?recursive=1'
    tree=json.loads(get(url,64000000))
    check(tree['sha']==ref and not args.output.exists(),'wrong ref or reused output')
    def read(p,n):
        return get(RAW+ref+'/site/'+p,n)
    check(args.edition.encode() in read('index.html',4194304),'wrong active edition')
    name=build(tree,args.edition,args.output,read,old)
    print('Verify new packs before uploading',name)

if __name__=='__main__':main()
