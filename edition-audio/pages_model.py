"""Keep the historical model URL alongside the verified, pinned worker."""
from pathlib import Path
import os
import subprocess
from model_assets import MODELS, digest, checked_file

HERE = Path(__file__).resolve().parent
PIN = '1c79a3ebee69546afe3c9f8b114b239affac05e7'
URL = f'https://raw.githubusercontent.com/gttome/Daily-AI-Brief-Compiler/{PIN}/site/reader-assets/heart-v1/model.onnx'
EXPECTED = MODELS['model.onnx'][1]

def worker():
    source = (HERE/'heart/worker.mjs').read_text()
    token = "new URL('model.onnx',base).href"
    loader = (HERE/'heart/model-loader.js').read_text()
    if source.count(token)!=1 or PIN not in loader or EXPECTED not in loader:
        raise ValueError('Unrecognized model loader')
    return (loader + source.replace(token, 'await verifiedHeartModel()')).encode()

def prepare(site, date, cache):
    if date < '2026-12-16' or os.environ.get('READER_PRESERVE_HISTORY') == '1' or os.environ.get('BRIEF_SITES')=='1':
        return
    root = site/'reader-assets/heart-v1'
    model, script = root/'model.onnx', root/'worker.mjs'
    if not script.exists():
        return
    if root.resolve()!=site.resolve()/'reader-assets/heart-v1' or script.is_symlink() or model.is_symlink():
        raise ValueError('Unexpected Heart staging path')
    data = worker()
    if not model.exists():
        raise ValueError('Historical model URL missing')
    if digest(model)!=EXPECTED:
        raise ValueError('Invalid historical model')
    if script.read_bytes()==data:
        return
    if script.read_bytes()!=(HERE/'heart/worker.mjs').read_bytes():
        raise ValueError('Unexpected historical model or worker')
    # Check the pinned release before changing staging. Reuse these bytes for rendering.
    checked_file(cache/'model.onnx', URL, EXPECTED)
    headers = subprocess.check_output(['curl','-fsSIL','--retry','2','--max-time','30',URL],text=True)
    if 'access-control-allow-origin: *' not in headers.lower():
        raise ValueError('Voice model unavailable to browser')
    tmp = script.with_suffix('.mjs.new')
    with tmp.open('xb') as out:
        out.write(data)
    tmp.replace(script)
    print('Verified pinned worker, preserved original model URL and bytes')

if __name__=='__main__':
    import sys
    prepare(Path(sys.argv[1]),sys.argv[2],Path(sys.argv[3]))
