import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('public audio delivery, fallback, rights exclusions and rollback',()=>{
 execFileSync('python3',['-B','tests/release_audio_checks.py'],{stdio:'inherit'});
});
test('offline rendering retains transport selection and final site measurement',()=>{
 const y=fs.readFileSync('.github/workflows/shadow-compile.yml','utf8');
 assert.match(fs.readFileSync('edition-audio/build.sh','utf8'),/BRIEF_RELEASE_PENDING=/);
 assert.doesNotMatch(y,/python3 edition-audio\/release_audio.py/);
 const i=y.indexOf('python3 -I continuity/objects.py prepare');
 assert.ok(i>y.indexOf('bash scripts/stage-brief-audio.sh')&&i<y.indexOf('node scripts/check-pages-budget.mjs build/shadow reader'));
});
