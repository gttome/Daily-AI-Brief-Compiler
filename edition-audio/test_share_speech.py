"""Exercise the release storage path without network access or speech generation."""
from pathlib import Path
from tempfile import TemporaryDirectory
import gzip
import hashlib
import json
import os
import re
import ast


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def test_speech_sharing():
    stage = Path(__file__).with_name('stage.py')
    module = ast.parse(stage.read_text())
    fn = next(f for f in module.body if getattr(f, 'name', '') == 'share_speech_model')
    ns = dict(globals())
    exec(compile(ast.Module(body=[fn], type_ignores=[]), str(stage), 'exec'), ns)
    share = ns['share_speech_model']
    with TemporaryDirectory() as temp:
        site, work = Path(temp)/'site', Path(temp)/'work'
        asset = Path('reader-assets/abcdef0123456789')
        suffix = Path('commands/speech/en-015')
        copies = [site/'reader-assets'/h/suffix for h in ('ba11eda93c350c97','bd53da7906010e68','3801d16d9ef73124')]
        copies.append(work/asset/suffix)
        wire = gzip.compress(b'abc', mtime=0)
        for p in copies:
            p.mkdir(parents=True)
            (p.parent/'listener.js').write_text('new URL(row[1],inventory)')
            (p/'model.json').write_text(json.dumps([['name','a.bin',3]]))
            (p/'a.bin').write_bytes(wire)
        pins = {str(suffix/f.name):digest(f) for f in copies[0].iterdir()}
        (copies[0]/'a.bin').write_bytes(b'bad')
        assert share(site,work,asset,pins) == 0
        (copies[0]/'a.bin').write_bytes(wire)
        (copies[1]/'a.bin').write_bytes(b'bad')
        (copies[2].parent/'listener.js').write_text('old loader')
        assert share(site,work,asset,pins) == len(wire)
        assert (copies[1]/'a.bin').read_bytes() == b'bad'
        assert (copies[2]/'a.bin').is_file()
        (copies[1]/'a.bin').write_bytes(wire)
        assert share(site,work,asset,pins) == len(wire)
        assert share(site,work,asset,pins) == 0
        for p in (copies[1],copies[3]):
            rel = json.loads((p/'model.json').read_text())[0][1]
            assert ((site/p.relative_to(work) if p.is_relative_to(work) else p)/rel).resolve() == copies[0]/'a.bin'
            assert not (p/'a.bin').exists()
        assert (copies[0]/'a.bin').read_bytes() == wire


if __name__ == '__main__':
    test_speech_sharing()
