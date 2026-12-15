"""Offline recovery of the Daily AI Brief. Python 3.10+ standard library only."""
import gzip, argparse, hashlib, json, os, re, tempfile, zipfile
from pathlib import Path

def require(value,message):
    if not value:raise ValueError(message)

def hashed(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for block in iter(lambda:f.read(1048576),b''):h.update(block)
    return h.hexdigest()

def load(p):
    zipped=p.name.endswith('.json.gz')
    require(p.name.endswith('-'+hashed(p)+('.json.gz' if zipped else '.json')),'snapshot checksum mismatch')
    m=json.loads(gzip.decompress(p.read_bytes()) if zipped else p.read_bytes())
    require(m['schema']=='brief-vault-1' and len(m['paths'])>0,'wrong schema')
    return m

def validpath(p):
    return re.fullmatch('[A-Za-z0-9_.-]+(?:/[A-Za-z0-9_.-]+)*',p) and all(x not in ('.','..') for x in p.split('/'))

def restore(manifest,output,additional=None,local=False,verify_only=False):
    m=load(manifest)
    require(not output.exists(),'choose a new directory')
    require(len({n.casefold() for n in m['paths']})==len(m['paths']),'case collision')
    for path in m['paths']:require(validpath(path),path)
    refs={}
    for p,h in m['paths'].items():refs.setdefault(h,[]).append(p)
    files={}
    output.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        root=Path(tmp)/'Daily-AI-Brief-Compiler'
        try:
            for sha,paths in refs.items():
                row=m['objects'][sha]
                require(re.fullmatch('[0-9a-f]{64}',sha) and 0<=row['size']<=700000000,'bad object')
                data=bytearray()
                for i,key in enumerate(row['parts']):
                    require(re.fullmatch('[0-9a-f]{64}',key),'invalid pack ID')
                    if key not in files:
                        name='pack-'+key+'.zip'
                        pack=manifest.parent/name
                        if not pack.exists() and additional:pack=additional/name
                        require(pack.stat().st_size==m['packs'][key] and hashed(pack)==key,'corrupt '+name)
                        files[key]=zipfile.ZipFile(pack)
                        if len(files)>24:
                            files.pop(next(iter(files))).close()
                    z=files[key];item=z.getinfo(sha+'.'+str(i))
                    require(item.file_size<=33554432 and len(data)+item.file_size<=row['size'],'oversized chunk')
                    data.extend(z.read(item))
                require(len(data)==row['size'] and hashlib.sha256(data).hexdigest()==sha and
                        hashlib.sha1(b'blob %d\0'%len(data)+data).hexdigest()==row['git'],'invalid bytes '+sha)
                if verify_only:continue
                for name in paths:
                    f=root/name
                    f.parent.mkdir(parents=True,exist_ok=True)
                    with f.open('xb') as stream:stream.write(data)
                    require(hashed(f)==sha,'write verification failed')
        finally:
            for z in files.values():z.close()
        if verify_only:
            print('Verified all',len(m['paths']),'paths without writing files')
            return
        if local:
            base='http://127.0.0.1:8765/Daily-AI-Brief-Compiler/'
            links={k:base+v for k,v in m['aliases'].items()}
            for url in ('https://brief-continuity.gtome.chatgpt.site/','https://gttome.github.io/'):
                links[url+'Daily-AI-Brief-Compiler/']=base
            for p in root.rglob('*'):
                if p.suffix not in ('.html','.mjs','.js','.json','.xml','.ics','.md','.css','.svg'):continue
                s=p.read_text(encoding='utf8');t=s
                for url,localurl in links.items():
                    if url in t:t=t.replace(url,localurl)
                if p.name=='worker.mjs' and 'heart-v1' in p.parts and 'await verifiedHeartModel()' in t:
                    t=t.replace('await verifiedHeartModel()',"""new URL('model.onnx',base).href""")
                if p.suffix in ('.js','.html'):
                    t=t.replace("u.protocol==='https:' && u.hostname==='gttome.github.io'","u.origin===location.origin")
                    t=t.replace("u.protocol==='https:' && u.hostname==='brief-continuity.gtome.chatgpt.site'","u.origin===location.origin")
                if t!=s:p.write_bytes(t.encode())
        os.rename(tmp,output)
    print('Restored',len(m['paths']),'paths through',m['edition'],'at',output)
    if local:print('Preview using python serve.py',output)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('snapshot',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--additional',type=Path)
    parser.add_argument('--local',action='store_true')
    args=parser.parse_args()
    restore(args.snapshot,args.output,args.additional,args.local)
