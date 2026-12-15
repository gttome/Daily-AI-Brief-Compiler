"""Configure the disposable publisher checkout only. Never edit history or sealed inputs."""
from pathlib import Path
import os, sys, datetime
OLD='gttome.github.io'
NEW='brief-continuity.gtome.chatgpt.site'

def configure():
    # These jobs commit only the independent history and sealed receipt worktrees.
    for folder in ('scripts','compiler','edition-audio','assets'):
        for p in Path(folder).rglob('*'):
            if p.is_symlink() or p.suffix not in ('.mjs','.cjs','.js','.py','.sh','.html') or 'node_modules' in p.parts:
                continue
            if p.name=='assert-published-image-continuity.mjs':
                # Prior jobs contain the original permanent URLs, never rewrite the validator.
                continue
            s=p.read_text()
            t=s.replace(OLD,NEW).replace(OLD.replace('.',r'\.'),NEW.replace('.',r'\.'))
            if p.name in ('verify-live.mjs','verify-reader-live-readback.mjs','verify-publication-preservation.mjs','verify-external-image-live.mjs','audit-oct8-live.mjs'):
                t=t.replace("headers:{'Cache-Control':'no-cache'", "headers:{'X-Brief-Source':'1','Cache-Control':'no-cache'").replace("headers:{'cache-control':'no-cache'", "headers:{'X-Brief-Source':'1','cache-control':'no-cache'")
            if p.name=='verify-external-image-postrelease.mjs':
                t=t.replace('fetchImpl(p.url)',"fetchImpl(p.url,{headers:{'X-Brief-Source':'1'}})")
            if s!=t:
                p.write_text(t)
                print('Production origin',p)

def rendered(root, day):
    if datetime.date.fromisoformat(day).isoformat()!=day or day<'2026-12-16':
        raise ValueError('frozen edition')
    # Calendar and feed controls contain literal URLs outside the generated HTML.
    # Preserve calendar identifiers, CRLF and the original archived files.
    for name in ('assets/js/rss-help.js','assets/js/calendar-reminder.js','calendar.ics'):
        target=root/name
        if target.is_file() and not target.is_symlink():
            data=target.read_bytes()
            updated=data.replace((OLD+'/Daily-AI-Brief-Compiler/').encode(),(NEW+'/Daily-AI-Brief-Compiler/').encode())
            if updated!=data:
                target.write_bytes(updated)
    for p in root.rglob('*'):
        if not p.is_file() or p.suffix not in ('.html','.xml','.md','.json','.ics') or p.is_symlink():
            continue
        route=p.relative_to(root)
        if (day not in route.parts and str(route) not in ['index.html','latest.html','latest.md','daily-feed.xml','feed.xml','feed.json','subscribe/index.html','sources/index.html','briefs-archive/index.html','data/archive-index.json']):
            continue
        if 'audio' in route.parts or 'image-jobs' in route.parts:
            continue
        s=p.read_text()
        t=s.replace('https://'+OLD+'/Daily-AI-Brief-Compiler/','https://'+NEW+'/Daily-AI-Brief-Compiler/')
        if s!=t:
            p.write_text(t)

if __name__=='__main__':
    if os.environ.get('BRIEF_SITES')!='1' or os.environ.get('GITHUB_REF')!='refs/heads/main':
        raise RuntimeError('protected checkout required')
    if len(sys.argv)==1:
        configure()
    else:
        rendered(Path(sys.argv[1]),sys.argv[2])
