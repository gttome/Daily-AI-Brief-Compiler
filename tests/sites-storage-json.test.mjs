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
`]);
});
