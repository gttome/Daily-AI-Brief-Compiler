import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {forecastPages} from '../scripts/check-pages-budget.mjs';
import {readerFailureDetail,nextPublicationHealth} from '../scripts/record-publication-health.mjs';
import {collectObservations} from '../scripts/aar-improvement-metrics.mjs';

test('capacity forecast uses complete historical samples and excludes the target',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'pages-capacity-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.writeFileSync(path.join(root,'index.html'),'abc');
 const date='2026-12-15';
 assert.equal(forecastPages(root,date).projected_site_bytes,null);
 for(const [d,bytes] of [['2026-12-13',15],['2026-12-14',20],[date,30]]){
  const dir=path.join(root,'briefs',d,'audio');
  fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'readiness.json'),'{}');
  fs.writeFileSync(path.join(dir,'edition.mp3'),Buffer.alloc(bytes));
 }
 const p=forecastPages(root,date);
 assert.equal(p.reader_audio_proxy_bytes,22);
 assert.equal(p.projected_site_bytes,96);
 assert.equal(p.image_reserve_bytes,30_000_000);
 assert.equal(p.advisory,true);
});

test('reader staging recognizes only recorded errors and preserves distinct attempt evidence',()=>{
 const source='a'.repeat(40);
 assert.equal(readerFailureDetail('generic error',source),null);
 assert.equal(readerFailureDetail('ValueError: reader would exceed the Pages publication budget','unknown'),null);
 const duration=readerFailureDetail('ValueError: In Practice for a story ran 116.9 seconds; revise the script to 120–180 seconds',source);
 assert.equal(duration.duration_seconds,116.9);
 const budget=readerFailureDetail('Pages bytes, existing and additional: 965507245 46769643\nValueError: reader would exceed the Pages publication budget',source);
 assert.equal(budget.additional_bytes,46769643);
 const editionDate='2026-12-15',runUrl='https://github.com/gttome/Daily-AI-Brief-Compiler/actions/runs/49202349573';
 const event={editionDate,status:'BLOCKED_PUBLICATION',stage:'READER_COMPATIBILITY',runUrl,observedAt:'2026-12-15T02:30:00Z'};
 const first=nextPublicationHealth({...event,attempt:1,readerFailure:duration});
 const health=nextPublicationHealth({...event,attempt:2,readerFailure:budget,previous:first});
 assert.equal(nextPublicationHealth({...event,attempt:2,previous:health}),health);
 const observation=collectObservations({combined:{schema_version:'daily-compiler-unified-aar-v1',edition_date:editionDate},
  evidence:{'publication-health':health}});
 assert.equal(observation.metrics.publication_failures,2);
 assert.deepEqual(observation.failures.map(x=>x.root_cause),['PRACTICE_DURATION_OUT_OF_RANGE','READER_STAGING_OVER_BUDGET']);
});
