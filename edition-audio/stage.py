"""Stage the optional reader completely before installing it on the three edition routes."""
import argparse
import concurrent.futures
import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from edition import HERE, read_edition

BASE='/Daily-AI-Brief-Compiler/'
BOOT='https://dec5-brief-listening-room.gtome.chatgpt.site/'
MODEL='https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/'
MODELS={
    'model.onnx':('kokoro-v1.0.int8.onnx','6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb'),
    'voices.bin':('voices-v1.0.bin','bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d'),
}
SCRIPTS=['commands/reader-commands.js','commands/speech/echo.js','commands/speech/listener.js',
         'commands/answers.js','commands/time-voice.js','reader.js']


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def checked_file(path, url, expected):
    if path.exists() and digest(path)==expected:
        return
    path.parent.mkdir(parents=True,exist_ok=True)
    partial=path.with_suffix(path.suffix+'.partial')
    subprocess.run(['curl','--fail','--silent','--show-error','--location','--retry','2','--max-time','150',url,'-o',str(partial)],check=True)
    if digest(partial)!=expected:
        raise ValueError('wrong bytes from '+url)
    partial.replace(path)


def runtime(staging, site, cache):
    approved=json.loads((HERE/'runtime-assets.json').read_text())
    hashes={str(p.relative_to(HERE/'player')):digest(p) for p in sorted((HERE/'player').rglob('*')) if p.is_file()}
    fingerprint=hashlib.sha256(json.dumps({**approved,**hashes},sort_keys=True).encode()).hexdigest()[:16]
    path=Path('reader-assets')/fingerprint
    old=site/path
    if old.is_dir() and all((old/name).is_file() and digest(old/name)==value for name,value in {**approved,**hashes}.items()):
        return path
    folder=staging/path
    shutil.copytree(HERE/'player',folder)
    def download(row):
        name,checksum=row
        # Reuse verified bytes from earlier releases even when a UI change changes the runtime hash.
        candidate=next((prior/name for prior in sorted((site/'reader-assets').glob('*'))
                        if (prior/name).is_file() and digest(prior/name)==checksum), None)
        if candidate is None:
            candidate=cache/name
            checked_file(candidate, BOOT+name, checksum)
        target=folder/name
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(candidate,target)
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(download,approved.items()))
    return path


def decorate(page,home,asset,manifest):
    marker='<section class="edition-overview"'
    if page.count(marker)!=1 or 'id="reader-shell"' in page:
        raise ValueError('unexpected edition markup')
    ui=(HERE/'player/controls.html').read_text()
    if home:
        ui=ui.replace('id="reader-shell"', 'id="reader-shell" data-reader-home',1)
    page=page.replace(marker,ui+'\n'+marker,1)
    includes=[f'<link rel="stylesheet" href="{asset}reader.css">',f'<script defer src="{manifest}"></script>']
    includes.extend(f'<script defer src="{asset}{s}"></script>' for s in SCRIPTS)
    if page.count('</head>') != 1:
        raise ValueError('missing HTML head')
    return page.replace('</head>','\n'.join(includes)+'\n</head>')


def stage(site,date,cache,sources):
    from narrate import build_audio
    routes=[Path('index.html'),Path('latest.html'),Path('briefs')/date/'index.html']
    dated_audio=routes[-1].parent/'audio'
    originals={r:(site/r).read_bytes() for r in routes}
    title,items=read_edition(originals[routes[-1]],date,sources)
    for r in routes[:2]:
        other_title,other_items=read_edition(originals[r],date,sources)
        if title!=other_title or other_items!=items:
            raise ValueError('homepage, latest and dated editions do not match')
    for name,(remote,checksum) in MODELS.items():
        checked_file(cache/name,MODEL+remote,checksum)
    with tempfile.TemporaryDirectory(dir=site.parent) as tmp:
        work=Path(tmp)
        asset=runtime(work,site,cache/'static')
        dest=work/dated_audio
        dest.mkdir(parents=True)
        versions=build_audio(title,items,dest,BASE+str(dated_audio)+'/',cache,cache/'pcm')
        prefix=BASE+str(asset)+'/'
        data={'date':date,'versions':versions}
        catalog='const readerRuntime='+json.dumps(prefix)+';\nconst readerEdition='+json.dumps(data,ensure_ascii=True,separators=(',',':'))+';\n'
        name='edition-'+hashlib.sha256(catalog.encode()).hexdigest()[:16]+'.js'
        (dest/name).write_text(catalog)
        source_count=sum(bool(c.get('source',{}).get('file')) for c in versions['short']['chapters'])
        receipt=dict(date=date,chapters=len(items),source_recordings=source_count,requested_source_recordings=sum(bool(c.get('source',{}).get('passages')) for c in items),versions=['short','full'],manifest=name)
        # The published GitHub Pages site has a 1 GB limit. Preserve capacity for today's images.
        existing=sum(p.stat().st_size for p in site.rglob('*') if p.is_file())
        additional=sum(p.stat().st_size for p in work.rglob('*') if p.is_file() and not (site/p.relative_to(work)).exists())
        if existing+additional > 970_000_000:
            raise ValueError('reader would exceed the Pages publication budget')
        receipt['projected_site_bytes']=existing+additional
        (dest/'readiness.json').write_text(json.dumps(receipt,indent=2)+'\n')
        for r in routes:
            target=work/'html'/r
            target.parent.mkdir(parents=True,exist_ok=True)
            target.write_text(decorate(originals[r].decode(),r==routes[0],prefix,BASE+str(dated_audio)+'/'+name))
        # Assets and validated catalog are in place before any link to them becomes visible.
        for folder in (asset,dated_audio):
            if (work/folder).exists():
                shutil.copytree(work/folder,site/folder,dirs_exist_ok=True)
        installed=[]
        try:
            for r in routes:
                os.replace(work/'html'/r,site/r)
                installed.append(r)
        except BaseException:
            for r in installed:
                (site/r).write_bytes(originals[r])
            raise
        print(json.dumps(receipt))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('site',type=Path)
    parser.add_argument('date')
    parser.add_argument('cache',type=Path)
    parser.add_argument('sources',type=Path)
    args=parser.parse_args()
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}',args.date):
        parser.error('expected ISO edition date')
    stage(args.site,args.date,args.cache,args.sources)
