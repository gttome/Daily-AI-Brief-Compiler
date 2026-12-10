"""Publish new reader code, help, and Heart prompts against the current edition."""
import hashlib
import json
import re
import sys
from pathlib import Path

from transitions import render_transitions

site, models, receipt = map(Path, sys.argv[1:])
player = Path(__file__).parent/'player'
base = '/Daily-AI-Brief-Compiler/'
dated = 'briefs/2026-12-10/'
audio = site/dated/'audio'
ready = json.loads((audio/'readiness.json').read_text())
edition = json.loads((audio/ready['manifest']).read_text().split('const readerEdition=')[1].strip().removesuffix(';'))
assert len(ready['podcasts']) == 6 and len(edition['versions']['short']['chapters']) == 19
folder = site/edition['choicePrompts'].removeprefix(base)/'transitions'
render_transitions(edition['versions']['short']['chapters'], folder, models)
changed = list(folder.glob('*.mp3'))
assert len(changed) == 23
controls = (player/'controls.html').read_text()
help_pattern = r'<dialog id="reader-help".*?</dialog>'
hint_pattern = r'<p id="voice-hint">.*?</p>'
for route in (dated+'index.html','index.html','latest.html'):
    path = site/route
    html = path.read_text()
    if ready['manifest'] not in html:
        assert route != dated+'index.html'
        continue
    for pattern, source in [(r'(/Daily-AI-Brief-Compiler/reader-assets/[^/]+/article-choices-[a-f0-9]+\.js)', 'reader.js'),
                            (r'(/Daily-AI-Brief-Compiler/reader-assets/[^/]+/commands/reader-commands\.js)', 'commands/reader-commands.js')]:
        old, = re.findall(pattern,html)
        code = (player/source).read_bytes()
        new = (site/old.removeprefix(base)).with_name('transition-'+hashlib.sha256(code).hexdigest()[:16]+'.js')
        if new not in changed:
            new.write_bytes(code)
            changed.append(new)
        html = html.replace(old,base+new.relative_to(site).as_posix())
    for pattern in (help_pattern,hint_pattern):
        html, count = re.subn(pattern,lambda _: re.search(pattern,controls,re.S)[0],html,flags=re.S)
        assert count == 1
    marker = '<span id="voice-indicator"'
    assert html.count(marker) == 1
    html = html.replace(marker,controls.split('aria-controls="more-tools">More controls</button>')[1].split(marker)[0].strip()+marker)
    path.write_text(html.replace('Seconds until the next item','Time to answer'))
    changed.append(path)
rows = [dict(route=p.relative_to(site).as_posix(),current_sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in sorted(changed)]
receipt.write_text(json.dumps(dict(schema_version='dec10-reader-transitions-v1',result='PASS',files_changed=len(rows),changed=rows)))
