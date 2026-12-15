"""Distribute the verified public reader build. Never change the Pages tree."""
import datetime
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

REPO = 'gttome/Daily-AI-Brief-Compiler'
BASE = 'https://github.com/' + REPO + '/releases/download/'
HISTORY = 'refs/remotes/origin/shadow-pages-history'
LIMIT = 32 * 1024 * 1024


def require(ok, message):
    if not ok:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def encode(obj):
    return (json.dumps(obj, sort_keys=True, separators=(',', ':'), ensure_ascii=False)+'\n').encode()


def git(*args):
    return subprocess.check_output(['git', *args], timeout=15)


def make_package(record, read):
    day, ref = record['edition'], record['history']
    require(datetime.date.fromisoformat(day).isoformat() == day and day >= '2026-12-15'
            and re.fullmatch('[a-f0-9]{40}', ref), 'Bad revision')
    require(record['schema'] == 'brief-delivery-v1' and record['publication_authority'] is False,
            'Unexpected delivery record')
    prefix = 'briefs/' + day + '/'
    images = json.loads(read(ref, 'site/image-jobs/'+day+'/release.json'))
    audio = json.loads(read(ref, 'site/'+prefix+'audio/readiness.json'))
    require(images['edition_date'] == audio['date'] == day and images['result'] == 'RELEASED_VERIFIED',
            'Unverified release')
    require(re.fullmatch(r'edition-[a-f0-9]{16}\.js', audio['manifest']), 'Wrong runtime')
    tag = (audio.get('audio_release') or {}).get('tag')
    require(tag == record['audio'] and (tag is None or re.fullmatch('audio-'+day+'-[a-f0-9]{20}', tag)),
            'Audio revision mismatch')
    archive = json.loads(read(ref, 'site/data/archive-index.json'))
    routes = ['index.html', 'latest.html', 'latest.md', prefix+'index.html',
              prefix+'trending-topics/index.html', prefix+'audio/'+audio['manifest']]
    for kind, count in [('stories', 6), ('videos', 2), ('podcasts', 2)]:
        items = [r['url'] for r in archive['stories'] if r['brief_date'] == day
                 and r['url'].startswith('/'+kind+'/')]
        require(len(items) == count, 'Wrong item count')
        for url in items:
            require(re.fullmatch('/'+kind+'/'+day+r'/[a-zA-Z0-9_-]+/', url), 'Unexpected item')
            routes.append(url[1:]+'index.html')
    require(len(set(routes)) == 16 and set(record['routes']) == set(routes) | {'window.json'},
            'Unexpected route set')
    files = {}
    for name in routes:
        data = read(ref, 'site/'+name)
        require(data and sha(data) == record['routes'][name], 'Reader digest mismatch')
        files[name] = data
    require(day.encode() in files['index.html'], 'Stale home')
    # Only the six finished editorial images. Never package review files or narration.
    require(len(images['images']) == 6, 'Expected six images')
    for row in images['images']:
        name = row['route']
        require(re.fullmatch('briefs/images/'+day+'/dab-edition-'+day+r'-m(01|02|10|11|12|14)\.png', name)
                and name not in files, 'Unexpected image')
        if 'delivery_url' in row:
            pin, item = images['staged_package_head'], row['story_id']
            require(re.fullmatch('[a-f0-9]{40}', pin) and re.fullmatch('[a-zA-Z0-9_-]+', item), 'Bad pin')
            source = 'external-image-packages/'+day+'/images/'+item+'.png'
            require(row['delivery_url'] == 'https://raw.githubusercontent.com/'+REPO+'/'+pin+'/'+source,
                    'Wrong image location')
            data = read(pin, source)
        else:
            data = read(ref, 'site/'+name)
        require(data.startswith(b'\x89PNG\r\n\x1a\n') and len(data) == row['bytes']
                and sha(data) == row['sha256'], 'Image mismatch')
        files[name] = data
    manifest = {'schema':'brief-reader-distribution-v1', 'edition':day, 'history':ref,
                'audio_release':tag, 'files':{p:sha(b) for p,b in files.items()}}
    files['READER.json'] = encode(manifest)
    files['README.txt'] = (
        'Daily AI Brief reader build '+day+'\nMount paths under /Daily-AI-Brief-Compiler/.\n'
        'Requires shared runtime and discovery files from site/ at history '+ref+
        ' and the original online media and permission services. No recordings included.\n'
        'Live edition: https://gttome.github.io/Daily-AI-Brief-Compiler/'+prefix+'\n').encode()
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w') as z:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, data)
    require(out.tell() <= LIMIT, 'Oversize distribution')
    return out.getvalue()


