"""Install only encrypted, edition-bound tracks in the existing Pages release."""
from html import escape
import hashlib
import json
import re
import sys
from pathlib import Path

PRIVATE = Path(__file__).parent/'private'
BASE = '/Daily-AI-Brief-Compiler/'
START = '<!-- private-article-audio:start -->'
END = '<!-- private-article-audio:end -->'

def render_private_audio(page, date, site, article_urls, package=None):
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', date):
        raise ValueError('Invalid edition date')
    package = package if package is not None else PRIVATE/'packages'/date
    assets = {}
    recipient = (PRIVATE/'recipient.json').read_bytes()
    digest = hashlib.sha256(recipient).hexdigest()[:16]
    folder = f'briefs/{date}/audio/private/{digest}/'
    attrs = ''
    controls = '<p>Full-article recordings are not available for this edition yet.</p>'
    if package.is_dir():
        manifest = json.loads((package/'manifest.json').read_text())
        rows = manifest['tracks']
        version = manifest['version']
        names = {'manifest.json', *(f'{i}.bin' for i,row in enumerate(rows,1) if version==1 or row['size'])}
        if {p.name for p in package.iterdir()} != names or len(rows) != 6 or manifest['edition'] != date or version not in (1, 2):
            raise ValueError('Incomplete private audio package')
        if [row['url'] for row in rows] != article_urls:
            raise ValueError('Private audio publisher bindings do not match the edition')
        for i, row in enumerate(rows, 1):
            if version == 2 and row['size'] == 0:
                continue
            file = package/f'{i}.bin'
            if file.stat().st_size != row['size'] or row['size'] <= 28:
                raise ValueError('Incomplete encrypted track')
        digest = hashlib.sha256((package/'manifest.json').read_bytes()).hexdigest()[:16]
        folder = 'briefs/' + date + '/audio/private/' + digest + '/'
        for name in sorted(names):
            assets[folder + name] = (package/name).read_bytes()
        attrs = f' data-manifest="{BASE}{folder}manifest.json"'
        controls = ''
    player = (PRIVATE/'player.js').read_bytes()
    js = folder + 'player-' + hashlib.sha256(player).hexdigest()[:16] + '.js'
    assets[js] = player
    attrs += f' data-recipient="{escape(recipient.decode().strip(), quote=True)}"'
    label = 'Unlock articles' if package.is_dir() else 'Save code on this device'
    remember = ('<label><input type="checkbox" data-remember checked> Remember on this device</label> '
                if package.is_dir() else '')
    controls += ('<form><label>Private audio code <input type="password" autocomplete="off" required></label> '
                 + remember + f'<button type="submit">{label}</button></form>'
                 '<button type="button" data-lock hidden>Lock audio</button> '
                 '<button type="button" data-forget hidden>Forget this device</button>'
                 f'<p role="status"></p><ol></ol><script defer src="{BASE}{js}"></script>')
    panel = (START + f'<details data-private-article-audio data-edition="{date}"{attrs}>'
             '<summary>Private article MP3s</summary>' + controls + '</details>' + END)
    if START in page:
        if page.count(START) != 1 or page.count(END) != 1:
            raise ValueError('Ambiguous private reader markup')
        before, tail = page.split(START)
        page = before + panel + tail.split(END, 1)[1]
    else:
        marker = '<div id="reader-shell"'
        if page.count(marker) != 1:
            raise ValueError('Cannot locate edition reader')
        page = page.replace(marker, panel + '\n' + marker, 1)
    return page, assets

def install_correction(site, date, receipt):
    changed = []
    def save(route, data):
        file = site/route
        if file.exists() and file.read_bytes() == data:
            return
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(data)
        changed.append(dict(route=route, current_sha256=hashlib.sha256(data).hexdigest()))
    from html.parser import HTMLParser
    class Sources(HTMLParser):
        def __init__(self):
            super().__init__()
            self.in_p = self.is_source = False
            self.urls = []
        def handle_starttag(self, tag, attrs):
            if tag == 'p':
                self.in_p, self.is_source = True, False
            if tag == 'a' and self.is_source:
                self.urls.append(dict(attrs)['href'])
                self.is_source = False
        def handle_endtag(self, tag):
            if tag == 'p':
                self.in_p = self.is_source = False
        def handle_data(self, value):
            if self.in_p and value.strip() == 'Source:':
                self.is_source = True
    dated = f'briefs/{date}/index.html'
    for route in [dated, 'index.html', 'latest.html']:
        page = (site/route).read_text()
        if f'/briefs/{date}/audio/' not in page:
            if route == dated:
                raise ValueError('Incorrect dated edition')
            continue
        sources = Sources()
        sources.feed(page)
        updated, assets = render_private_audio(page,date,site,sources.urls[:6])
        for name, data in assets.items():
            save(name,data)
        save(route,updated.encode())
    if dated not in {row['route'] for row in changed}:
        raise ValueError('Dated reader was not updated')
    if sum(p.stat().st_size for p in site.rglob('*') if p.is_file()) > 970_000_000:
        raise ValueError('Site exceeds publication budget')
    receipt.write_text(json.dumps(dict(schema_version='private-article-audio-v1',result='PASS',
        edition_date=date,files_changed=len(changed),changed=changed)))

if __name__ == '__main__':
    install_correction(Path(sys.argv[1]),sys.argv[2],Path(sys.argv[3]))
