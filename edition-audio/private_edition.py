"""Encrypt completed, publisher-bound source MP3s before assembling Pages."""
import base64
import json
import os

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF


def encoded(data):
    return base64.urlsafe_b64encode(data).decode().rstrip('=')


def encrypt_edition(folder, date, items, recordings, recipient):
    if not recordings:
        return
    curve = ec.SECP256R1()
    x, y = (int.from_bytes(base64.urlsafe_b64decode(recipient[k]+'='), 'big') for k in ('x','y'))
    owner = ec.EllipticCurvePublicNumbers(x,y,curve).public_key()
    sender = ec.generate_private_key(curve)
    shared = sender.exchange(ec.ECDH(),owner)
    salt = os.urandom(32)
    cipher = AESGCM(HKDF(algorithm=hashes.SHA256(),length=32,salt=salt,
                         info=('brief-audio-v1/'+date).encode()).derive(shared))
    def seal(data, label):
        nonce = os.urandom(12)
        return nonce + cipher.encrypt(nonce,data,(date+'/'+label).encode())
    ephemeral = sender.public_key().public_bytes(serialization.Encoding.X962,serialization.PublicFormat.UncompressedPoint)
    rows = []
    folder.mkdir()
    for item in items:
        if not item.get('article'):
            continue
        row = {'url':item['source']['url'], 'title':item['title'], 'size':0}
        file = recordings.get(item['id'])
        if file:
            index = str(item['article'])
            encrypted = seal(file.read_bytes(),index)
            (folder/(index+'.bin')).write_bytes(encrypted)
            row['size'] = len(encrypted)
        rows.append(row)
    catalog = dict(version=2,edition=date,tracks=rows,recipient=recipient,sender=encoded(ephemeral),
                   salt=encoded(salt),check=encoded(seal(b'private audio','check')))
    (folder/'manifest.json').write_text(json.dumps(catalog)+'\n')