def gh(*args):
    return subprocess.check_output(['gh', 'release', *args, '--repo', REPO], timeout=35)


def view(tag):
    rid = int(gh('view', tag, '--json', 'apiUrl', '--jq', '.apiUrl').strip().rsplit(b'/',1)[1])
    return json.loads(subprocess.check_output(['gh','api','repos/'+REPO+'/releases/'+str(rid)],timeout=20))


def public_bytes(url):
    with urllib.request.urlopen(url, timeout=25) as response:
        require(response.status == 200 and response.url.startswith('https://'), 'Invalid readback')
        return response.read(LIMIT+1)


def distribute(record, data, target, previous=None):
    require(re.fullmatch('[0-9a-f]{40}', target), 'Invalid source revision')
    day = record['edition']
    digest = sha(data)
    tag = 'reader-'+day+'-'+digest[:20]
    name = 'Daily-AI-Brief-'+day+'.zip'
    url = BASE+tag+'/'+name
    receipt = {'schema':'brief-distribution-v1', 'edition':day, 'history':record['history'],
               'tag':tag, 'sha256':digest, 'bytes':len(data), 'url':url, 'verified':True}
    def inspect(state):
        require(state['tag_name'] == tag, 'Wrong tag')
        assets = state['assets']
        if assets:
            require(len(assets) == 1 and assets[0]['name'] == name and assets[0]['size'] == len(data),
                    'Conflicting assets')
            api = assets[0]
            require(api['digest'] == 'sha256:'+digest and api['state'] == 'uploaded', 'Digest conflict')
        return state['draft'], bool(assets)
    try:
        state = view(tag)
    except subprocess.CalledProcessError:
        if previous == receipt:
            raise
        # Creation is exclusive. A duplicate tag cannot authorize overwriting a release.
        gh('create',tag,'--draft','--prerelease','--target',target,'--title','Daily AI Brief reader '+day,
           '--notes','Reader build with six editorial images. Requires online services. SHA-256: '+digest)
        state = view(tag)
    draft, present = inspect(state)
    if not present:
        require(draft, 'Incomplete public release')
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/name
            path.write_bytes(data)
            gh('upload',tag,str(path))
        require(inspect(view(tag)) == (True, True), 'Draft verification failed')
    if draft:
        gh('edit',tag,'--draft=false','--prerelease','--latest=false')
        require(inspect(view(tag)) == (False, True), 'Release still pending')
    if previous != receipt or draft:
        require(public_bytes(url) == data, 'Anonymous download mismatch')
    return receipt


def main(target):
    require(os.environ.get('GITHUB_REPOSITORY') == REPO and os.environ.get('GITHUB_REF') == 'refs/heads/main'
            and os.environ.get('GITHUB_WORKFLOW') == 'daily-operations-report', 'Untrusted context')
    ref = git('rev-parse',HISTORY).decode().strip()
    record = json.loads(Path('daily/continuity-index/current.json').read_bytes())
    require(ref == record['history'], 'Wait for matching delivery record')
    cycle = datetime.date.fromisoformat(record['edition']) - datetime.timedelta(days=1)
    folder = Path('daily')/cycle.isoformat()
    def report(name):
        return json.loads((folder/(name+'.json')).read_bytes())
    aar = report('combined')
    require(aar['compiler_verified'] is True and aar['images_released'] is True
            and aar['edition_date'] == record['edition'] and report('delivery') == record,
            'Unconfirmed edition')
    data = make_package(record, lambda rev,p:git('cat-file','blob',rev+':'+p))
    path = folder/'distribution.json'
    previous = report('distribution') if path.exists() else None
    current = git('ls-remote','--exit-code','origin','refs/heads/shadow-pages-history').split()[0].decode()
    require(current == ref, 'History advanced')
    result = distribute(record,data,target,previous)
    if result != previous:
        with tempfile.NamedTemporaryFile(dir=folder, delete=False) as f:
            f.write(encode(result))
        os.replace(f.name,path)
    print('READER_DISTRIBUTION_VERIFIED', result['url'], result['sha256'])


if __name__ == '__main__':
    main(sys.argv[1])
