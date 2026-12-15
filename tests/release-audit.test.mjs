import test from 'node:test';
import {execFileSync} from 'node:child_process';

test('count consecutive releases once each and stop on missing, stale, corrupt or incomplete evidence',()=>{
 execFileSync('python3',['-I','-c',`
import runpy
s=runpy.run_path('continuity/release_audit.py')
globals().update(s)
def fixture(d):
    day=str(d)
    ref=sha256(day.encode()).hexdigest()[:40]
    records={k:dict(edition=day,history=ref) for k in FILES}
    stories=[dict(brief_date=day,url='/'+str(i)+'/',content_type=k)
             for i,k in enumerate(['Article']*6+['Podcast']*2+['Video']*2)]
    def tracks(kind):
        return [dict(file=kind+str(i),story_id=i,duration=5) for i in range(6)]
    raw[ref]={'data/archive-index.json':json.dumps(dict(stories=stories)).encode(),
              'briefs/'+day+'/audio/readiness.json':json.dumps(dict(date=day,versions=['short','full'],
              podcasts=tracks('p'),in_practice=tracks('i'),source_recordings=0)).encode()}
    def hashes(names):
        return {k:sha256(raw[ref].setdefault(k,k.encode())).hexdigest() for k in names}
    routes=hashes([str(i)+'/index.html' for i in range(17)])
    feeds=hashes(FEEDS)
    records['delivery'].update(routes=routes,months=[dict(items=10)],entries=feeds)
    package=dict(tag='reader-'+day+'-'+'a'*20,sha256='a'*64,bytes=400)
    records['edge'].update(entries=feeds,package=package)
    records['distribution'].update(verified=True,**package)
    records['discovery-check'].update(full_sha256=feeds,candidate_sha256=feeds,bytes=200,total_items=10,resident_items=10)
    records['storage'].update(site_bytes=900000000,reader_free_bytes=70000000)
    records['safety'].update(actual_site_bytes=900000000,reader_margin=70000000,
        transport_window=dict(observations=[dict(edition=day,status='OBSERVED')]))
    return records
raw={}
days=[START+timedelta(days=i) for i in range(3)]
data={d:fixture(d) for d in days}
def count(d):
    return len(assess(d,data.__getitem__,lambda ref,n:raw[ref][n]))
assert [count(d) for d in days]==[1,2,3]
assert count(START-timedelta(days=1))==0
for k,field,value in [('edge','history','0'*40),('distribution','verified',False),
                      ('storage','site_bytes',500),('discovery-check','bytes',3700001),
                      ('safety','transport_window',{}),('delivery','routes',{})]:
    data[days[1]][k][field]=value
    assert count(days[2])==1
    data[days[1]]=fixture(days[1])
del data[days[0]]
assert count(days[2])==2
raw[data[days[2]]['edge']['history']]['feed.xml']=b'wrong'
assert count(days[2])==0
`],{stdio:'inherit'});
});
