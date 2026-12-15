"""Export a public edition for private backup or restore testing. Never modify Pages."""
import json, re, sys, datetime, time
from pathlib import Path
from urllib.request import urlopen
from release_audio import sha, HOST, futures


def validate(index):
    date=index['date']
    if datetime.date.fromisoformat(date).isoformat()!=date:
        raise ValueError('Invalid date')
    rows=index['assets']
    key=sha(json.dumps(rows,sort_keys=True,separators=(',',':')).encode())[:20]
    if index['tag']!='audio-'+date+'-'+key or not 0<len(rows)<=200:
        raise ValueError('Invalid release inventory')
    if len({r['path'] for r in rows})!=len(rows) or len({r['name'] for r in rows})!=len(rows):
        raise ValueError('Duplicate assets')
    if sum(r['bytes'] for r in rows)>700000000:
        raise ValueError('Oversized edition')
    for r in rows:
        if not (re.fullmatch(r'(?:podcasts/(?:transitions/)?)?[a-z0-9-]+\.mp3',r['path']) and
                re.fullmatch(r'[a-z0-9-]+\.mp3',r['name']) and 512<=r['bytes']<=700000000 and
                re.fullmatch('[a-f0-9]{64}',r['sha256'])):
            raise ValueError('Unsafe media receipt')


def export(index,dest):
    validate(index)
    dest.mkdir(parents=True,exist_ok=False)
    def copy(r):
        target=dest/r['path']
        target.parent.mkdir(parents=True,exist_ok=True)
        for attempt in range(3):
            try:
                with urlopen(HOST+index['tag']+'/'+r['name'],timeout=60) as res:
                    data=res.read(r['bytes']+1)
                if len(data)!=r['bytes'] or sha(data)!=r['sha256']:
                    raise ValueError('Invalid release file '+r['name'])
                break
            except (OSError,ValueError):
                if attempt==2:raise
                time.sleep(3*(attempt+1))
        with target.open('xb') as out:out.write(data)
        if sha(target.read_bytes())!=r['sha256']:raise ValueError('Restore mismatch')
    with futures.ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(copy,index['assets']))
    with (dest/'verified.json').open('x') as out:json.dump(index,out,indent=2)
    print('Verified recovery copy',index['tag'],len(index['assets']),sum(r['bytes'] for r in index['assets']))

if __name__=='__main__':
    receipt=json.loads(Path(sys.argv[1]).read_text())
    index=receipt['audio_release']
    if receipt['date']!=index['date']:raise ValueError('Receipt date mismatch')
    export(index,Path(sys.argv[2]))
