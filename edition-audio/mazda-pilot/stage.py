"""Attach the Mazda pilot only to routes that still serve its audited edition."""
import hashlib
import json
import re
import sys
from pathlib import Path

site, audio, receipt = map(Path,sys.argv[1:])
here=Path(__file__).resolve().parent
dated='briefs/2026-12-10/'
story='stories/2026-12-10/dec10-mazda-drag/index.html'
base=dated+'audio/mazda-podcast/'
prefix='/Daily-AI-Brief-Compiler/'
runtime='reader-assets/bd53da7906010e68/'
old=runtime+'reader.js'
changes=[]

def write(route, data):
    path=site/route
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(data)
    changes.append({'route':route,'current_sha256':hashlib.sha256(data).hexdigest()})

for name in ['podcast','menu','practice','next','videos','unavailable']:
    # "podcast" is the recording; the remaining-choice prompt has its own filename.
    write(base+name+'.mp3',(audio/(name+'.mp3')).read_bytes())
write(base+'remaining-podcast.mp3',(audio/'remaining-podcast.mp3').read_bytes())
config={'story':'dab-story-compiler-2026-12-10-dec10-mazda-drag','base':prefix+base,
        'title':'Where did the drag go?', 'podcast':{'file':prefix+base+'podcast.mp3',
        'captions':json.loads((audio/'captions.json').read_text())}}
script=('window.mazdaListeningPilot='+json.dumps(config)+';\n').encode()+(here.parent/'player/reader.js').read_bytes()
new=runtime+'mazda-'+hashlib.sha256(script).hexdigest()[:16]+'.js'
write(new,script)
style='<style>.mazda-listen{display:flex;align-items:center;flex-wrap:wrap;gap:.4rem;margin:.45rem 0}.mazda-listen .lab-btn{margin:0;min-height:36px}.mazda-listen button:disabled{opacity:.65;cursor:default}.mazda-listen small{flex-basis:100%;font-size:.88rem}.mazda-listen small a{white-space:nowrap}</style>'
for route in [dated+'index.html','index.html','latest.html']:
    html=(site/route).read_text()
    if prefix+dated+'audio/edition-' not in html:
        if route.startswith(dated):raise ValueError('Missing dated reader')
        continue
    needle='src="'+prefix+old+'"'
    assert html.count(needle)==1 and html.count('</head>')==1
    html=html.replace(needle,'src="'+prefix+new+'"').replace('</head>',style+'</head>')
    write(route,html.encode())
html=(site/story).read_text()
heading='<h1 id="mazda-improved-airflow-at-the-nose-and-found-more-drag-at-the-rear">'
assert html.count(heading)==1
end=html.index('</h1>',html.index(heading))+5
fragment='reading-dab-story-2026-12-10-m10'
link='<p><a href="'+prefix+dated+'#'+fragment+'">Listen to the full Mazda podcast or In Practice in the brief →</a></p>'
write(story,(html[:end]+link+html[end:]).encode())
receipt.write_text(json.dumps({'schema_version':'dec10-mazda-podcast-pilot-v1','result':'PASS','files_changed':len(changes),'changed':changes}))
