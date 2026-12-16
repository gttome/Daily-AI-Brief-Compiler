"""Build private pre-deployment candidates without touching either live upload."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import sys
import tempfile
import zipfile

ORIGIN = 'https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/'
ROOT = 'https://gttome.github.io/Daily-AI-Brief-Compiler/'
ENTRY = ('index.html','latest.html','briefs-archive/index.html')
FEEDS = ('feed.json','feed.xml','daily-feed.xml','latest.md','data/archive-index.json')


def check(ok, message):
    if not ok:
        raise ValueError(message)


def blob(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()


def bridge(name):
    suffix = 'briefs-archive/' if name.startswith('briefs-archive/') else ''
    url = ORIGIN + suffix
    fallback = ROOT + 'briefs/2026-12-15/'
    # Only trusted literal destinations. Keep fragments used for reading positions.
    return (f'<!doctype html><html lang="en"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>Daily Generative AI Brief</title><main>'
            f'<h1>Daily Generative AI Brief</h1><a href="{url}">Continue to the reader</a>'
            f'<p><a href="{fallback}">Read the December 15 backup edition</a></p></main>'
            f'<script>const target=new URL("{url}");target.search=location.search;'
            'target.hash=location.hash;location.replace(target.href)</script></html>').encode()


def stage(root, base, day, destination, discovery=None):
    check(datetime.date.fromisoformat(day).isoformat()==day,'Invalid day')
    root=root.resolve()
    check(not destination.exists() and not destination.resolve().is_relative_to(root),'Unsafe output')
    check(day.encode() in (root/'index.html').read_bytes(),'Stale homepage')
    required=set(ENTRY+FEEDS) | {f'briefs/{day}/index.html',f'briefs/{day}/trending-topics/index.html',
                                f'briefs/{day}/audio/readiness.json'}
    paths={}
    for p in root.rglob('*'):
        check(not p.is_symlink(),'Unexpected link')
        if p.is_dir():
            continue
        check(p.is_file(),'Unexpected file type')
        paths[p.relative_to(root).as_posix()]=p
    check(set(base)<=paths.keys() and required<=paths.keys(),'Missing historical or release path')
    bounded,stats=discovery(lambda n:paths[n].read_bytes(),day) if discovery else ({},None)
    budget=sum(row[1] for row in base.values())
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        output=Path(tmp)/'candidate'
        legacy=output/'pages'
        legacy.mkdir(parents=True)
        # The overlay contains every difference against the fixed tree, including
        # shared assets. It stays private on the runner and is never served as ZIP.
        overlay=output/'changes.zip'
        hashes={}
        size=0
        with zipfile.ZipFile(overlay,'x') as z:
            for name,p in sorted(paths.items()):
                data=p.read_bytes()
                row=base.get(name)
                same=row==(blob(data),len(data))
                if not same or name in ENTRY or name in bounded:
                    z.writestr(name,data)
                    hashes[name]=hashlib.sha256(data).hexdigest()
                if row is None:
                    continue
                dest=legacy/name
                dest.parent.mkdir(parents=True,exist_ok=True)
                if name in ENTRY:
                    dest.write_bytes(bridge(name))
                elif name in bounded:
                    dest.write_bytes(bounded[name])
                elif name in FEEDS or not same:
                    check(name in FEEDS or name.split('/')[0] not in
                          {'briefs','stories','videos','podcasts','reader-assets'},'Historical drift')
                    # Keep active XML/JSON subscriptions and shared views current.
                    dest.write_bytes(data)
                else:
                    os.link(p,dest)
                size+=dest.stat().st_size
        with zipfile.ZipFile(overlay) as z:
            check(set(z.namelist())==hashes.keys(),'Overlay inventory')
            for name,digest in hashes.items():
                check(hashlib.sha256(z.read(name)).hexdigest()==digest,'Readback mismatch')
        result=dict(edition=day,discovery=stats,publication_authority=False,legacy_paths=len(base),
                    candidate_bytes=size,baseline_bytes=budget,within_cap=size<=budget,
                    staged_files=len(hashes),overlay_bytes=overlay.stat().st_size,
                    overlay_sha256=hashlib.file_digest(overlay.open('rb'),'sha256').hexdigest())
        (output/'receipt.json').write_text(json.dumps(result,sort_keys=True)+'\n')
        os.rename(output,destination)
    return result


def complete_history(root, paths, required, base, prior):
    # The compiler copies selected history directories. Keep omitted routes from
    # the verified previous reader, never substituting for this edition's work.
    check(not required-paths, 'Missing release paths: '+repr(sorted(required-paths)))
    missing = sorted(base.keys()-paths)
    for name in missing:
        expected, size = base[name]
        source = prior/name
        check(source.resolve().is_relative_to(prior.resolve()) and not source.is_symlink()
              and source.is_file(), 'Missing history source: '+name)
        data = source.read_bytes()
        check(len(data)==size and blob(data)==expected, 'History digest mismatch: '+name)
        target = root/name
        target.parent.mkdir(parents=True, exist_ok=True)
        with target.open('xb') as out:
            out.write(data)
        check(blob(target.read_bytes())==expected, 'History readback failed: '+name)
        paths.add(name)
    if missing:
        print('Restored pinned historical routes', len(missing), missing[:20])
    check(required<=paths and set(base)<=paths,'Incomplete reader')


if __name__=='__main__':
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    from split_delivery import legacy
    from discovery_window import render
    site,date,output=sys.argv[1:]
    if os.environ.get('BRIEF_SITES')=='1':
        # No legacy bridge, discovery window or Pages artifact is built in production.
        root=Path(site)
        check(datetime.date.fromisoformat(date).isoformat()==date and date>='2026-12-16','Historical release')
        check(date.encode() in (root/'index.html').read_bytes(),'Stale homepage')
        paths=set()
        for p in root.rglob('*'):
            check(not p.is_symlink(),'Unexpected link')
            if not p.is_dir():
                check(p.is_file() and p.stat().st_size<100000000,'Unsupported public object')
                paths.add(p.relative_to(root).as_posix())
        required=set(ENTRY+FEEDS) | {f'briefs/{date}/index.html',f'briefs/{date}/trending-topics/index.html',
                                   f'briefs/{date}/audio/readiness.json'}
        complete_history(root, paths, required, legacy(), Path('history/site'))
        out=Path(output)
        out.mkdir(parents=True)
        (out/'receipt.json').write_text(json.dumps(dict(date=date,files=len(paths),origin=ORIGIN)))
        sys.exit(0)
    receipt=stage(Path(site),legacy(),date,Path(output),render)
    print('DELIVERY_REHEARSAL',json.dumps(receipt,sort_keys=True))
    check(receipt['within_cap'],'Candidate exceeds fixed size. Preserve current routing.')
