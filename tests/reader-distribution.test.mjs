import test from 'node:test';
import {execFileSync} from 'node:child_process';
test('reader distribution rejects unpublished content, keeps private media out and resumes without replacement',()=>{
 execFileSync('python3',['-I','tests/reader_distribution.py'],{stdio:'inherit'});
});
