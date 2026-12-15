"""Exercise the exact helper without importing the narration environment."""
import ast
import hashlib
import os
import re
import tempfile
import unittest
from pathlib import Path

source = Path(__file__).resolve().parents[1]/'edition-audio/stage.py'
tree = ast.parse(source.read_text())
helper = next(x for x in tree.body if getattr(x, 'name', None) == 'share_command_assets')
def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

exec(compile(ast.Module(body=[helper], type_ignores=[]), str(source), 'exec'))


class SharedCommands(unittest.TestCase):
    def test_verified_paths_only(self):
        with tempfile.TemporaryDirectory() as d:
            site, work = Path(d)/'site', Path(d)/'work'
            anchor = Path('reader-assets/ba11eda93c350c97')
            other = Path('reader-assets/1111111111111111')
            current = Path('reader-assets/2222222222222222')
            scripts = {'commands/speech/vosk.js': "new Worker(readerRuntime+'commands/speech/engine-worker.js')",
                       'commands/answers.js': "readerRuntime+'commands/model.json';readerRuntime+'commands/tf.min.js'",
                       'commands/time-voice.js': "readerRuntime+'media/time-voice.'+extension"}
            assets = ['commands/model.json', 'commands/tf.min.js', 'commands/group1-shard1of2.bin',
                      'commands/group1-shard2of2.bin', 'commands/speech/engine-worker.js',
                      'media/time-voice.mp3', 'media/time-voice.json']
            for folder in [site/anchor, site/other, work/current]:
                for name in assets + list(scripts):
                    (folder/name).parent.mkdir(parents=True, exist_ok=True)
                    (folder/name).write_text(scripts.get(name, name))
            approved = {p:digest(site/anchor/p) for p in assets}
            (site/other/assets[2]).write_text('different')
            self.assertGreater(share_command_assets(site, work, current, approved, staged_only=True), 0)
            self.assertTrue(all((site/other/p).exists() for p in assets))
            self.assertEqual((site/other/'commands/speech/vosk.js').read_text(), scripts['commands/speech/vosk.js'])
            self.assertGreater(share_command_assets(site, work, current, approved), 0)
            self.assertFalse((site/other/assets[4]).exists())
            self.assertIn("../ba11eda93c350c97/", (site/other/"commands/speech/vosk.js").read_text())
            self.assertEqual((site/other/assets[2]).read_text(), 'different')
            self.assertTrue(all((site/other/p).exists() for p in assets[:4]))
            self.assertTrue(all((site/anchor/p).exists() for p in assets))
            self.assertTrue(all(not (work/current/p).exists() for p in assets))
            for script in scripts:
                for reference in re.findall(r"readerRuntime\+'([^']+)'", (work/current/script).read_text()):
                    if reference.endswith('.'):
                        reference += 'mp3'
                    self.assertTrue((site/current/reference).resolve().is_file())
            self.assertEqual(share_command_assets(site, work, current, approved), 0)


if __name__ == '__main__':
    unittest.main()
