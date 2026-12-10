"""Deploy the shared navigation fix without regenerating edition media."""
import hashlib
import json
from pathlib import Path
import re
import sys

site, receipt = map(Path, sys.argv[1:])
player = Path(__file__).parent / 'player'
base = '/Daily-AI-Brief-Compiler/'
dated = 'briefs/2026-12-10/index.html'
changed = set()
help_pattern = r'<dialog id="reader-help".*?</dialog>'
help_text = re.search(help_pattern, (player/'controls.html').read_text(), re.S)[0]
for route in (dated, 'index.html', 'latest.html'):
    page = site / route
    html = page.read_text()
    if '/briefs/2026-12-10/audio/edition-' not in html:
        assert route != dated
        continue
    for directory, source in [('', 'reader.js'), ('commands/', 'commands/reader-commands.js')]:
        pattern = rf'src="({base}reader-assets/[0-9a-f]+/{directory}transition-[0-9a-f]+\.js)"'
        old, = re.findall(pattern, html)
        script = (player/source).read_bytes()
        dest = (site/old.removeprefix(base)).with_name('navigation-'+hashlib.sha256(script).hexdigest()[:16]+'.js')
        dest.write_bytes(script)
        changed.add(dest)
        html = html.replace(old, base+dest.relative_to(site).as_posix())
    html, count = re.subn(help_pattern, lambda _:help_text, html, flags=re.S)
    assert count == 1
    page.write_text(html)
    changed.add(page)
rows = [dict(route=p.relative_to(site).as_posix(),current_sha256=hashlib.sha256(p.read_bytes()).hexdigest()) for p in sorted(changed)]
receipt.write_text(json.dumps(dict(schema_version='dec10-voice-navigation-v1',result='PASS',files_changed=len(rows),changed=rows)))
