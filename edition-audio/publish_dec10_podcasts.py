"""Upgrade the approved December 10 pilot in the cumulative Pages copy."""
import hashlib
import json
import re
import sys
from pathlib import Path
from podcasts import render_podcasts

site,models,receipt=map(Path,sys.argv[1:])
here=Path(__file__).parent
base='/Daily-AI-Brief-Compiler/'
dated='briefs/2026-12-10/'
folder=site/dated/'audio'
changed=[]
def record(path):
    changed.append({'route':path.relative_to(site).as_posix(),'current_sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
def write(path,content):
    path.write_text(content);record(path)
def unique(pattern,html):
    values=re.findall(pattern,html)
    if len(values)!=1:raise ValueError(pattern)
    return values[0]
html=(site/dated/'index.html').read_text()
old=unique(r'src="(/Daily-AI-Brief-Compiler/reader-assets/[^/]+/mazda-[a-f0-9]+\.js)"',html)
manifest=unique(r'src="(/Daily-AI-Brief-Compiler/briefs/2026-12-10/audio/edition-[a-f0-9]+\.js)"',html)
raw=(site/manifest.removeprefix(base)).read_text()
runtime_line,definition=raw.strip().split('\n',1)
edition=json.loads(definition.removeprefix('const readerEdition=').removesuffix(';'))
old_script=site/old.removeprefix(base)
pilot=json.loads(old_script.read_text().splitlines()[0].removeprefix('window.mazdaListeningPilot=').removesuffix(';'))
episode={**pilot['podcast'],'title':pilot['title'],'duration':504.059}
assert (site/episode['file'].removeprefix(base)).is_file()
prompt_base,tracks=render_podcasts(here/'podcasts/2026-12-10/podcasts.json','2026-12-10',edition['versions'],folder,base+dated+'audio/',models,{pilot['story']:episode})
for file in sorted((folder/'podcasts').glob('*.mp3')):record(file)
edition['choicePrompts']=prompt_base
payload=runtime_line+'\nconst readerEdition='+json.dumps(edition,separators=(',',':'))+';\n'
def name(prefix,data,suffix):return prefix+hashlib.sha256(data.encode()).hexdigest()[:16]+suffix
catalog=folder/name('edition-',payload,'.js')
write(catalog,payload)
script=(here/'player/reader.js').read_text()
player=old_script.with_name(name('article-choices-',script,'.js'))
write(player,script)
css=(here/'player/reader.css').read_text()
style=player.with_name(name('article-choices-',css,'.css'))
write(style,css)
for route in [dated+'index.html','index.html','latest.html']:
    page=site/route
    markup=page.read_text()
    if route!=dated+'index.html' and manifest not in markup:continue
    assert markup.count(old)==markup.count(manifest)==1
    markup=markup.replace(old,base+player.relative_to(site).as_posix()).replace(manifest,base+catalog.relative_to(site).as_posix())
    write(page,markup.replace('</head>','<link rel="stylesheet" href="'+base+style.relative_to(site).as_posix()+'"></head>'))
readiness=folder/'readiness.json'
r=json.loads(readiness.read_text())
r.update(manifest=catalog.name,podcasts=[{'story_id':k,'file':v['file'],'duration':v['duration']} for k,v in tracks.items()])
write(readiness,json.dumps(r,indent=2)+'\n')
for c in edition['versions']['short']['chapters']:
    if not c.get('article'):continue
    slug=c['id'].removeprefix('dab-story-compiler-2026-12-10-')
    page=site/'stories/2026-12-10'/slug/'index.html'
    markup=page.read_text()
    if 'Listen to the full Mazda podcast' in markup:continue
    pos=markup.index('</h1>',markup.index('<h1 id='))+5
    link='<p><a href="'+base+dated+'#'+c['anchor']+'">Play the article summary, full podcast or In Practice in the brief →</a></p>'
    write(page,markup[:pos]+link+markup[pos:])
receipt.write_text(json.dumps({'schema_version':'dec10-six-podcasts-v1','result':'PASS','files_changed':len(changed),'changed':changed,'podcasts':r['podcasts']}))
