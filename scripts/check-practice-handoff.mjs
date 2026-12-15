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

// Same reader preflight, no separate trigger. A missing enhancement is recoverable.
if(bundle.edition_date>='2026-12-16'){
 const phase=path.resolve(path.dirname(scriptPath),'phase-one.json');
 const agents=bundle.stories.filter(s=>s.focus==='Agents for Everyone')
   .map(s=>compilerStoryFeedbackId(bundle.edition_date,s.id));
 const review=spawnSync('python3',['-c',`
import json,sys
from pathlib import Path
from phase_one import load
items,agents=json.load(sys.stdin)
plan=load(Path(sys.argv[1]),sys.argv[2],items)
if not plan or {k for k,r in plan['stories'].items() if 'agentLead' in r}!=set(agents):
    sys.exit(1)
print("Phase One editorial bindings verified",sys.argv[2],sorted(plan['enabled']))
`,phase,bundle.edition_date],{cwd:new URL('../edition-audio/',import.meta.url),
 input:JSON.stringify([articles.map(c=>({...c,article:true})),agents]),encoding:'utf8'});
 if(review.stdout)console.log(review.stdout.trim());
 if(review.status!==0)console.warn('::warning::Review editorial/phase-one.json for '+bundle.edition_date+' before selection lock. Preserve required audio and publication.');
}
