import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('a retry verifies its own immutable revision and cannot deploy Pages',()=>{
 const wf=fs.readFileSync('.github/workflows/shadow-compile.yml','utf8');
 const pub=fs.readFileSync('continuity/publish_reader.py','utf8');
 assert.doesNotMatch(wf,/actions\/(upload-pages-artifact|deploy-pages|configure-pages)|pages: write/);
 assert.match(pub,/GITHUB_RUN_ID.*GITHUB_RUN_ATTEMPT/);
 assert.match(pub,/X-Brief-Revision.*==revision/);
 const activate=wf.indexOf('continuity/publish_reader.py');
 assert.ok(wf.indexOf('verify-publication-preservation.mjs preflight')<activate);
 assert.ok(wf.indexOf('verify-live.mjs')>activate);
});
