import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
test('retained model gets no forecast credit and reporter separates missing data from zero',()=>{
 execFileSync('python3',['-c',`
import runpy
s=runpy.run_path('scripts/storage-review.py')
assert s['totals']('100644 blob abc 12\\tsite/a b\\n100644 blob abc 12\\tsite/c')==24
r=s['review'](962807579,None,{},[{}]*6,[])
assert r['growth_bytes'] is None and r['estimated_days']==4 and r['reader_free_bytes']==7192421
assert r['backup_verified'] is None and r['audio_tag'] is None
r=s['review'](969000000,967000000,{'tag':'abc','assets':[{'bytes':45}]},[{'delivery_url':'ok'}]*6,[3000000])
assert r['growth_bytes']==2000000 and r['planning_bytes_per_day']==3000000
assert r['pinned_images']==6 and r['audio_release_bytes']==45 and r['estimated_days']==0
`]);
 assert.doesNotMatch(readFileSync('edition-audio/pages_model.py','utf8'),/model\.unlink/);
 assert.match(readFileSync('scripts/release-capacity.mjs','utf8'),/pending_model_savings=0/);
});
test('reporter checks time before full provenance checkout and restricts staging',()=>{
 const flow=readFileSync('.github/workflows/daily-operations-report.yml','utf8');
 assert.ok(flow.indexOf('id: chicago')<flow.indexOf('uses: actions/checkout'));
 assert.match(flow,/checkout@v4\s+if: steps.chicago.outputs.go == 'true'/);
 assert.match(flow,/storage_status.py" \|\| echo/);
 assert.doesNotMatch(flow,/storage-review\.py|release_audit\.py|split_delivery\.py/);
 assert.equal(readFileSync('edition-audio/stage.py','utf8').match(/staged_only=True/g).length,2);
});
