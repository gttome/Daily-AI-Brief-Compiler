import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {compilerStoryFeedbackId} from '../compiler/feedback-identity.mjs';
const [bundlePath,scriptPath,modelDir,pcmCache,...extra]=process.argv.slice(2);
if(!scriptPath||Boolean(modelDir)!==Boolean(pcmCache)||extra.length)
 throw Error('Usage: check-practice-handoff BUNDLE SCRIPTS [VERIFIED_MODEL_DIR PCM_CACHE]');
const bundle=JSON.parse(fs.readFileSync(bundlePath,'utf8'));
const articles=bundle.stories.map(s=>({id:compilerStoryFeedbackId(bundle.edition_date,s.id),source:{url:s.source.url}}));
const result=spawnSync('python3',['-c',
 'import json,sys; from practice import load_practice, measure_practice; entries=load_practice(sys.argv[1],sys.argv[2],json.load(sys.stdin)); print(json.dumps(measure_practice(entries,*sys.argv[3:]))) if len(sys.argv)>3 else None',
 path.resolve(scriptPath),bundle.edition_date,...(modelDir?[path.resolve(modelDir),path.resolve(pcmCache)]:[])],{cwd:new URL('../edition-audio/',import.meta.url),input:JSON.stringify(articles),encoding:'utf8'});
if(result.status!==0)throw Error(result.stderr||result.error||'Invalid In Practice handoff');
console.log('Six In Practice scripts match the selected stories for',bundle.edition_date);
if(modelDir)console.log(JSON.stringify({edition_date:bundle.edition_date,measured_pcm_seconds:JSON.parse(result.stdout.trim().split('\n').at(-1))}));

if(bundle.edition_date>='2026-12-10'){
 let podcasts=path.resolve(path.dirname(scriptPath),'podcasts.json');
 if(bundle.edition_date==='2026-12-10'&&!fs.existsSync(podcasts))podcasts=path.resolve('edition-audio/podcasts/2026-12-10/podcasts.json');
 const checked=spawnSync('python3',['-c','import json,sys; from podcasts import load_dialogues; load_dialogues(sys.argv[1],sys.argv[2],json.load(sys.stdin))',podcasts,bundle.edition_date],
  {cwd:new URL('../edition-audio/',import.meta.url),input:JSON.stringify(articles),encoding:'utf8'});
 if(checked.status!==0)throw Error(checked.stderr||'Invalid podcast handoff');
 console.log('Six podcast scripts match the selected stories for',bundle.edition_date);
}
