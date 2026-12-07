"""Make a six-track private edition outside the public checkout.

Usage: python pack.py PRIVATE_INPUT.json OWNER_KEY_FILE NEW_PACKAGE_DIRECTORY
Input: {"edition":"YYYY-MM-DD","tracks":[{"title":...,"url":...,
"permission":...,"text_file":...}, ...]}. Provide complete authorized texts
in edition order. Use an existing owner key, or generate one with --new-key.
Only the output directory belongs in edition-audio/private/packages/YYYY-MM-DD.
"""
import argparse
import base64
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

def encode(data):
    return base64.urlsafe_b64encode(data).decode().rstrip('=')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input', type=Path)
    parser.add_argument('key_file', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--new-key', action='store_true')
    args = parser.parse_args()
    os.umask(0o077)
    data = json.loads(args.input.read_text())
    date, tracks = data['edition'], data['tracks']
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', date) or len(tracks) != 6:
        raise ValueError('Expected a dated six-track edition')
    if len({row['url'] for row in tracks}) != 6:
        raise ValueError('Each track needs a different publisher URL')
    for row in tracks:
        if not all(row[k].strip() for k in ('title', 'permission', 'text_file')) or not row['url'].startswith('https://'):
            raise ValueError('Missing article information or permission')
    if args.output.exists():
        raise FileExistsError(args.output)
    if args.new_key:
        with args.key_file.open('x') as stream:
            stream.write(encode(os.urandom(32)) + '\n')
    code = args.key_file.read_text().strip()
    if not re.fullmatch(r'[A-Za-z0-9_-]{43}', code):
        raise ValueError('Expected a generated 256-bit owner key')
    salt = os.urandom(32)
    key = HKDF(algorithm=hashes.SHA256(), length=32, salt=salt,
               info=('brief-audio-v1/' + date).encode()).derive(base64.urlsafe_b64decode(code + '='))
    cipher = AESGCM(key)
    def seal(raw, label):
        iv = os.urandom(12)
        return iv + cipher.encrypt(iv, raw, (date + '/' + label).encode())
    manifest = dict(version=1, edition=date, salt=encode(salt), check=encode(seal(b'private audio', 'check')), tracks=[])
    with tempfile.TemporaryDirectory(dir=args.output.parent) as temp:
        work = Path(temp)
        package = work/'package'
        package.mkdir()
        for n, row in enumerate(tracks, 1):
            text = (args.input.parent/row['text_file']).read_text().strip()
            if not text:
                raise ValueError('Empty original article')
            # Only static filter arguments reach ffmpeg. Publisher text is read as data.
            (work/'article.txt').write_text(row['title'] + '.\n\n' + text)
            subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-f','lavfi','-i',
                            'flite=textfile=article.txt:voice=slt','-c:a','libmp3lame','-b:a','56k',
                            'article.mp3'], cwd=work, check=True)
            raw = (work/'article.mp3').read_bytes()
            encrypted = seal(raw, str(n))
            (package/f'{n}.bin').write_bytes(encrypted)
            manifest['tracks'].append(dict(title=row['title'], url=row['url'], size=len(encrypted)))
        (package/'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False)+'\n')
        package.rename(args.output)

if __name__ == '__main__':
    main()
