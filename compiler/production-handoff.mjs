import {verifyClaims} from './claim-runtime.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {verifyConsumedTop10Report} from '../operations/top10-handoff-check.mjs';
import {verifyPresealReceipt} from '../scripts/preseal-video-playback.mjs';

const git=(...args)=>execFileSync('git',args,{maxBuffer:4194304});
const read=file=>JSON.parse(fs.readFileSync(file));

export function ensureRanking(dir,edition){
  const cycle=new Date(Date.parse(edition+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  const sourcePath='signals/ai-topic-top10/'+cycle+'.json';
  const target=path.join(dir,'trend-input.json');
  const saved=fs.existsSync(target);
  const input=saved?read(target):{};
  const ref='refs/remotes/origin/operations-reports';
  const commit=saved?input.source_commit:git('rev-parse','--verify',ref).toString().trim();
  if(!/^[a-f0-9]{40}$/.test(commit))throw Error('Invalid Top 10 source commit');
  git('merge-base','--is-ancestor',commit,ref);
  const object=commit+':'+sourcePath;
  const raw=git('show',object);
  const blob=git('rev-parse','--verify',object).toString().trim();
  if(!saved)Object.assign(input,{
    schema_version:'daily-ai-topic-top10-input-v1',cycle_date:cycle,edition_date:edition,
    report_date:cycle,source_commit:commit,source_blob_sha:blob,source_path:sourcePath,
    report_sha256:createHash('sha256').update(raw).digest('hex'),
    retrieved_at:new Date().toISOString(),report:JSON.parse(raw)
  });
  const proof=verifyConsumedTop10Report({input,cycle,edition,sourcePath,commit,blob,raw});
  if(proof.result!=='EXACT_GIT_REPORT_VERIFIED')throw Error(proof.reasons.join(', '));
  if(!Array.isArray(input.report.topics)||input.report.topics.length!==10)throw Error('Incomplete Top 10');
  if(!saved)fs.writeFileSync(target,JSON.stringify(input,null,2)+'\n',{flag:'wx'});
  console.log(saved?'Top 10 verified':'Top 10 restored for display only',commit,blob);
  return proof;
}

// Apply only to the reader copy, after verifying the immutable selection.
export function readerBundle(dir,bundle){
  const proof=path.join(dir,'percentage-evidence.json');
  verifyClaims(bundle,fs.existsSync(proof)?read(proof):null);
  const requestBytes=fs.readFileSync(path.join(dir,'preseal-video-request.json'));
  const receipt=read(path.join(dir,'preseal-video-receipt.json'));
  verifyPresealReceipt({requestBytes,receipt,bundle});
  const videos=bundle.videos.map(video=>{
    const check=receipt.checks.find(row=>row.url===new URL(video.url).href);
    const seconds=Math.round(check.observed_duration_seconds);
    if(seconds<180||seconds>1200)throw Error('Measured runtime outside editorial limits');
    console.log('Verified reader seconds',check.expected_seconds,'=>',seconds);
    return {...video,duration_minutes:seconds/60};
  });
  return {...bundle,videos};
}
