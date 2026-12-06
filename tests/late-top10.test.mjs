import {execFileSync} from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pendingDates,linkReceipt} from '../scripts/late-top10.mjs';
import {stageTrendingTopics} from '../compiler/trending-topics.mjs';

const date='2026-12-06', cycle='2026-12-05', base='/Daily-AI-Brief-Compiler/';
const dated='briefs/'+date+'/index.html', route='briefs/'+date+'/trending-topics/index.html';
const source='https://example.org/source';
const input={edition_date:date,cycle_date:cycle,source_path:'signals/ai-topic-top10/'+cycle+'.json',source_commit:'a'.repeat(40),
  report:{target_edition_date:date,report_date:cycle,topics:Array.from({length:10},(_,i)=>({
    rank:i+1,name:'Topic '+(i+1),topic_id:'topic-'+i,summary:'Summary',evidence:i===0?[{role:'claim',url:source}]:[]
  }))}};
const bundle={edition_date:date,stories:[{headline:'Example article',id:'item',source:{url:source}}]};
const sources='<li><a href="'+base+'sources/">Sources</a></li>';
const html='<html><head></head><body data-brief-date="'+date+'"><header>'+sources+'</header><h1>Daily Generative AI Brief — December 6, 2026</h1>'+
  '<section class="edition-overview"></section><a href="'+base+'stories/'+date+'/story/" data-item-id="item" data-action="permanent_page_clicks">Story</a>'+
  '<a href="'+source+'" data-item-id="item" data-action="source_clicks">Source</a><footer class="site-footer">Footer</footer></body></html>';

test('queue waits for both dates, excludes completed and earlier editions, and catches older missing pages',()=>{
  const history=['2026-12-05','2026-12-06','2026-12-07'].map(d=>'site/briefs/'+d+'/index.html');
  const reports=['2026-12-04','2026-12-05','2026-12-06'].map(d=>'signals/ai-topic-top10/'+d+'.json');
  assert.deepEqual(pendingDates(history,[]),[]);
  assert.deepEqual(pendingDates([],reports),[]);
  assert.deepEqual(pendingDates(history,reports),['2026-12-07',date]);
  assert.deepEqual(pendingDates([...history,'site/'+route],reports),['2026-12-07']);
});
for(const archived of [false,true]) test('late report on '+(archived?'archived':'current')+' edition',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'late-top10-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const write=(file,content)=>{const f=path.join(root,file);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,content);};
  const read=file=>fs.readFileSync(path.join(root,file),'utf8');
  const front=archived?html.replaceAll(date,'2026-12-07').replace('December 6','December 7'):html;
  for(const f of ['index.html','latest.html','sources/index.html'])write(f,front);
  write(dated,html);
  const story='stories/'+date+'/story/index.html'; write(story,'<html>Article</html>');
  const stage=()=>stageTrendingTopics(root,date,input,bundle,null,{late:true});
  stage();
  const checked=linkReceipt(root,date).changed.map(r=>r.route);
  assert(checked.includes(story));assert(checked.includes(dated));assert(checked.includes(route));
  assert.match(read(route),/added after the brief was selected/);
  assert.equal(checked.includes('index.html'),!archived);
  if(archived)for(const f of ['index.html','latest.html','sources/index.html'])assert.equal(read(f),front);
  assert.equal(stage().files_changed,0);
  fs.unlinkSync(path.join(root,story));assert.throws(()=>linkReceipt(root,date),/ENOENT/);
  write(story,'<html>Article</html>');write(route,read(route).replace('id="metric-views"','id="missing"').replace('href="#metric-guide"','href="#metric-views"'));
  assert.throws(()=>linkReceipt(root,date),/Broken fragment/);
});

test('upgrades existing December 6 ranking entries once and preserves fragment controls',async t=>{
  const {openReaderLinksSeparately}=await import('../compiler/reader-links.mjs');
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'dated-links-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const nav='<li><a href="'+base+route.replace('index.html','')+'">Trending Topics</a></li>';
  const legacy=html.replace(sources,nav+sources).replace('</body>','<a href="#local">Jump</a></body>');
  for(const file of ['index.html','latest.html','sources/index.html',dated]){
    const dest=path.join(root,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,legacy);
  }
  stageTrendingTopics(root,date,input,bundle);
  for(const file of ['index.html','latest.html','sources/index.html',dated,route]){
    const out=fs.readFileSync(path.join(root,file),'utf8');
    assert.equal(out.match(/>Trending Topics<\/a>/g)?.length,1);
    if(file!==route) assert.match(out,/<a[^>]*trending-topics\/"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
    assert.equal(openReaderLinksSeparately(out,file),out);
    assert.doesNotMatch(out,/<a[^>]*href="#[^"]*"[^>]*target=/);
  }
  assert.equal(stageTrendingTopics(root,date,input,bundle).files_changed,0);
  const controls='<script>let html=\'<a href="/x">\';</script><a href="/download" download>Download</a>';
  assert.equal(openReaderLinksSeparately(controls,dated),controls);
});

test('reader staging copies the rendered output before the ranking step and handles absent advisory input',t=>{
  const workflow=fs.readFileSync(new URL('../.github/workflows/shadow-compile.yml',import.meta.url),'utf8');
  const copy=workflow.match(/destination: \.\/build\/jekyll-output\n\s*- name: Copy rendered pages to a runner-owned directory\n\s*run: ([^\n]+)/);
  const optional=workflow.match(/- name: Add the dated research ranking to this edition\n\s*run: \|\n([\s\S]*?)(?=\n      - )/);
  assert.ok(copy&&optional&&copy.index<optional.index);
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'jekyll-handoff-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  fs.mkdirSync(path.join(root,'build/jekyll-output/assets/css'),{recursive:true});
  fs.mkdirSync(path.join(root,'site-content'));
  fs.writeFileSync(path.join(root,'build/jekyll-output/index.html'),html);
  fs.copyFileSync(new URL('../site-content/trending-topics.css',import.meta.url),path.join(root,'site-content/trending-topics.css'));
  execFileSync('bash',['-eu','-c',copy[1]+'\n'+optional[1]],{cwd:root,env:{...process.env,TARGET_DATE:date}});
  const staged=path.join(root,'build/current/index.html');
  fs.appendFileSync(staged,'<!-- writer check -->');
  assert.equal(fs.readFileSync(path.join(root,'build/jekyll-output/index.html'),'utf8'),html);
  assert.ok(fs.existsSync(path.join(root,'build/current/assets/css/trending-topics.css')));
  assert.equal(fs.existsSync(path.join(root,'build/current',route)),false);
});
