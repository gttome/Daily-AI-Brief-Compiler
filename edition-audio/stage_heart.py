"""Assemble the public inference engine. No publisher text or article audio is an input."""
import argparse
import json
import shutil
import struct
import tarfile
import zipfile
from pathlib import Path
from model_assets import MODEL, MODELS, checked_file, digest

HERE = Path(__file__).resolve().parent

def stage_engine(site, cache):
    dst = site / 'reader-assets/heart-v1'
    dst.mkdir(parents=True, exist_ok=True)
    assets = HERE / 'heart'
    for name, (remote, expected) in MODELS.items():
        checked_file(cache / name, MODEL + remote, expected)
    shutil.copyfile(cache / 'model.onnx', dst / 'model.onnx')
    with zipfile.ZipFile(cache / 'voices.bin') as archive:
        data = archive.read('af_heart.npy')
    if data[:8] != b'\x93NUMPY\x01\x00':
        raise ValueError('Unexpected voice format')
    (dst / 'heart.bin').write_bytes(data[10 + struct.unpack_from('<H', data, 8)[0]:])
    if digest(dst / 'heart.bin') != 'd583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b':
        raise ValueError('Unexpected af_heart voice data')
    lock = json.loads((assets/'distributions.json').read_text())
    for name, item in lock.items():
        checked_file(cache / name, item['url'], item['sha256'])
        if name.endswith('.txt'):
            shutil.copyfile(cache / name, dst / name)
    ort = ['ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']
    for package, members in [('ort', {name:'package/dist/'+name for name in ort}),
                             ('phones', {'phonemizer.mjs':'package/dist/phonemizer.js','Apache-2.0.txt':'package/LICENSE'})]:
        with tarfile.open(cache/package) as archive:
            for name, member in members.items():
                with archive.extractfile(member) as source, (dst/name).open('wb') as out:
                    shutil.copyfileobj(source,out)
    for name in ['worker.mjs', 'pronunciation.json', 'vocab.json', 'NOTICE.txt']:
        shutil.copyfile(assets/name,dst/name)

if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('site',type=Path)
    parser.add_argument('cache',type=Path)
    args=parser.parse_args()
    stage_engine(args.site,args.cache)
