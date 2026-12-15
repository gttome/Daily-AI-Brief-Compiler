"""Stage the optional reader completely before installing it on the three edition routes."""
import argparse
import concurrent.futures
import hashlib
import json
import os
import re
import shutil
import tempfile
from pathlib import Path
from edition import HERE, read_edition
from stage_heart import stage_engine
from private_audio import render_private_audio
from model_assets import MODEL, MODELS, checked_file, digest

BASE='/Daily-AI-Brief-Compiler/'
BOOT='https://dec5-brief-listening-room.gtome.chatgpt.site/'
SCRIPTS=['commands/reader-commands.js','commands/speech/echo.js','commands/speech/listener.js',
         'commands/answers.js','commands/time-voice.js','on-demand.js','reader.js']


def share_speech_model(site, staging, asset, approved, new_only=False, staged_only=False):
    """Only consolidate exact, pinned model copies in the disposable Pages build."""
    root = Path('reader-assets')
    suffix = Path('commands/speech/en-015')
    # December 7 retains its original loader and every model file at its original URL.
    anchor = root/'ba11eda93c350c97'
    source = site/anchor/suffix
    original = source/'model.json'
    if not original.is_file() or digest(original) != approved.get(str(suffix/'model.json')):
        return 0
    rows = json.loads(original.read_text())
    if not rows or len({r[1] for r in rows}) != len(rows):
        return 0
    for _, name, size in rows:
        if not re.fullmatch(r'[a-zA-Z0-9_.-]+[.]bin', name):
            return 0
        # The inventory reports decoded sizes. SHA-256 pins the compressed wire bytes.
        f = source/name
        if not f.is_file() or f.is_symlink() or digest(f) != approved.get(str(suffix/name)):
            return 0
    saved = 0
    targets = {asset} if new_only or staged_only else {root/'bd53da7906010e68', root/'3801d16d9ef73124', asset}
    for runtime_path in sorted(targets):
        if staged_only and not (staging/runtime_path).is_dir():
            continue
        if new_only and ((site/runtime_path).exists() or not (staging/runtime_path).is_dir()):
            continue
        if runtime_path == anchor or runtime_path.parent != root:
            continue
        base = staging if (staging/runtime_path).is_dir() else site
        folder = base/runtime_path/suffix
        inventory = folder/'model.json'
        listener = folder.parent/'listener.js'
        if not inventory.is_file() or not listener.is_file() or inventory.is_symlink():
            continue
        if 'new URL(row[1],inventory)' not in listener.read_text() or inventory.read_bytes() != original.read_bytes():
            continue
        if any(not (folder/n).is_file() or (folder/n).is_symlink() or
               digest(folder/n) != approved[str(suffix/n)] for _, n, _ in rows):
            continue
        shared = [[label, os.path.relpath(anchor/suffix/n, runtime_path/suffix), size]
                  for label, n, size in rows]
        for (_, relative, _), (_, name, _) in zip(shared, rows, strict=True):
            if (site/runtime_path/suffix/relative).resolve() != (source/name).resolve():
                raise ValueError('Shared voice model path mismatch')
        inventory.write_text(json.dumps(shared))
        for _, name, size in rows:
            (folder/name).unlink()
            saved += (source/name).stat().st_size
    print('Verified duplicate speech model bytes removed from Pages staging:', saved, flush=True)
    return saved


