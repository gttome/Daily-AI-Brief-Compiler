import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {compilerStoryFeedbackId} from '../compiler/feedback-identity.mjs';
const [bundlePath,scriptPath]=process.argv.slice(2);
const bundle=JSON.parse(fs.readFileSync(bundlePath,'utf8'));
const articles=bundle.stories.map(s=>({id:compilerStoryFeedbackId(bundle.edition_date,s.id),source:{url:s.source.url}}));
const result=spawnSync('python3',['-c',
 'import json,sys; from practice import load_practice; load_practice(sys.argv[1],sys.argv[2],json.load(sys.stdin))',
 path.resolve(scriptPath),bundle.edition_date],{cwd:new URL('../edition-audio/',import.meta.url),input:JSON.stringify(articles),encoding:'utf8'});
if(result.status!==0)throw Error(result.stderr||result.error||'Invalid In Practice handoff');
console.log('Six In Practice scripts match the selected stories for',bundle.edition_date);
