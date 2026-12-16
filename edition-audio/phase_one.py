"""Optional dated enhancements. Keep prior editions byte-identical without a handoff."""
import hashlib
import json
import re
import subprocess
from html import escape
from pathlib import Path
from urllib.parse import urlsplit, parse_qs


BOOKS = {'https://leanpub.com/'+slug for slug in (
    'GenAILearn','genaipromptingguide','genaipro','reliablegenerativeai','reliable-context-engineering')}
FEATURES = {'leads','audio','figures','learning'}
STYLE = """<style id="phase-one-style">
.p1{font:1rem/1.55 system-ui;color:#123d38;background:#edf7f4;border-left:4px solid #137569;
padding:.75rem 1rem;margin:1rem 0;overflow-wrap:anywhere}
.p1 summary{cursor:pointer;font-weight:650;min-height:44px;display:list-item;line-height:1.6;padding-top:.5em}
.p1 summary:focus-visible{outline:3px solid #a04713;outline-offset:3px}
.p1 p{margin:.4rem 0}.p1 strong{color:#12594c}
</style>"""

def norm(s):
    return re.sub(r'[\W_]+','',s.casefold())

def load(path,date,items):
    if not path.is_file():
        if date >= '2026-12-16':
            print('::warning::Missing editorial/phase-one.json for '+date)
        return {}
    try:
        plan=json.loads(path.read_text())
        rows=plan['stories']
        actual={c['id']:c['source']['url'] for c in items if c.get('article')}
        if plan['date']!=date or len(actual)!=6 or actual!={k:v['url'] for k,v in rows.items()}:
            raise ValueError('edition or story mismatch')
        enabled=FEATURES-set(plan.get('off',[]))
        if 'leads' in enabled and sum('agentLead' in r for r in rows.values())!=2:
            raise ValueError('expected two agent leads')
        for row in rows.values():
            if any(not isinstance(v,str) or not v.strip() for v in row.values()):
                raise ValueError('blank or non-text field')
            if 'audio' in enabled and any(not row.get(k) or len(row[k].split())>30 for k in ('podcast','deepDive')):
                raise ValueError('expected twelve short descriptions')
            if 'leads' in enabled and 'agentLead' in row:
                lead=row['agentLead']
                if len(lead.split())>42 or len(re.findall(r'[.!?]+(?: |$)',lead))>2 or not row['limitation'] or not row['technicalNote']:
                    raise ValueError('agent lead')
            if 'figures' in enabled and 'question' in row:
                if len(row['question'].split())>20 or len(row['explanation'].split())>45 or not row['visualCue'] or not re.fullmatch('[a-f0-9]{64}',row['imageRevision']):
                    raise ValueError('figure')
        if 'learning' in enabled:
            task=plan['editionTask']
            if len(task['ids'])!=2 or len(set(task['ids']) & rows.keys())!=2 or not task['text'].strip():
                raise ValueError('closing activity')
            for field in ('nextTask','expectedOutput'):
                if len({norm(r[field]) for r in rows.values()}|{norm(task['text'])})!=7:
                    raise ValueError('repeated exercise')
            if any(r['book'] not in BOOKS for r in rows.values()):
                raise ValueError('book destination')
        return dict(plan,enabled=enabled) if enabled else {}
    except (AttributeError,KeyError,ValueError,TypeError,OSError) as exc:
        print('::warning::Phase one omitted',str(exc).splitlines()[0][:150])
        return {}

def figure(tag,row,key,site):
    from lxml import html
    src=urlsplit(html.fromstring(tag).get('src',''))
    rev=row.get('imageRevision','')
    rel=src.path.partition('/briefs/images/')[2]
    if re.fullmatch(r'\d{4}-\d\d-\d\d/[\w.-]+\.png',rel) and parse_qs(src.query).get('v')==[rev[:12]]:
        path=site/'briefs/images'/rel
        if path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==rev:
            return ('<!--p1-figure--><div class="p1" data-revision="'+rev+'"><strong>Look closely</strong><p>'+
                    escape(row['question'])+'</p><details><summary>Show explanation</summary><p>'+
                    escape(row['explanation'])+'</p></details></div><!--/p1-figure-->')
    print('Figure pending review',key)
    return ''