def share_command_assets(site, staging, asset, approved, staged_only=False):
    """Consolidate identical command models on the disposable publication tree."""
    root = Path('reader-assets')
    anchor = root/'ba11eda93c350c97'
    # Keep each version's UI, recognition logic and recorded audio intact.
    groups = [
        ('commands/answers.js', ['commands/model.json', 'commands/tf.min.js'],
         ['commands/group1-shard1of2.bin', 'commands/group1-shard2of2.bin',
          'commands/tf.min.js', 'commands/model.json']),
        ('commands/speech/vosk.js', ['commands/speech/engine-worker.js'],
         ['commands/speech/engine-worker.js']),
        ('commands/time-voice.js', ['media/time-voice.'],
         ['media/time-voice.json', 'media/time-voice.mp3']),
    ]

    def verified(folder, paths):
        return all((folder/p).is_file() and not (folder/p).is_symlink()
                   and digest(folder/p) == approved.get(p) for p in paths)

    saved = 0
    for loader, refs, paths in groups:
        if not verified(site/anchor, paths):
            continue
        prior = [] if staged_only else [(site, p.relative_to(site)) for p in sorted((site/root).glob('*'))]
        for base, runtime_path in prior + [(staging, asset)]:
            folder = base/runtime_path
            script = folder/loader
            if (runtime_path == anchor or runtime_path.parent != root or
                    not re.fullmatch('[0-9a-f]{16}', runtime_path.name) or
                    folder.is_symlink() or script.is_symlink() or not script.is_file()):
                continue
            original = script.read_text()
            if not all(original.count("readerRuntime+'"+ref+"'") == 1 for ref in refs):
                continue
            if not verified(folder, paths):
                continue
            # Resolve from the runtime URL, never from the dated document.
            # Loading the shared TF model also resolves both shards beside it.
            prefix = os.path.relpath(anchor, runtime_path) + '/'
            if any((site/runtime_path/prefix/p).resolve() != (site/anchor/p).resolve() for p in paths):
                raise ValueError('Unsafe shared command asset path')
            updated = original
            for ref in refs:
                updated = updated.replace("readerRuntime+'"+ref+"'", "readerRuntime+'"+prefix+ref+"'")
            script.write_text(updated)
            for name in paths:
                saved += (folder/name).stat().st_size
                (folder/name).unlink()
    print('Pinned command asset copies removed:', saved, flush=True)
    return saved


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


def source_recording_results(items,versions,private_files=None):
    rows=[]
    for item,short,full in zip(items,versions['short']['chapters'],versions['full']['chapters'],strict=True):
        if not item.get('article'):
            continue
        if short['id']!=item['id'] or full['id']!=item['id'] or short['source']!=full['source']:
            raise ValueError('Short and Full have inconsistent source recordings')
        source=short['source']
        row={'story_id':item['id'],'publisher_url':item['source']['url']}
        if source.get('file'):
            row.update(state='recorded',file=source['file'])
            if private_files and item['id'] in private_files:row['private_recorded']=True
        elif private_files and item['id'] in private_files:
            row['state']='private_recorded'
        elif item['source'].get('passages'):
            row['state']='recording_incomplete'
        else:
            row['state']='no_approved_text'
        rows.append(row)
    if len(rows)!=6:
        raise ValueError('Expected six source recording results')
    return rows


def fit_archive(site, date, projected):
    """Compact older public narration only in the disposable Pages copy."""
    import subprocess
    if projected <= 970_000_000 or os.environ.get('READER_PRESERVE_HISTORY') == '1':
        return 0
    def probe(track):
        data = subprocess.check_output([
            'ffprobe','-v','error','-show_entries',
            'stream=codec_name,sample_rate,channels,bit_rate,duration_ts,time_base',
            '-of','json',str(track)])
        stream, = json.loads(data)['streams']
        return stream

    saved = 0
    for folder in sorted((site/'briefs').glob('*/audio')):
        day = folder.parent.name
        if not re.fullmatch(r'20[0-9]{2}-[0-9]{2}-[0-9]{2}', day) or day >= date:
            continue
        if folder.resolve() != site.resolve()/'briefs'/day/'audio':
            continue
        # Largest files first. Never touch sealed content, models or artwork.
        tracks = [p for p in folder.glob('*.mp3') if re.fullmatch('[0-9a-f]{24}[.]mp3', p.name)
                  and not p.is_symlink() and p.is_file() and p.stat().st_size >= 100000]
        for track in sorted(tracks, key=lambda p: (-p.stat().st_size, p.name)):
            if projected - saved <= 945_000_000:
                return saved
            old = probe(track)
            if (old.get('codec_name'), old.get('channels'), old.get('bit_rate')) != ('mp3', 1, '64000'):
                continue
            with tempfile.TemporaryDirectory(dir=folder) as tmp:
                out = Path(tmp)/track.name
                subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(track),
                                '-codec:a','libmp3lame','-b:a','48k',str(out)],check=True)
                new = probe(out)
                if (not old.get('duration_ts') or new.get('bit_rate') != '48000' or
                    any(new.get(k) != old[k] for k in ('duration_ts','time_base','sample_rate','channels','codec_name'))):
                    continue
                delta = track.stat().st_size - out.stat().st_size
                if delta > 0:
                    subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-i',str(out),
                                    '-f','null','-'],check=True)
                    os.replace(out, track)
                    saved += delta
    return saved


