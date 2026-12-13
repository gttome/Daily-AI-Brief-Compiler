import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';

const date='2026-12-13', base='/Daily-AI-Brief-Compiler/', runtime=base+'reader-assets/abcdef0123456789/';
const dir=`briefs/${date}/audio/`, catalog='edition-1234567890abcdef.js';
const control=fs.readFileSync(new URL('../edition-audio/player/controls.html',import.meta.url),'utf8');
const publisherScripts=['commands/reader-commands.js','commands/speech/echo.js','commands/speech/listener.js',
  'commands/answers.js','commands/time-voice.js','on-demand.js','reader.js'];
const includes=[`<link rel="stylesheet" href="${runtime}reader.css">`,`<script defer src="${base}${dir}${catalog}"></script>`,
  ...publisherScripts.map(s=>`<script defer src="${runtime}${s}"></script>`)].join('\n')+'\n';
const raw=`<!doctype html><head></head><body data-brief-date="${date}"><img src="accepted.png" alt="Accepted art"><section class="edition-overview"></section><p>Unchanged canonical copy and sources.</p></body>`;
const pages=['index.html','latest.html',`briefs/${date}/index.html`];
const setup=(t, alter=()=>{})=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'edition-reader-'));t.after(()=>fs.rmSync(root,{force:true,recursive:true}));
  const prev=path.join(root,'prev'),next=path.join(root,'next'),receipt=path.join(root,'receipt.json');
  const write=(root,file,data)=>{const f=path.join(root,file);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,data);};
  const ready={date,versions:['short','full'],manifest:catalog,private_source_recordings:0,in_practice:[],podcasts:[],article_recordings:[]};
  for(let i=0;i<6;i++){ready.in_practice.push({file:'practice-'+i+'.mp3',duration:144});ready.podcasts.push({file:'podcast-'+i+'.mp3',duration:330});ready.article_recordings.push({story_id:'story-'+i});}
  for(const route of pages){
    const shell=route==='index.html'?control.replace('id="reader-shell"','id="reader-shell" data-reader-home'):control;
    write(prev,route,raw);write(next,route,raw.replace('</head>',includes+'</head>').replace('<section class="edition-overview"','<!-- private-article-audio:start --><details></details><!-- private-article-audio:end -->\n'+shell+'\n<section class="edition-overview"'));
  }
  write(prev,'accepted.png','Sentinel old image bytes');write(next,'accepted.png','Sentinel old image bytes');
  write(next,dir+catalog,`const readerRuntime=${JSON.stringify(runtime)};\nconst readerEdition={};\n`);
  alter({ready,prev,next,write});write(next,dir+'readiness.json',JSON.stringify(ready));
  const result=spawnSync(process.execPath,[new URL('../scripts/stage-dec08-reader-audio.mjs',import.meta.url).pathname,prev,next,receipt,date],{encoding:'utf8'});
  return {result,receipt};
};
test('December 13 audio-only recovery preserves the previous edition bytes outside its reader',t=>{
  const {result,receipt}=setup(t);assert.equal(result.status,0,result.stderr);
  const out=JSON.parse(fs.readFileSync(receipt));assert.equal(out.schema_version,'dec13-reader-audio-recovery-v1');
  assert.equal(out.original_html_byte_preserved_after_removing_reader,true);assert.equal(out.podcasts.length,6);
});
test('a missing podcast cannot be mistaken for a complete restored reader',t=>{
  const {result}=setup(t,({ready})=>ready.podcasts.pop());assert.notEqual(result.status,0);assert.match(result.stderr,/six article podcasts are required/);
});
test('changing original content or accepted pixels is refused',t=>{
  const {result}=setup(t,({next})=>{const file=path.join(next,pages[2]);fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('Unchanged canonical','Altered canonical'));});
  assert.notEqual(result.status,0);assert.match(result.stderr,/Unexpected non-reader HTML change/);
  const {result:binary}=setup(t,({next,write})=>write(next,'accepted.png','Unexpected image mutation'));
  assert.notEqual(binary.status,0);assert.match(binary.stderr,/Out-of-scope reader change/);
});
