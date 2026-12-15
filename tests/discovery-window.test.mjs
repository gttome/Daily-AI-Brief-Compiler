import test from 'node:test';
import {execFileSync} from 'node:child_process';
test('preserve legacy entries and IDs, roll future dates together, bound large records and reject mismatches',()=>{
 execFileSync('python3',['-I','-c',`
import runpy,json,datetime,xml.etree.ElementTree as ET
s=runpy.run_path('continuity/discovery_window.py')
render=s['render']
root=s['ROOT']
days=[str(datetime.date(2026,12,15)+datetime.timedelta(days=n)) for n in range(32)]
stories=[dict(brief_date=d,url='/stories/'+d+'/story/',story_id='id-'+d) for d in days]
items=[dict(id=x['story_id'],url=root+x['url'][1:]) for x in stories]
entries=''.join('<entry><id>'+x['id']+'</id><link href="'+x['url']+'"/></entry>' for x in items)
rss=''.join('<item><link>'+root+'briefs/'+d+'/</link><guid>'+root+'briefs/'+d+'/</guid></item>' for d in days)
files={s['INDEX']:s['encode'](dict(stories=stories)),'feed.json':s['encode'](dict(items=items)),
'feed.xml':('<feed xmlns="http://www.w3.org/2005/Atom">'+entries+'</feed>').encode(),
'daily-feed.xml':('<rss><channel>'+rss+'</channel></rss>').encode()}
before=dict(files)
result,stats=render(files.__getitem__,days[-1])
assert stats['external_days']==1 and stats['resident_days']==31 and before==files
assert days[1] not in str(result) and days[0] in str(result)
kept=json.loads(result['feed.json'])['items']
assert kept[0]==items[0] and kept[-1]['url'].startswith(s['READER'])
last=ET.fromstring(result['daily-feed.xml']).findall('./channel/item')[-1]
assert last.findtext('guid')==root+'briefs/'+days[-1]+'/' and last.findtext('link').startswith(s['READER'])
def reject():
 try:render(files.__getitem__,days[-1])
 except ValueError:return
 raise AssertionError('mismatch accepted')
files['feed.json']=s['encode'](dict(items=items[:-1]))
reject()
files['feed.json']=s['encode'](dict(items=items+[items[0]]))
reject()
files['feed.json']=s['encode'](dict(items=[dict(x,summary='x'*125000) for x in items]))
assert render(files.__getitem__,days[-1])[1]['window_limit']==21
files['feed.json']=s['encode'](dict(items=[dict(x,summary='x'*4000000) if x==items[-1] else x for x in items]))
reject()
`],{stdio:'inherit'});
});
