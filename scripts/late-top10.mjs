import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {stageTrendingTopics} from '../compiler/trending-topics.mjs';
import {verifyReaderLive} from './verify-reader-live-readback.mjs';

const firstEdition = '2026-12-06';
const reportsRef = 'refs/remotes/origin/operations-reports';
const historyRef = 'refs/remotes/origin/shadow-pages-history';
const base = '/Daily-AI-Brief-Compiler/';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const git = (...args) => execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024});
const cycleFor = date => new Date(Date.parse(date+'T00:00:00Z')-86400000).toISOString().slice(0,10);
const brief = date => 'briefs/'+date+'/';
const ranked = date => brief(date)+'trending-topics/';

export function pendingDates(historyPaths, reportPaths) {
  const site = new Set(historyPaths), reports = new Set(reportPaths);
  return historyPaths.flatMap(file => {
    const date = /^site\/briefs\/(\d{4}-\d{2}-\d{2})\/index\.html$/.exec(file)?.[1];
    if (!date || date < firstEdition || site.has('site/'+ranked(date)+'index.html')) return [];
    return reports.has('signals/ai-topic-top10/'+cycleFor(date)+'.json') ? [date] : [];
  }).sort().reverse();
}

function pending() {
  const paths = (ref,dir) => git('ls-tree','-r','--name-only',ref,'--',dir).trim().split('\n');
  return pendingDates(paths(historyRef,'site/briefs'),paths(reportsRef,'signals/ai-topic-top10'));
}

function stage(date, root) {
  if (!pending().includes(date)) return false;
  const cycle = cycleFor(date), sourcePath = 'signals/ai-topic-top10/'+cycle+'.json';
  const commit = git('rev-parse',reportsRef).trim();
  const raw = git('show',commit+':'+sourcePath), report = JSON.parse(raw);
  if (report.schema_version !== 'daily-ai-topic-top10-v1' || report.timezone !== 'America/Chicago' ||
      report.report_date !== cycle || report.target_edition_date !== date ||
      !Array.isArray(report.topics) || report.topics.length !== 10 ||
      new Set(report.topics.map(t=>t.topic_id)).size !== 10 ||
      report.topics.some(t=>!t.topic_id || !t.evidence?.some(e=>/^https:\/\//.test(e.url || e.source_url))))
    throw Error('The dated Top 10 is incomplete or has the wrong identity: '+sourcePath);
  const ref = 'refs/remotes/origin/shadow/'+date;
  git('fetch','--no-tags','--depth=1','--filter=blob:none','origin','+refs/heads/shadow/'+date+':'+ref);
  const prefix = ref+':shadow-runs/'+date+'/';
  const bundle = JSON.parse(git('show',prefix+'edition-bundle.json'));
  const digest = sha(raw);
  const ledgerPath = 'editorial/trend-search-coverage.json';
  const hasLedger = git('ls-tree','--name-only',ref,'--','shadow-runs/'+date+'/'+ledgerPath).trim();
  const ledger = hasLedger ? JSON.parse(git('show',prefix+ledgerPath)) : null;
  // Use match evidence only when bound to these exact report bytes.
  const coverage = ledger?.report_sha256 === digest && ledger.edition_date === date && ledger.cycle_date === cycle ? ledger : null;
  const input = {edition_date:date,cycle_date:cycle,source_path:sourcePath,source_commit:commit,report_sha256:digest,report};
  // A ledger may pin an earlier commit containing the same bytes. Verify that immutable object before citing it.
  let matchedLedger = null;
  if (coverage && /^[a-f0-9]{40}$/.test(coverage.source_commit)) {
    git('fetch','--no-tags','--depth=1','--filter=blob:none','origin',coverage.source_commit);
    if (sha(git('show',coverage.source_commit+':'+sourcePath)) === digest) {
      input.source_commit = coverage.source_commit;
      matchedLedger = coverage;
    }
  }
  const receipt = stageTrendingTopics(root,date,input,bundle,matchedLedger,{late:true});
  if (!receipt.changed.some(f=>f.route===ranked(date)+'index.html')) throw Error('Missing dated page in catch-up');
  linkReceipt(root,date);
  fs.writeFileSync('late-top10-changes.json',JSON.stringify(receipt,null,2));
  return true;
}

export function linkReceipt(root,date) {
  const read = file => fs.readFileSync(path.join(root,file),'utf8');
  const dated = brief(date), ranking = ranked(date);
  const page = read(ranking+'index.html'), edition = read(dated+'index.html');
  const hasStrip = html => html.match(/<section class="trend-strip"[^>]*>[\s\S]*?<\/section>/)?.[0].includes('href="'+base+ranking+'"');
  if (!hasStrip(edition) || !page.includes('href="'+base+dated+'"') ||
      (page.match(/<li value="\d+">/g)||[]).length !== 10) throw Error('Missing dated ranking, return link, or ten rows');
  const routes = new Set([dated+'index.html',ranking+'index.html','assets/css/trending-topics.css']);
  if (read('index.html').includes('data-brief-date="'+date+'"')) {
    for (const file of ['index.html','latest.html','sources/index.html']) {
      const html=read(file);
      if (!(file.startsWith('sources') ? html.includes('href="'+base+ranking+'"') : hasStrip(html))) throw Error('Missing ranking entry on '+file);
      routes.add(file);
    }
  }
  for (const [,href] of page.matchAll(/href="([^"]+)"/g)) {
    if (href.startsWith('#') && !page.includes('id="'+href.slice(1)+'"')) throw Error('Broken fragment '+href);
    if (href.startsWith(base) && /^(stories|videos|podcasts)\//.test(href.slice(base.length))) {
      const route=href.slice(base.length);
      if (!new RegExp('^(stories|videos|podcasts)/'+date+'/[a-z0-9_-]+/$','i').test(route)) throw Error('Wrong edition for coverage link '+href);
      routes.add(route+'index.html');
    }
  }
  const changed = [...routes].map(route=>({route,current_sha256:sha(fs.readFileSync(path.join(root,route)))}));
  return {result:'PASS',files_changed:changed.length,changed};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [action,date,root,revision]=process.argv.slice(2);
  if (action==='probe') console.log(JSON.stringify(pending()));
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date<firstEdition) throw Error('Invalid catch-up edition');
  else if (action==='stage') console.log('ready='+stage(date,root));
  else if (action==='verify') {
    const report=await verifyReaderLive({
      siteDir:root,receipt:linkReceipt(root,date),siteUrl:'https://gttome.github.io'+base,revision,
      fetchImpl:(url, options)=>{
        const target=new URL(url);
        target.pathname=target.pathname.replace(/\/index\.html$/,'/');
        return fetch(target,options);
      }
    });
    console.log(JSON.stringify(report));
  } else throw Error('Unknown Top 10 operation');
}
