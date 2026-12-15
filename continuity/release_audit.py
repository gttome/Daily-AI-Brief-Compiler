"""Check a published snapshot, never release or promote it."""
from collections import Counter
from datetime import date, timedelta
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

START = date(2026, 12, 16)
FILES = ('delivery', 'edge', 'distribution', 'discovery-check', 'storage', 'safety')
FEEDS = {'data/archive-index.json', 'feed.xml', 'daily-feed.xml', 'feed.json'}


def require(test, message):
    if not test:
        raise ValueError(message)


def audit(day, ref, records, read):
    delivery, edge, package, discovery, storage, safety = (records[n] for n in FILES)
    require(all(r['edition'] == day and r['history'] == ref for r in records.values()), 'mixed revisions')
    require(edge['entries'] == delivery['entries'] and len(delivery['routes']) == 17, 'route mismatch')
    require(package['verified'] is True and 0 < package['bytes'] <= 32*1024*1024
            and re.fullmatch('[a-f0-9]{64}', package['sha256'])
            and package['tag'] == 'reader-'+day+'-'+package['sha256'][:20]
            and edge['package'] == {k:package[k] for k in ('tag','bytes','sha256')}, 'package mismatch')
    require(set(discovery['full_sha256']) == FEEDS == set(discovery['candidate_sha256'])
            and 0 < discovery['bytes'] <= 3700000
            and 0 < discovery['resident_items'] <= discovery['total_items'], 'discovery mismatch')
    for group in (delivery['routes'], edge['entries'], discovery['full_sha256']):
        for name, digest in group.items():
            if name == 'window.json':
                continue  # Synthetic route in the package, checked by the distributor.
            require(sha256(read(name)).hexdigest() == digest, 'snapshot digest mismatch')
    stories = json.loads(read('data/archive-index.json'))['stories']
    require(len(stories) == discovery['total_items'] == sum(m['items'] for m in delivery['months']),
            'archive totals differ')
    today = [s for s in stories if s['brief_date'] == day]
    require(Counter(s['content_type'] for s in today) == {'Article':6,'Video':2,'Podcast':2}
            and len({s['url'] for s in today}) == 10
            and all(s['url'].strip('/')+'/index.html' in delivery['routes'] for s in today), 'item mismatch')
    audio = json.loads(read('briefs/'+day+'/audio/readiness.json'))
    require(audio['date'] == day and set(audio['versions']) >= {'short','full'}, 'reader mismatch')
    tracks = [audio[k] for k in ('podcasts','in_practice')]
    require(all(len(rows) == len({r['story_id'] for r in rows}) == 6
                and all(r['duration'] > 0 for r in rows) for rows in tracks)
            and len({r['file'] for rows in tracks for r in rows}) == 12
            and {r['story_id'] for r in tracks[0]} == {r['story_id'] for r in tracks[1]}, 'choice mismatch')
    size = storage['site_bytes']
    require(0 < size <= 1000000000 and safety['actual_site_bytes'] == size
            and 970000000-size == storage['reader_free_bytes'] == safety['reader_margin'],
            'capacity mismatch')
    return dict(edition=day, history=ref, reader_margin=970000000-size,
                archive_items=len(stories), package_sha256=package['sha256'],
                source_recordings=audio['source_recordings'],
                private_source_recordings=audio.get('private_source_recordings', 0))


def assess(latest, load, read):
    checks = []
    for lag in range(3):
        day = latest-timedelta(days=lag)
        if day < START:
            break
        try:
            records = load(day)
            ref = records['edge']['history']
            audit(str(day), ref, records, lambda name:read(ref, name))
            current = records['safety']['transport_window']['observations'][0]
            if current != {'edition':str(day),'status':'OBSERVED'}:
                break
            checks.append(str(day))
        except (OSError, LookupError, TypeError, ValueError, subprocess.CalledProcessError):
            break
    return checks


def main():
    def git(*args):
        return subprocess.check_output(['git',*args])
    def read(ref, name):
        require(re.fullmatch('[0-9a-f]{40}',ref), 'invalid revision')
        return git('cat-file','blob',ref+':site/'+name)
    def folder(d):
        return Path('daily')/str(d-timedelta(days=1))
    def load(d):
        return {k:json.loads((folder(d)/(k+'.json')).read_bytes()) for k in FILES}
    index = Path('daily/continuity-index')
    ref = git('rev-parse','refs/remotes/origin/shadow-pages-history').decode().strip()
    current = json.loads((index/'current.json').read_bytes())
    day = date.fromisoformat(current['edition'])
    records = load(day)
    require(current == records['delivery'] and records['edge'] == json.loads((index/'edge.json').read_bytes()),
            'stale pointer')
    result = audit(str(day),ref,records,lambda name:read(ref,name))
    result.update(schema='brief-release-audit-v1', publication_authority=False,
                  consecutive_editions=assess(day,load,read))
    with tempfile.NamedTemporaryFile(dir=folder(day),delete=False) as f:
        f.write((json.dumps(result,sort_keys=True,indent=2)+'\n').encode())
    os.replace(f.name,folder(day)/'release-audit.json')
    print('RELEASE_AUDIT',day,len(result['consecutive_editions']))


if __name__ == '__main__':
    main()
