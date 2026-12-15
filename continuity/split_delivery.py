"""Construct the immutable legacy artifact and separate reader routing record."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ANCHOR = '1c79a3ebee69546afe3c9f8b114b239affac05e7'
TREE = '8f25ebe25ff6b4992738bee00f94321a909d03c9'
SIZE = 962807579
COUNT = 3387
HISTORY = 'refs/remotes/origin/shadow-pages-history'


def require(ok, message):
    if not ok:
        raise ValueError(message)


def git(*args):
    return subprocess.check_output(['git', *args], timeout=40)


def inventory(ref):
    require(re.fullmatch('[0-9a-f]{40}', ref), 'Invalid commit')
    result = {}
    for line in git('ls-tree', '-rlz', ref, 'site/').split(b'\0'):
        if not line:
            continue
        meta, path = line.decode().split('\t', 1)
        mode, kind, oid, size = meta.split()
        path = path.removeprefix('site/')
        require(mode in ('100644','100755') and kind == 'blob' and
                all(s not in ('','.','..','.git') for s in path.split('/')), 'Unsafe tree')
        result[path] = (oid, int(size))
    return result


def legacy():
    require(git('rev-parse', ANCHOR+':site').decode().strip() == TREE, 'Wrong anchor')
    base = inventory(ANCHOR)
    require(len(base) == COUNT and sum(v[1] for v in base.values()) == SIZE, 'Legacy size mismatch')
    return base


def materialize(base, dest):
    # Use Git blob bytes directly, bypassing smudge filters and line ending conversion.
    require(not dest.exists() and dest.parent.is_dir(), 'Supply a fresh output directory')
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        stage = Path(tmp)/'legacy'
        stage.mkdir()
        with subprocess.Popen(['git','cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE) as proc:
            for path,(oid,size) in base.items():
                proc.stdin.write((oid+'\n').encode())
                proc.stdin.flush()
                require(proc.stdout.readline() == f'{oid} blob {size}\n'.encode(), 'Missing Git object')
                data = proc.stdout.read(size)
                require(proc.stdout.read(1) == b'\n' and
                        hashlib.sha1(f'blob {size}\0'.encode()+data).hexdigest() == oid, 'Wrong blob')
                out = stage/path
                out.parent.mkdir(parents=True,exist_ok=True)
                with out.open('xb') as handle:
                    handle.write(data)
            proc.stdin.close()
            require(proc.wait() == 0, 'Incomplete export')
        os.rename(stage,dest)


def plan(base, current, record, receipt):
    day,ref = record['edition'],record['history']
    require(datetime.date.fromisoformat(day).isoformat()==day and day >= '2026-12-15'
            and re.fullmatch('[a-f0-9]{40}',ref), 'Invalid revision')
    require(record['schema']=='brief-delivery-v1' and record['publication_authority'] is False
            and len(record['routes'])==17 and receipt['verified'] is True
            and receipt['schema']=='brief-distribution-v1' and receipt['edition']==day
            and receipt['history']==ref, 'Unverified package')
    digest = receipt['sha256']
    require(re.fullmatch('[a-f0-9]{64}',digest) and 0 < receipt['bytes'] <= 32*1024*1024
            and receipt['tag']=='reader-'+day+'-'+digest[:20], 'Unexpected package')
    for p, old in base.items():
        require(p in current, 'Historical URL missing')
        if re.match(r'^(?:(?:stories|videos|podcasts|briefs(?:/images)?)/20\d\d-\d\d-\d\d/|reader-assets/)',p):
            require(old == current[p], 'Historical object changed')
    for name in set(record['routes']) | set(record['entries']):
        require(name=='window.json' or name in current, 'Missing reader resource')
    return {'schema':'brief-split-v1','publication_authority':False,'edition':day,'history':ref,
            'legacy':{'commit':ANCHOR,'tree':TREE,'files':len(base),'bytes':sum(v[1] for v in base.values())},
            'external_files':sum(base.get(p)!=row for p,row in current.items()),
            'external_bytes':sum(row[1] for p,row in current.items() if base.get(p)!=row),
            'package':{k:receipt[k] for k in ['tag','sha256','bytes']},
            'entries':record['entries']}


def preserve_previous(root, old, new):
    if old['history']==new['history']:
        return
    require(old['schema']=='brief-split-v1' and old['publication_authority'] is False
            and old['legacy']['tree']==TREE and old['edition']<=new['edition']
            and re.fullmatch('[0-9a-f]{64}',old['package']['sha256']), 'Invalid previous release')
    with tempfile.NamedTemporaryFile(dir=root,delete=False) as f:
        f.write((json.dumps(old,sort_keys=True,separators=(',',':'))+chr(10)).encode())
    os.replace(f.name,root/'previous.json')


def emit():
    root = Path('daily/continuity-index')
    record = json.loads((root/'current.json').read_bytes())
    ref = git('rev-parse',HISTORY).decode().strip()
    require(ref==record['history'], 'Stale history')
    cycle = datetime.date.fromisoformat(record['edition'])-datetime.timedelta(days=1)
    folder = Path('daily')/cycle.isoformat()
    require(record==json.loads((folder/'delivery.json').read_bytes()),'Mixed reports')
    receipt = json.loads((folder/'distribution.json').read_bytes())
    result = plan(legacy(),inventory(ref),record,receipt)
    for path in [folder/'edge.json',root/'edge.json']:
        if path.exists():
            old=json.loads(path.read_bytes())
            require(old['edition']<=record['edition'],'Stale pointer')
            if old==result:
                continue
            require(re.fullmatch('[0-9a-f]{40}',old['history']), 'Invalid predecessor')
            git('merge-base','--is-ancestor',old['history'],ref)
            if path.parent==root:
                preserve_previous(root,old,result)
        with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:
            f.write((json.dumps(result,sort_keys=True,separators=(',',':'))+'\n').encode())
        os.replace(f.name,path)
    print('SPLIT_CANDIDATE',ref,'legacy',SIZE,'new Pages bytes',0,'external bytes',result['external_bytes'])


if __name__=='__main__':
    if sys.argv[1:]==['--report']:
        emit()
    elif len(sys.argv)==3 and sys.argv[1]=='--legacy':
        materialize(legacy(),Path(sys.argv[2]))
    else:
        raise SystemExit('Use --report or --legacy NEW_PRIVATE_DIRECTORY')