def render(page,plan,site,figures_only=False):
    if not plan:
        return page
    # latest.html can have an empty body date. Bind it to the complete
    # same-day feedback set and all six sealed story IDs before rendering.
    if 'data-brief-date="'+plan['date']+'"' not in page:
        dates = re.findall(r'data-feedback-brief-date="([^"]*)"', page)
        ids = set(re.findall(r'data-feedback-story-id="([^"]+)"', page))
        if ('data-brief-date=""' not in page or len(dates)!=10 or
                set(dates)!={plan['date']} or len(ids)!=10 or
                len(plan['stories'])!=6 or not set(plan['stories'])<=ids):
            return page
    flags=plan['enabled']
    raw=re.sub(r'<!--p1-figure-->.*?<!--/p1-figure-->','',page,flags=re.S)
    parts=re.split(r'(<div [^>]*data-feedback-story-id="[^"]+"[^>]*>)',raw)
    for n in range(1,len(parts),2):
        key=re.search(r'data-feedback-story-id="([^"]+)"',parts[n])[1]
        row=plan['stories'].get(key)
        block=parts[n-1]
        if not row or ('href="'+escape(row['url'],quote=False)+'"' not in block and 'href="'+escape(row['url'])+'"' not in block):
            continue
        e=lambda k:escape(row[k])
        agent=re.search(r'<strong>Focus:(?:</strong> Agents for Everyone| Agents for Everyone</strong>)',block)
        if 'leads' in flags and not figures_only and 'agentLead' in row and agent:
            lead=('<p><strong>Summary:</strong> Teaching example. '+e('agentLead')+' '+e('limitation')+
                  '</p><details class="p1"><summary>How it works</summary><p>'+e('technicalNote')+'</p></details>')
            block=re.sub(r'<p><strong>Summary:</strong>.*?</p>',lambda _:lead,block,count=1)
        if 'learning' in flags and not figures_only and 'href="'+row['book']+'"' in block:
            exercise='<p class="chapter">'+e('nextTask')+'</p><p><strong>Your output</strong> · '+e('expectedOutput')+'</p>'
            block=re.sub(r'<p class="chapter">.*?</p>\s*<p>.*?</p>',lambda _:exercise,block,count=1)
        if 'figures' in flags and 'question' in row:
            img=re.search(r'<p>(<img [^>]+>)</p>',block)
            if img:
                block=block[:img.end()]+figure(img[1],row,key,site)+block[img.end():]
            else:
                print('Figure missing',key)
        parts[n-1]=block
    result=''.join(parts)
    if not figures_only and 'learning' in flags and 'id="p1-close"' not in result:
        close='<div class="p1" id="p1-close"><strong>Connect two stories</strong><p>'+escape(plan['editionTask']['text'])+'</p></div>'
        result=re.sub(r'(<aside class="series-invitation"[^>]*>.*?</h2>)',lambda m:m[1]+close,result,count=1)
    if ('class="p1"' in result or 'figures' in flags) and 'id="phase-one-style"' not in result:
        result=result.replace('</head>',STYLE+'</head>',1)
    return result

def bind(versions,plan,dest,prefix):
    if not plan or 'audio' not in plan['enabled']:
        return
    cache={}
    for version in versions.values():
        for c in version['chapters']:
            row=plan['stories'].get(c['id'])
            if not row or c['source']['url']!=row['url']:
                continue
            for kind in ('podcast','deepDive'):
                track=c['source'].get(kind)
                if not track or not row.get(kind):
                    continue
                file=track.get('file','')
                rel=file.removeprefix(prefix)
                if not file.startswith(prefix) or not re.fullmatch(r'(?:podcasts/)?[\w-]+\.mp3',rel) or not (dest/rel).is_file():
                    print('::warning::Missing companion',c['id'],kind)
                    c['source'].pop(kind,None)
                    continue
                if file not in cache:
                    path=dest/rel
                    seconds=None
                    try:
                        pcm=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(path),
                            '-ac','1','-ar','8000','-f','s16le','-'],timeout=5)
                        seconds=len(pcm)/16000 or None
                    except (OSError,subprocess.SubprocessError):
                        print('Timing unavailable',c['id'],kind)
                    cache[file]=dict(audioRevision=hashlib.sha256(path.read_bytes()).hexdigest(),durationSeconds=seconds)
                track['preview']=dict(cache[file],file=file,description=row[kind],story=c['id'],kind=kind)
