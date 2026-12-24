"""Read-only supplemental check. Run with edition date and approved manifest path."""
import sys, re, json, hashlib, datetime, urllib.request, concurrent.futures
BASE='https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/'
def clean(message):
    return bool(message.strip()) and not re.search(r'\[(?:skip (?:ci|actions|checks)|(?:ci|actions) skip)\]|skip-checks:\s*true',message,re.I)
def check(ok,reason):
    if not ok: raise ValueError(reason)
def fetch(path):
    req=urllib.request.Request(BASE+path,headers={'X-Brief-Source':'1','Cache-Control':'no-cache'})
    with urllib.request.urlopen(req,timeout=40) as r:
        check(r.status==200 and r.url==BASE+path,'unexpected status or redirect '+path)
        return r.read()
def verify(day,m,r,get):
    check(day==m['edition_date']==r['edition_date'] and r['result']=='RELEASED_VERIFIED','wrong edition or status')
    check(r['original_bundle_sha256']==m['original_bundle_sha256'] and r['immutable_job_sha256']==m['job_sha256'],'job mismatch')
    rows=r['images']
    approved={i['story_id']:i for i in m['images']}
    check(len(rows)==len(m['images'])==len(approved)==len({i['story_id'] for i in rows})==len({i['sha256'] for i in rows})==6,'six unique approvals required')
    brief=get('briefs/'+day+'/')
    def one(i):
        sid=i['story_id']
        a=approved[sid]
        h=i['sha256']
        check(a['accepted_locked'] and h==a['sha256'] and i['delivery_url']==BASE+'media/'+h+'.png','approval mismatch '+sid)
        data=get('media/'+h+'.png')
        check(hashlib.sha256(data).hexdigest()==h and len(data)==a['bytes']==i['bytes'],'bytes '+sid)
        check(data[:8]==b'\x89PNG\r\n\x1a\n' and int.from_bytes(data[16:20],'big')==a['width']==1200 and int.from_bytes(data[20:24],'big')==a['height']==630,'dimensions '+sid)
        check(h.encode() in brief and h.encode() in get('stories/'+day+'/'+sid+'/'),'page mismatch '+sid)
        return sid
    with concurrent.futures.ThreadPoolExecutor(4) as pool: return list(pool.map(one,rows))
if __name__=='__main__':
    if sys.argv[1]=='--message':
        check(clean(sys.stdin.read()),'empty or CI suppression directive')
        print('Message passed')
    else:
        day=datetime.date.fromisoformat(sys.argv[1]).isoformat()
        print(verify(day,json.load(open(sys.argv[2])),json.loads(fetch('image-jobs/'+day+'/release.json')),fetch))
