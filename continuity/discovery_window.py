"""Render size-limited discovery files only for a separate routing candidate."""
from datetime import date
import hashlib
import json
import re
from xml.etree import ElementTree as ET

ANCHOR='2026-12-15'
WINDOW=30
ROOT='https://gttome.github.io/Daily-AI-Brief-Compiler/'
READER='https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/'
ATOM='{http://www.w3.org/2005/Atom}'
INDEX='data/archive-index.json'
NAMES=(INDEX,'feed.json','feed.xml','daily-feed.xml')
LIMIT=3700000


def need(test,message):
    if not test:
        raise ValueError(message)


def encode(x):
    return (json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n').encode()


def dated(url):
    match=re.search(r'/(?:briefs|stories|videos|podcasts)/(20\d\d-\d\d-\d\d)/',url)
    need(match,'Missing dated path')
    day=match[1]
    need(date.fromisoformat(day).isoformat()==day,'Invalid date')
    return day


def target(url,day):
    need(url.startswith(ROOT) and dated(url)==day,'Mismatched canonical link')
    return url if day<=ANCHOR else READER+url[len(ROOT):]


def render(read,day):
    originals={n:read(n) for n in NAMES}
    # Keep complete editions together if new content is unusually large.
    for width in (WINDOW,21,14,7,1):
        files,stats=_build(originals,day,width)
        if stats['bytes']<=LIMIT:
            return files,dict(stats,window_limit=width)
    raise ValueError('Discovery byte allocation exceeded')


def _build(originals,day,width):
    index=json.loads(originals[INDEX])
    feed=json.loads(originals['feed.json'])
    lookup={}
    for row in index['stories']:
        d=row['brief_date']
        key=row['story_id']
        need(d==dated(row['url']) and key and key not in lookup,'Invalid archive ID')
        lookup[key]=d
    rss=ET.fromstring(originals['daily-feed.xml'])
    daily=rss.findall('./channel/item')
    dates=[dated(x.findtext('link','')) for x in daily]
    need(dates and max(dates)==day and len(set(dates))==len(dates) and
         set(lookup.values())<=set(dates),'Incomplete daily RSS')
    new=sorted((d for d in dates if d>ANCHOR),reverse=True)
    keep={d for d in dates if d<=ANCHOR}|set(new[:width])
    keys={k for k,d in lookup.items() if d in keep}
    need(day in keep and day in lookup.values() and keys,'Missing current edition')
    rows=[]
    for r in index['stories']:
        if r['story_id'] in keys:
            rows.append(r if r['brief_date']<=ANCHOR else dict(r,url=target(ROOT+r['url'].lstrip('/'),r['brief_date'])))
    items=[]
    seen=set()
    for x in feed['items']:
        k=x['id']
        need(k in lookup and k not in seen,'JSON feed drift')
        seen.add(k)
        if k in keys:
            items.append(dict(x,url=target(x['url'],lookup[k])))
    need(seen==set(lookup),'Incomplete JSON feed')
    atom=ET.fromstring(originals['feed.xml'])
    seen=set()
    for node in atom.findall(ATOM+'entry'):
        k=node.findtext(ATOM+'id')
        need(k in lookup and k not in seen,'Atom identity drift')
        seen.add(k)
        if k not in keys:
            atom.remove(node)
            continue
        link=node.find(ATOM+'link')
        link.set('href',target(link.attrib['href'],lookup[k]))
    need(seen==set(lookup),'Incomplete Atom feed')
    channel=rss.find('channel')
    for node,d in zip(daily,dates):
        guid=node.find('guid')
        need(guid is not None and dated(guid.text)==d,'RSS identity drift')
        if d not in keep:
            channel.remove(node)
        elif d>ANCHOR:
            link=node.find('link')
            previous=link.text
            link.text=target(previous,d)
            desc=node.find('description')
            if desc is not None and desc.text:
                desc.text=desc.text.replace(previous,link.text)
            # Preserve the subscriber identity across host changes.
            guid.set('isPermaLink','false')
    ET.register_namespace('',ATOM[1:-1])
    atom_bytes=ET.tostring(atom,encoding='utf-8',xml_declaration=True)
    ET.register_namespace('atom',ATOM[1:-1])
    rss_bytes=ET.tostring(rss,encoding='utf-8',xml_declaration=True)
    window=dict(index,stories=rows,full_archive=READER+INDEX)
    result={INDEX:encode(window),'feed.json':encode(dict(feed,items=items)),
            'feed.xml':atom_bytes,'daily-feed.xml':rss_bytes}
    need({x['id'] for x in json.loads(result['feed.json'])['items']}==
         {e.findtext(ATOM+'id') for e in ET.fromstring(atom_bytes).findall(ATOM+'entry')}==keys,
         'Readback failed')
    need(len(ET.fromstring(rss_bytes).findall('./channel/item'))==len(keep),'RSS readback failed')
    return result,dict(total_items=len(lookup),resident_items=len(keys),resident_days=len(keep),
                       external_days=len(dates)-len(keep),bytes=sum(map(len,result.values())),
                       full_sha256={n:hashlib.sha256(b).hexdigest() for n,b in originals.items()})


def report():
    from pathlib import Path
    import subprocess
    import tempfile
    import os
    def git(*args):
        return subprocess.check_output(['git',*args],timeout=30)
    root=Path('daily/continuity-index')
    record=json.loads((root/'edge.json').read_bytes())
    ref=git('rev-parse','refs/remotes/origin/shadow-pages-history').decode().strip()
    need(ref==record['history'] and re.fullmatch('[0-9a-f]{40}',ref),'Stale route revision')
    day=record['edition']
    files,result=render(lambda n:git('cat-file','blob',ref+':site/'+n),day)
    need(all(record['entries'].get(k)==v for k,v in result['full_sha256'].items()),'Unverified full feed')
    from datetime import timedelta
    folder=Path('daily')/str(date.fromisoformat(day)-timedelta(days=1))
    need(json.loads((folder/'edge.json').read_bytes())==record,'Route mismatch')
    result.update(schema='brief-discovery-check-v1',edition=day,history=ref,
                  publication_authority=False,window=WINDOW,allocation=LIMIT,
                  candidate_sha256={n:hashlib.sha256(b).hexdigest() for n,b in files.items()})
    output=folder/'discovery-check.json'
    with tempfile.NamedTemporaryFile(dir=folder,delete=False) as f:
        f.write(encode(result))
    os.replace(f.name,output)
    print('DISCOVERY_VERIFIED',day,result['resident_items'],result['total_items'],result['bytes'])


if __name__=='__main__':
    report()
