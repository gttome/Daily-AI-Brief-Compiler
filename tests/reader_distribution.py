import io
import runpy
import subprocess
import zipfile
from pathlib import Path
from unittest.mock import patch

module=runpy.run_path('continuity/distribute.py')
package=module['make_package']
distribute=module['distribute']
sha=module['sha']
encode=module['encode']
day='2026-12-16'
ref='a'*40
pin='b'*40
prefix='briefs/'+day+'/'
js='edition-1234567890abcdef.js'
names=['index.html','latest.html','latest.md',prefix+'index.html',prefix+'trending-topics/index.html',prefix+'audio/'+js]
stories=[]
for kind,n in [('stories',6),('videos',2),('podcasts',2)]:
    for i in range(n):
        url=f'/{kind}/{day}/{i}/'
        stories.append({'brief_date':day,'url':url})
        names.append(url[1:]+'index.html')
files={(ref,'site/'+p):day.encode() for p in names}
files[ref,'site/data/archive-index.json']=encode({'stories':stories})
files[ref,'site/'+prefix+'audio/readiness.json']=encode({'date':day,'manifest':js})
files[ref,'site/'+prefix+'audio/private/secret.mp3']=b'never copy'
images=[]
for code in ['01','02','10','11','12','14']:
    data=b'\x89PNG\r\n\x1a\n'+code.encode()
    source=f'external-image-packages/{day}/images/{code}.png'
    files[pin,source]=data
    images.append(dict(route=f'briefs/images/{day}/dab-edition-{day}-m{code}.png',
        delivery_url='https://raw.githubusercontent.com/'+module['REPO']+'/'+pin+'/'+source,
        story_id=code,bytes=len(data),sha256=sha(data)))
files[ref,'site/image-jobs/'+day+'/release.json']=encode(dict(edition_date=day,images=images,
    result='RELEASED_VERIFIED',staged_package_head=pin))
record=dict(schema='brief-delivery-v1',edition=day,history=ref,publication_authority=False,
    audio=None,routes={p:sha(day.encode()) for p in names+['window.json']})
read=lambda r,p:files[r,p]
def reject(fn):
    try:fn()
    except ValueError:return
    raise AssertionError('Unsafe input accepted')

data=package(record,read)
assert package(record,read)==data
with zipfile.ZipFile(io.BytesIO(data)) as z:
    assert len(z.namelist())==24 and not z.testzip()
    assert all('private' not in x and not x.endswith('.mp3') for x in z.namelist())
reject(lambda:package(dict(record,publication_authority=True),read))
reject(lambda:package(record,lambda r,p:b'corrupt' if r==pin else read(r,p)))
reject(lambda:package(dict(record,routes={**record['routes'],'../private':'x'}),read))

state={}
writes=[]
def view(tag):
    if not state:raise subprocess.CalledProcessError(1,['gh'])
    return state
def gh(op,tag,*args):
    writes.append(op)
    assert '--clobber' not in args
    if op=='create':state.update(tag_name=tag,draft=True,assets=[])
    elif op=='upload':
        file=Path(args[0])
        assert file.read_bytes()==data and state['draft']
        state['assets'].append(dict(name=file.name,size=len(data),digest='sha256:'+sha(data),state='uploaded'))
    elif op=='edit':
        assert '--latest=false' in args
        state['draft']=False
    else:raise AssertionError(op)
with patch.dict(distribute.__globals__,view=view,gh=gh,public_bytes=lambda url:data):
    receipt=distribute(record,data,ref)
    assert writes==['create','upload','edit']
    writes.clear()
    assert distribute(record,data,ref,receipt)==receipt and not writes
    with patch.dict(distribute.__globals__,public_bytes=lambda url:b'truncated'):
        reject(lambda:distribute(record,data,ref))
    state['assets'][0]['digest']='sha256:'+('0'*64)
    reject(lambda:distribute(record,data,ref))
    assert not writes
    state.update(draft=True,assets=[])
    assert distribute(record,data,ref)==receipt and writes==['upload','edit']
