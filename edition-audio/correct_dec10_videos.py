"""Apply the December 10 media correction and rebuild both narrated video sections."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile

from narrate import Narrator, RATE, encode

site, models, receipt = map(Path, sys.argv[1:])
revision = json.loads(Path('config/reading-copy-revisions/2026-12-10-fresh-videos.json').read_text())
slots = revision['slots']
dated = 'briefs/2026-12-10/'
audio = site / dated / 'audio'
ready_path = audio / 'readiness.json'
ready = json.loads(ready_path.read_text())
old_manifest = ready['manifest']
prefix, raw_manifest = (audio / old_manifest).read_text().split('const readerEdition=')
manifest = json.loads(raw_manifest.strip().removesuffix(';'))
changed = set()


def write(path, content):
    path.write_text(content)
    changed.add(path)


def dump(data):
    return json.dumps(data, ensure_ascii=False, indent=2) + '\n'


with tempfile.TemporaryDirectory() as directory:
    work = Path(directory)
    narrator = Narrator(models, work / 'cache')
    for version, book in manifest['versions'].items():
        chapters = book['chapters']
        first, second, following = chapters[6:9]
        combined = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(audio / Path(book['download']).name),
                                            '-f', 's16le', '-ac', '1', '-ar', str(RATE), '-'])
        start = round(first['start'] * RATE)
        end = round(following['start'] * RATE)
        output = bytearray(combined[:start*2])
        for chapter, item in zip([first, second], slots):
            new = item['new']
            assert chapter['title'] == item['old']['title']
            chapter['title'] = new['title']
            chapter['start'] = len(output) / (RATE*2)
            lines = [new['title'], f"{new['source']}. Published {new['date']}.",
                     'Summary: ' + new['summary']]
            if version == 'full':
                lines.append('Why it matters: ' + new['why_it_matters'])
            track = work / 'chapter.pcm'
            chapter['paragraphs'] = narrator.record(lines, track)
            for cue in chapter['paragraphs']:
                cue['start'] += chapter['start']
            path_prefix = chapter['file'].rsplit('/', 1)[0] + '/'
            chapter['file'] = encode(track, audio, path_prefix)
            changed.add(audio / Path(chapter['file']).name)
            output.extend(track.read_bytes())
        delta = (len(output)//2 - end) / RATE
        output.extend(combined[end*2:])
        for chapter in chapters[8:]:
            chapter['start'] += delta
            for cue in chapter['paragraphs']:
                cue['start'] += delta
        track = work / 'download.pcm'
        track.write_bytes(output)
        book['duration'] = len(output) / (2*RATE)
        book['download'] = encode(track, audio, path_prefix)
        changed.add(audio / Path(book['download']).name)

body = prefix + 'const readerEdition=' + json.dumps(manifest, ensure_ascii=False, separators=(',', ':')) + ';\n'
manifest_name = 'edition-' + hashlib.sha256(body.encode()).hexdigest()[:16] + '.js'
write(audio / manifest_name, body)
ready['manifest'] = manifest_name
write(ready_path, dump(ready))


def slug(text):
    return re.sub('[^a-z0-9]+', '-', text.lower()).strip('-')


def update_copy(body, item, metadata):
    old, new = item['old'], item['new']
    for key in ('title', 'summary', 'why_it_matters', 'url'):
        body = body.replace(old[key], new[key])
    if metadata:
        body = body.replace(slug(old['title']), slug(new['title']))
        body = body.replace(old['date'], new['date']).replace(old['source'], new['source'])
        body = body.replace(old['duration'], new['duration'])
        body = body.replace(' · Longer selection today: no suitable video of 10 minutes or less was found.', '')
        body = body.replace('Evergreen AI video', 'Published this week')
    return body


routes = ['index.html', 'latest.html', 'latest.md', dated+'index.html', 'feed.xml', 'briefs-archive/index.html']
routes.extend('videos/2026-12-10/'+item['slot']+'/index.html' for item in slots)
for route in routes:
    path = site / route
    original = path.read_text()
    body = original.replace(old_manifest, manifest_name)
    for item in slots:
        if item['old']['title'] not in original:
            continue
        if route.startswith('briefs-archive') or route == 'feed.xml':
            pattern = r'<article\b[^>]*>[\s\S]*?</article>' if route.startswith('briefs-archive') else r'<entry\b[^>]*>[\s\S]*?</entry>'
            identity = 'dab-video-2026-12-10-' + item['slot']
            body = re.sub(pattern, lambda m: update_copy(m[0], item, False) if identity in m[0] else m[0], body)
        else:
            body = update_copy(body, item, True)
            if route.startswith('videos/'):
                body = body.replace('Not Applicable', 'Public publisher video')
                body = body.replace('Practitioner Analysis', 'Publisher interview' if item['slot']=='general' else 'Publisher demonstration')
    assert original != body, route
    write(path, body)

for route, collection, id_key in [('feed.json','items','id'), ('data/archive-index.json','stories','story_id'),
                                  ('data/compiler-feedback-registry.json','items','canonical_reader_id')]:
    path = site / route
    data = json.loads(path.read_text())
    for item in slots:
        row, = [r for r in data[collection] if r[id_key] == 'dab-video-2026-12-10-' + item['slot']]
        new = item['new']
        title = 'headline' if collection == 'stories' else 'title'
        assert row[title] == item['old']['title']
        row[title] = new['title']
        if 'summary' in row:
            row['summary'] = new['summary']
        if 'tags' in row:
            row['tags'] = [new['source']]
        if collection == 'stories':
            row.update(event_date=revision['original_date'], companies=[new['source']], topics=new['topics'],
                       trends=new['topics'], evidence_type='publisher_authored', availability_status='source_verified')
    write(path, dump(data))

records = [dict(route=p.relative_to(site).as_posix(), current_sha256=hashlib.sha256(p.read_bytes()).hexdigest())
           for p in sorted(changed)]
receipt.write_text(dump(dict(result='PASS', schema_version='dec10-fresh-videos-v1', files_changed=len(records), changed=records)))
