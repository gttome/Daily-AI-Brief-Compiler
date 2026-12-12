import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {controller,preflight,reserves,incidentHistory,priorities} from '../operations/brief-continuity.mjs';
const [mode,dir,context]=process.argv.slice(2);
const read=p=>{try{return JSON.parse(fs.readFileSync(path.join(dir,p),'utf8'))}catch{return null}};
const state=read('compiler-state.json'),health=read('publication-health.json'),bundle=read('edition-bundle.json');
const date=path.basename(dir),now=new Date().toISOString();
if(!/^20\d\d-\d\d-\d\d$/.test(date))throw Error('Use the exact dated shadow run directory');
const rules=JSON.parse(fs.readFileSync(new URL('../config/brief-recovery-registry.json',import.meta.url))).rules;
if(mode==='guard'){
 const ctx=JSON.parse(fs.readFileSync(context,'utf8'));
 if(!ctx.imageIndex)ctx.imageIndex={editions:[]};
 console.log(JSON.stringify({...controller({...ctx,state,health,editionDate:date,observedAt:now}),
  priorities:priorities(health,rules,ctx.previous_incidents||[])},null,2));
}else if(mode==='plan'){
 console.log(JSON.stringify({preflight:preflight(bundle,date),reserves:reserves(bundle,read('editorial/qualified-reserves.json')||[],date,now)},null,2));
}else if(mode==='checkpoint'){
 const p='compiler/continuity.json',prev=read(p);
 if(state?.edition_date!==date||bundle?.edition_date!==date||health?.edition_date!==date)throw Error('Unbound checkpoint');
 const digest=crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,'edition-bundle.json'))).digest('hex');
 const prior=prev?.execution_id===state.execution_id&&prev.edition_date===date?prev.attempts: [];
 const attempt={run:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,digest,
  verified:state.state==='SHADOW_VERIFIED'&&health.status==='READER_VERIFIED'&&state.bundle?.digest===digest,
  observed_at:now,stage:health.outstanding_blocker?.stage??health.status,
  optional:read('compiler/optional-components.json'),preflight:preflight(bundle,date)};
 const attempts=(prior||[]).filter(a=>a.run!==attempt.run||a.attempt!==attempt.attempt);
 attempts.push(attempt);
 fs.mkdirSync(path.join(dir,'compiler'),{recursive:true});
 fs.writeFileSync(path.join(dir,p),JSON.stringify({edition_date:date,execution_id:state.execution_id,attempts,incidents:incidentHistory(health),priorities:priorities(health,rules)},null,2)+'\n');
}else throw Error('Expected plan, guard or checkpoint');
