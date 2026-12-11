"""Reader-only revision: preserve all existing audio, artwork and editorial content."""
import hashlib
import json
import re
import sys
from pathlib import Path
from html.parser import HTMLParser

site, receipt = map(Path, sys.argv[1:])
player = Path(__file__).parent / 'player'
base = '/Daily-AI-Brief-Compiler/'
dates = ('2026-12-10', '2026-12-11')
changed = {}
code = (player/'reader.js').read_bytes()
controls = (player/'controls.html').read_text()
control = re.search(r'<a id="lab-media-source"[^>]*>[^<]*</a>', controls)[0]
help_sentence = re.search(r'Read along shows the spoken passage\.[^<]*?(?= Use the audio bar)', controls)[0]
assert 'original podcast' in help_sentence

def save(p, data):
    if p.exists() and p.read_bytes() == data:
        return
    p.write_bytes(data)
    changed[p.relative_to(site).as_posix()] = hashlib.sha256(data).hexdigest()

class PublishedSources(HTMLParser):
    def __init__(self, page):
        super().__init__(convert_charrefs=True)
        self.links = {}
        self.feed(page)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'a' and a.get('data-action') == 'source_clicks':
            self.links.setdefault(a.get('data-item-id'), set()).add(a.get('href'))

programs = {}
for date in dates:
    dated = 'briefs/'+date+'/'
    readiness = json.loads((site/dated/'audio/readiness.json').read_text())
    manifest = readiness['manifest']
    data = (site/dated/'audio'/manifest).read_text().split('const readerEdition=',1)[1]
    edition = json.loads(data.strip().removesuffix(';'))
    page = (site/dated/'index.html').read_text()
    links = PublishedSources(page).links
    items = {}
    for version in ('short','full'):
        media = [c for c in edition['versions'][version]['chapters'] if '-video-' in c['id'] or '-podcast-' in c['id']]
        assert len(media)==4 and sum('-video-' in c['id'] for c in media)==2
        resolved = {}
        for c in media:
            found = set()
            for key in (c['id'],c['id'].replace('-compiler-','-')):
                found.update(links.get(key,set()))
            assert len(found)==1, (date,c['id'],found)
            url = next(iter(found))
            assert re.match(r'^https?://',url), (date,c['id'],url)
            resolved[c['id']] = url
        if items:
            assert items == resolved
        items = resolved
    programs[date] = items
    for route in (dated+'index.html','index.html','latest.html'):
        p = site/route
        markup = p.read_text()
        if dated+'audio/'+manifest not in markup:
            assert route != dated+'index.html'
            continue
        old, = re.findall(r'src="('+base+r'reader-assets/[a-f0-9]+/(?:reader|trending-[a-f0-9]+|navigation-[a-f0-9]+|transition-[a-f0-9]+)\.js)"',markup)
        dest = (site/old.removeprefix(base)).with_name('media-source-'+hashlib.sha256(code).hexdigest()[:16]+'.js')
        save(dest,code)
        marker = '<strong id="lab-now" aria-live="polite"></strong>'
        assert markup.count(marker)==1 and 'id="lab-media-source"' not in markup
        markup = markup.replace(old,base+dest.relative_to(site).as_posix()).replace(marker,marker+'\n'+control)
        sentence = 'Read along shows the spoken passage.'
        assert markup.count(sentence)==1
        markup = markup.replace(sentence,help_sentence)
        save(p,markup.encode())
assert set(programs)==set(dates)
assert all('briefs/'+date+'/index.html' in changed for date in dates)
assert all(re.fullmatch(r'[a-z0-9._/-]+',r,re.I) and '..' not in r and r.endswith(('.html','.js')) for r in changed)
rows = [dict(route=r,current_sha256=h) for r,h in sorted(changed.items())]
receipt.write_text(json.dumps(dict(schema_version='reader-media-source-links-v1',result='PASS',files_changed=len(rows),changed=rows,programs=programs),indent=2)+'\n')
