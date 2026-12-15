// No external services, no new jobs. Persist authentic protected publishing gate evidence.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
export const HEALTH_SCHEMA='daily-compiler-publication-health-v1';
const states=new Set(['READER_STAGED','BLOCKED_PUBLICATION','READER_VERIFIED']);
const date=/^20\d\d-\d\d-\d\d$/;
const gate=/^[A-Z][A-Z_]{2,60}$/;
export function semanticFailureDetail(log,sourceHead){
  const error=log.split(/\r?\n/).find(line=>line.startsWith('Error: '));
  if(!error||!/^[a-f0-9]{40}$/.test(sourceHead||''))return null;
  return {error:error.slice(7,1007),source_head:sourceHead};
}
export function readerFailureDetail(log,sourceHead){
 if(!/^[a-f0-9]{40}$/.test(sourceHead||''))return null;
 const duration=log.match(/ValueError: In Practice for [^\r\n]+ ran ([0-9]{1,5}\.[0-9]) seconds; revise the script to 120–180 seconds/);
 if(duration)return {code:'PRACTICE_DURATION_OUT_OF_RANGE',duration_seconds:Number(duration[1]),source_head:sourceHead};
 if(!log.includes('ValueError: reader would exceed the Pages publication budget'))return null;
 const bytes=log.match(/Pages bytes, existing and additional: ([0-9]{1,12}) ([0-9]{1,12})/);
 return {code:'READER_STAGING_OVER_BUDGET',source_head:sourceHead,
  ...(bytes?{existing_bytes:Number(bytes[1]),additional_bytes:Number(bytes[2])}:{})};
}
export function nextPublicationHealth({previous=null,editionDate,status,stage,runUrl,observedAt,semanticFailure=null,readerFailure=null,attempt=null}){
  if(!date.test(editionDate)||!states.has(status)||!gate.test(stage)||
     typeof runUrl!=='string'||!/^https:\/\/github\.com\/gttome\/Daily-AI-Brief-Compiler\/actions\/runs\/\d+$/.test(runUrl)||
     !Number.isFinite(Date.parse(observedAt)))throw new Error('publication_health_invalid_event');
  if(previous&&(previous.schema_version!==HEALTH_SCHEMA||previous.edition_date!==editionDate||
       !Array.isArray(previous.events)))throw new Error('publication_health_invalid_predecessor');
  const events=[...(previous?.events||[])];
  if(events.some(e=>e.status===status&&e.stage===stage&&e.run_url===runUrl&&(e.attempt??1)===(attempt??1)))return previous;
  if(status==='READER_VERIFIED'&&stage!=='READER_PUBLICATION')throw new Error('reader_verified_must_identify_reader_publication');
  const detail=status==='BLOCKED_PUBLICATION'&&stage==='SEMANTIC_PREFLIGHT'&&semanticFailure?
    {validator_failure:semanticFailure}:status==='BLOCKED_PUBLICATION'&&stage==='READER_COMPATIBILITY'&&readerFailure?{reader_failure:readerFailure}:{};
  events.push({status,stage,run_url:runUrl,observed_at:observedAt,...(attempt?{attempt}:{}),...detail});
  const lastBlock=[...events].reverse().find(e=>e.status==='BLOCKED_PUBLICATION');
  const blocked=status==='BLOCKED_PUBLICATION';
  const plan={
    VIDEO_PLAYBACK:'Reselect only failed videos from actual publisher-reviewed backups; require advancing duration-matched signed-out player.',
    MEDIA_HISTORY:'Read the exact failed job: check duplicates, verified channel identity, candidate pool and podcast evidence. Correct only the observed cause; replacement is not always required.',
    SEMANTIC_PREFLIGHT:'Read the complete semantic validator error; repair only the same-edition cause and rerun unchanged validation before protected dispatch.',
    SOURCE_READY:'Read the original readiness error. Check the BUNDLE stage, edition identity and exact bundle digest before retrying the same source.',
    DISPATCH_FAILED:'Inspect dispatch transport; retry only exact sealed source branch and digest.',
    PAGES_BUDGET:'Read the final staged byte receipt and repair only the capacity problem without replacing accepted images or archived editions.',
    READER_COMPATIBILITY:'Read the exact failed job; check original source dates, fallback comparisons, reader and Watchlist schema. Correct only the observed cause and rerun the existing gate.',
    IMAGE_HANDOFF:'Check released reader and regenerate only exact immutable six-story image job; do not create premium images.',
    PUBLICATION_PIPELINE:'Inspect first failed protected stage and retry only safe idempotent operations.'
  };
  return {schema_version:HEALTH_SCHEMA,edition_date:editionDate,status,observed_at:observedAt,
    events,outstanding_blocker:blocked?{stage,run_url:runUrl,...detail,
      first_observed_at:previous?.status==='BLOCKED_PUBLICATION'&&previous.outstanding_blocker?.stage===stage?
        previous.outstanding_blocker.first_observed_at:observedAt,
      next_action:plan[stage]||'Inspect original failed Action and preserve completed stages.'}:null,
    last_recorded_blocker:lastBlock||null,public_reader_verified:status==='READER_VERIFIED',
    unattended_recovery_proven:false,owner_intervention:'UNKNOWN_NOT_ATTESTED_BY_GITHUB',
    image_job_verified:false,
    evidence_limit:'GitHub Action observation only, not a new AI executor, invocation proof or successful image release.'};
}
function main(){
 const [file,editionDate,status,stage,runUrl,logPath,sourceHead]=process.argv.slice(2);
 if(!file||!editionDate||!status||!stage||!runUrl)throw new Error('usage: record-publication-health <file> <date> <BLOCKED_PUBLICATION|READER_VERIFIED> <GATE> <run_url>');
 const previous=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
 const semanticFailure=stage==='SEMANTIC_PREFLIGHT'&&logPath&&fs.existsSync(logPath)?
   semanticFailureDetail(fs.readFileSync(logPath,'utf8'),sourceHead):null;
 const readerFailure=stage==='READER_COMPATIBILITY'&&logPath&&fs.existsSync(logPath)?readerFailureDetail(fs.readFileSync(logPath,'utf8'),sourceHead):null;
 const next=nextPublicationHealth({previous,editionDate,status,stage,runUrl,observedAt:new Date().toISOString(),attempt:Number(process.env.GITHUB_RUN_ATTEMPT)||null,semanticFailure,readerFailure});
 fs.mkdirSync(path.dirname(file),{recursive:true});
 fs.writeFileSync(file,JSON.stringify(next,null,2)+'\n');
 console.log(JSON.stringify({result:'PUBLICATION_HEALTH_RECORDED',edition_date:editionDate,status,stage,blocked:!!next.outstanding_blocker}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main();
