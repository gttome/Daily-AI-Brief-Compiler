import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {refreshFigures} from '../scripts/figure-lesson.mjs';

const date='2026-12-16',id='dab-story-compiler-'+date+'-orders';
const asset={url:'https://example.org/orders.png?v=0123456789ab',sha256:'0123456789ab'+'0'.repeat(52),story_id:'orders'};
const page='<body data-brief-date="'+date+'"><p><img src="'+asset.url+'" alt="Rows"></p><div data-feedback-story-id="'+id+'"></div></body>';
const row={question:'Which row repeats?',explanation:'<b> is a label.',visualCue:'two matching rows',imageRevision:asset.sha256};
const review={date,stories:{[id]:row}};
test('diagram is bound to the same edition, feedback ID and reviewed pixels',()=>{
 const rendered=refreshFigures(page,date,[asset],review);
 assert.match(rendered,/&lt;b&gt; is a label/);
 assert.equal(refreshFigures(rendered,date,[asset],review),rendered);
 for(const change of [{sha256:'a'.repeat(64)},{story_id:'other'},{url:'other.png'}])
  assert.equal(refreshFigures(rendered,date,[{...asset,...change}],review),page);
 assert.equal(refreshFigures(rendered,date,[asset],{...review,off:['figures']}),page);
 assert.equal(refreshFigures(page,date,[asset],{...review,date:'2026-12-17'}),page);
});
test('editorial input rejects mismatched sources, repeated tasks and unapproved links',()=>{
 const run=spawnSync('python3',['-c',`
import json,tempfile
from pathlib import Path
from phase_one import load,render
date='2026-12-16'
items=[dict(id=str(i),article=True,source=dict(url='https://example.org/'+str(i))) for i in range(6)]
rows={c['id']:dict(url=c['source']['url'],book='https://leanpub.com/genaipro',podcast='Talk '+c['id'],deepDive='Try '+c['id'],nextTask='exercise '+c['id'],expectedOutput='result '+c['id']) for c in items}
for i in ('0','1'):
    rows[i].update(agentLead='Check <orders>.',technicalNote='Query details.',limitation='Example only.')
data=dict(date=date,stories=rows,editionTask=dict(ids=['0','1'],text='Compare two stories.'))
with tempfile.TemporaryDirectory() as tmp:
    path=Path(tmp)/'phase-one.json'
    def read():
        path.write_text(json.dumps(data))
        return load(path,date,items)
    valid=read()
    assert valid
    page='<body data-brief-date="2026-12-16"><strong>Focus: Agents for Everyone</strong><p><strong>Summary:</strong> old</p><a href="https://example.org/0">source</a><div data-feedback-story-id="0"></div>'
    assert 'Check &lt;orders&gt;' in render(page,valid,Path(tmp))
    assert render(page,{},Path(tmp))==page
    for key,value in [('book','https://example.org/'),('nextTask','EXERCISE -- 1!'),('url','https://example.org/2'),('podcast','')]:
        old=rows['0'][key]
        rows['0'][key]=value
        assert not read()
        rows['0'][key]=old
    data['editionTask']['ids']=['1','1']
    assert not read()
`],{cwd:new URL('../edition-audio/',import.meta.url),encoding:'utf8'});
 assert.equal(run.status,0,run.stderr);
});
