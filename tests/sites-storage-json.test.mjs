import { test } from 'node:test';
import { execFileSync } from 'node:child_process';

test('Sites storage writes parseable JSON and reads the preceding edition', () => {
  execFileSync('python3', ['-I', '-c', String.raw`
import json, os, sys, tempfile
from pathlib import Path

sys.path.insert(0, str(Path.cwd() / 'continuity'))
import storage_status as storage

with tempfile.TemporaryDirectory() as scratch:
    os.chdir(scratch)
    storage.git = lambda *args: ''
    storage.read = lambda ref, path: dict(edition=day, history='a'*40, stage='archive')
    storage.run = lambda *args: str(size)
    for day, size, delta in [('2026-12-15', 1702096, 0), ('2026-12-16', 1702101, 5), ('2026-12-17', 1702103, 2)]:
        storage.report()
        raw = Path('daily', day, 'storage-sites.json').read_bytes()
        report = json.loads(raw)
        assert raw.endswith(b'\n')
        assert report['edition'] == day
        assert report['github_delta_kib'] == delta

    # An existing summary may survive a refresh, never a change of selector.
    day = '2026-12-25'
    dest = Path('daily', day, 'storage-sites.json')
    dest.parent.mkdir()
    live = dict(edition=day, stage='final', history='a'*40, sequence=22, media='c'*64)
    proof = dict(stage='final', history=live['history'], sequence=22, selector_commit='b'*40,
                 entries={'data/media.json':live['media']})
    archive = dict(history=live['history'], selector_sequence=22, owner_only=True,
                   offline_verify_only='PASS', missed_verified_versions=0, result='VERIFIED')
    rec = dict(edition_date=day, sites_final_live_verification=proof, monitor_final=dict(archive=archive))
    Path('recovery').mkdir()
    receipt = Path('recovery', day+'.json')
    receipt.write_text(json.dumps(rec))
    old = dict(live, drive_archive=archive, drive_verification='prior readback', provider_capacity=42)
    storage.git = lambda *args: 'b'*40 if args[0]=='rev-parse' else ''
    storage.read = lambda ref,path: live if path=='active.json' else {}
    def refresh():
        dest.write_text(json.dumps(old))
        storage.report()
        return json.loads(dest.read_bytes())
    out = refresh()
    assert out['drive_archive'] == archive and out['drive_verification']=='prior readback'
    assert out['provider_capacity'] is None and out['github_kib']==size
    for key, value in [('stage','staged'),('sequence',23),('history','d'*40),('media','e'*64)]:
        original=live[key]
        live[key]=value
        assert 'drive_archive' not in refresh()
        live[key]=original
    storage.git = lambda *args: 'd'*40 if args[0]=='rev-parse' else ''
    assert 'drive_archive' not in refresh()
    storage.git = lambda *args: 'b'*40 if args[0]=='rev-parse' else ''
    for key, value in [('owner_only',False),('offline_verify_only','UNKNOWN'),('missed_verified_versions',1)]:
        original=archive[key]
        archive[key]=value
        receipt.write_text(json.dumps(rec))
        assert 'drive_archive' not in refresh()
        archive[key]=original
    receipt.unlink()
    assert 'drive_archive' not in refresh()
`]);
});