def stage(site,date,cache,sources):
    from narrate import build_audio
    routes=[Path('index.html'),Path('latest.html'),Path('briefs')/date/'index.html']
    dated_audio=routes[-1].parent/'audio'
    originals={r:(site/r).read_bytes() for r in routes}
    ranking=site/routes[-1].parent/'trending-topics/index.html'
    trend_page=ranking.read_bytes() if ranking.is_file() else None
    title,items=read_edition(originals[routes[-1]],date,sources,trend_page)
    for r in routes[:2]:
        other_title,other_items=read_edition(originals[r],date,sources,trend_page)
        if title!=other_title or other_items!=items:
            raise ValueError('homepage, latest and dated editions do not match')
    baseline=originals.copy()
    import phase_one
    plan=phase_one.load(sources.with_name('phase-one.json'), date, items) if sources else {}
    initial=title,items
    try:
        if plan:
            originals={r:phase_one.render(body.decode(),plan,site).encode() for r,body in originals.items()}
            title,items=read_edition(originals[routes[-1]],date,sources,trend_page)
            if any(read_edition(originals[r],date,sources,trend_page)!=(title,items) for r in routes[:2]):
                raise ValueError('inconsistent Phase One chapters')
            for story in (site/'stories'/date).glob('*/index.html'):
                if any(('data-feedback-story-id="'+key+'"') in story.read_text() for key in plan['stories']):
                    rel=story.relative_to(site)
                    baseline[rel]=story.read_bytes()
                    originals[rel]=phase_one.render(story.read_text(),plan,site).encode()
                    routes.append(rel)
            if len(routes)!=9:
                print('::warning::Check Phase One permanent routes',len(routes)-3)
    except (OSError, ValueError, KeyError, IndexError, TypeError) as exc:
        print('::warning::Using baseline reader for',date,type(exc).__name__)
        routes=routes[:3]
        originals={r:baseline[r] for r in routes}
        title,items=initial
        plan={}
    practice=None
    if date >= '2026-12-08':
        from practice import load_practice
        practice=load_practice(sources.with_name('in-practice.json'),date,[c for c in items if c.get('article')])
    for name,(remote,checksum) in MODELS.items():
        checked_file(cache/name,MODEL+remote,checksum)
    with tempfile.TemporaryDirectory(dir=site.parent) as tmp:
        work=Path(tmp)
        heart=Path('reader-assets/heart-v1')
        if not (site/heart/'worker.mjs').is_file():
            stage_engine(work,cache)
        asset=runtime(work,site,cache/'static')
        # A targeted repair may add assets only. Never consolidate files used by older editions.
        shared_bytes=share_speech_model(site,work,asset,json.loads((HERE/'runtime-assets.json').read_text()),
                                       new_only=os.environ.get('READER_PRESERVE_HISTORY') == '1', staged_only=True)
        if date >= '2026-12-14' and os.environ.get('READER_PRESERVE_HISTORY') != '1':
            shared_bytes += share_command_assets(site, work, asset, json.loads((HERE/'runtime-assets.json').read_text()), staged_only=True)
        dest=work/dated_audio
        dest.mkdir(parents=True)
        args=(title,items,dest,BASE+str(dated_audio)+'/',cache,cache/'pcm',practice)
        private_files={}
        package=None
        if date >= '2026-12-08':
            from private_edition import encrypt_edition
            with tempfile.TemporaryDirectory() as private_dir:
                versions,private_files=build_audio(*args,private_dir=Path(private_dir))
                package=work/'sealed'
                recipient=json.loads((HERE/'private/recipient.json').read_text())
                encrypt_edition(package,date,items,private_files,recipient)
        else:
            versions=build_audio(*args)
        prefix=BASE+str(asset)+'/'
        data={'date':date,'versions':versions}
        podcasts={}
        if date >= '2026-12-10':
            from podcasts import render_podcasts
            handoff=sources.with_name('podcasts.json')
            if date=='2026-12-10' and not handoff.exists():
                handoff=HERE/'podcasts'/date/'podcasts.json'
            from transitions import render_transitions
            render_transitions(versions['short']['chapters'],dest/'podcasts/transitions',cache)
            data['choicePrompts'],podcasts=render_podcasts(handoff,date,versions,dest,BASE+str(dated_audio)+'/',cache)
        phase_one.bind(versions,plan,dest,BASE+str(dated_audio)+'/')
        catalog='const readerRuntime='+json.dumps(prefix)+';\nconst readerEdition='+json.dumps(data,ensure_ascii=True,separators=(',',':'))+';\n'
        name='edition-'+hashlib.sha256(catalog.encode()).hexdigest()[:16]+'.js'
        (dest/name).write_text(catalog)
        recordings=source_recording_results(items,versions,private_files)
        receipt=dict(date=date,chapters=len(items),source_recordings=sum(r['state']=='recorded' for r in recordings),
                     requested_source_recordings=sum(r['state']!='no_approved_text' for r in recordings),
                     article_recordings=recordings,versions=['short','full'],manifest=name)
        if plan:
            page=originals[routes[2]].decode()
            previews=[c['source'][k].get('preview',{}) for c in versions['short']['chapters']
                      if c.get('article') for k in ('podcast','deepDive') if k in c['source']]
            receipt['phase_one']=dict(leads=page.count('<summary>How it works</summary>'),
                tasks=page.count('<strong>Your output</strong>'),closing=page.count('id="p1-close"'),
                timed=sum(bool(m.get('durationSeconds')) for m in previews),stories=len(routes)-3)
            print('Phase One coverage',receipt['phase_one'])
        if podcasts:
            receipt['podcasts']=[dict(story_id=k,file=v['file'],duration=v['duration']) for k,v in podcasts.items()]
        if package is not None:
            receipt['private_source_recordings']=len(private_files)
        if practice:
            receipt['in_practice']=[dict(story_id=c['id'],publisher_url=c['source']['url'],
                                         file=c['source']['deepDive']['file'],duration=c['source']['deepDive']['duration'])
                                    for c in versions['short']['chapters'] if c.get('article')]
        # The published GitHub Pages site has a 1 GB limit. Preserve capacity for today's images.
        urls=[item['source']['url'] for item in items if item.get('article')]
        for r in routes:
            target=work/'html'/r
            target.parent.mkdir(parents=True,exist_ok=True)
            if r.parts[0]=='stories':
                target.write_bytes(originals[r])
                continue
            page=decorate(originals[r].decode(),r==routes[0],prefix,BASE+str(dated_audio)+'/'+name)
            page,private_assets=render_private_audio(page,date,site,urls,package)
            if private_files:
                receipt['private_audio_assets']=sorted(private_assets)
            for route,content in private_assets.items():
                file=work/route
                if not file.exists():
                    file.parent.mkdir(parents=True,exist_ok=True)
                    file.write_bytes(content)
            target.write_text(page)
        existing=sum(p.stat().st_size for p in site.rglob('*') if p.is_file())
        additional=sum(p.stat().st_size for p in work.rglob('*') if p.is_file() and package not in p.parents and not (site/p.relative_to(work)).exists())
        if date == '2026-12-15' and existing+additional > 970_000_000:
            receipt['archive_bytes_saved'] = fit_archive(site, date, existing+additional)
            existing = sum(p.stat().st_size for p in site.rglob('*') if p.is_file())
        receipt['shared_speech_bytes']=shared_bytes
        print('Pages bytes, existing and additional:',existing,additional,flush=True)
        deferred=0
        if (date >= '2026-12-16' and os.environ.get('BRIEF_RELEASE_PENDING')=='1'
                and os.environ.get('READER_PRESERVE_HISTORY')!='1' and not (site/dated_audio).exists()):
            from release_audio import plan as release_plan
            deferred=sum(r['bytes'] for r in release_plan(dest,date,data)['assets'])
        if existing+additional-deferred > 970_000_000 and not (date >= '2026-12-16' and os.environ.get('BRIEF_SITES')=='1'):
            raise ValueError('reader would exceed the Pages publication budget')
        receipt['projected_site_bytes']=existing+additional
        (dest/'readiness.json').write_text(json.dumps(receipt,indent=2)+'\n')
        # Assets and validated catalog are in place before any link to them becomes visible.
        for folder in (heart,asset,dated_audio):
            if (work/folder).exists():
                shutil.copytree(work/folder,site/folder,dirs_exist_ok=True)
        installed=[]
        try:
            for r in routes:
                os.replace(work/'html'/r,site/r)
                installed.append(r)
        except BaseException:
            for r in installed:
                (site/r).write_bytes(baseline[r])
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
