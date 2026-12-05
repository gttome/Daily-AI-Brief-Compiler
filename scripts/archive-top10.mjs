import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {stageTrendingTopics} from '../compiler/trending-topics.mjs';
import {linkReceipt} from './late-top10.mjs';
import {verifyReaderLive} from './verify-reader-live-readback.mjs';

const [action, revisionFile, root, receiptFile] = process.argv.slice(2);
const revision = JSON.parse(fs.readFileSync(revisionFile));
const dates = Object.keys(revision.editions);
const day = offset => new Date(Date.UTC(2026, 10, 3 + offset)).toISOString().slice(0, 10);
assert.deepEqual(dates, Array.from({length:32}, (_,i) => day(i)));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const git = (...args) => execFileSync('git', args, {maxBuffer:8*1024*1024});
const read = (commit, file) => git('show', commit + ':' + file);
const readJson = (commit, file) => JSON.parse(read(commit, file));

function archiveInput(date, cycle, commit) {
  const dir = 'shadow-runs/' + date + '/';
  const reportPath = 'signals/ai-topic-top10/' + cycle + '.json';
  const bytes = read(revision.reports_commit, reportPath);
  const report = JSON.parse(bytes);
  const digest = sha(bytes);
  const files = git('ls-tree','-r','--name-only',commit,'--',dir).toString().split('\n');
  const file = name => dir + 'editorial/' + name + '.json';
  const snapshot = files.includes(file('trend-input')) ? readJson(commit, file('trend-input')) : null;
  if (snapshot) assert.deepEqual(snapshot.report, report, 'Edition snapshot differs from the archived ranking');
  const ledgerFile = [file('trend-search-coverage'), file('trend-coverage')].find(f => files.includes(f));
  const ledger = ledgerFile ? readJson(commit, ledgerFile) : null;
  assert.equal(Boolean(ledger), date !== '2026-11-07');
  assert.equal(Boolean(snapshot), date !== '2026-11-29');
  const sourceCommit = snapshot?.source_commit || snapshot?.source?.commit || ledger.source_commit;
  const input = {report, source_path:reportPath, source_commit:sourceCommit,
    report_sha256:digest, edition_date:date, cycle_date:cycle};
  let coverage = null;
  if (ledger) {
    assert.equal(ledger.edition_date,date);
    assert.equal(ledger.cycle_date,cycle);
    assert.equal(ledger.source_commit || ledger.report?.source_commit, sourceCommit);
    const recorded = ledger.report_sha256 || ledger.report?.raw_sha256;
    assert.ok(recorded === digest || recorded === sha(JSON.stringify(report)), 'Unknown report digest for ' + date);
    const selected = ledger.selected_mappings.map(m => {
      const ordinal = /^topic-(\d{2})$/.exec(m.topic_id);
      if (ordinal) {
        const topic = report.topics.find(t => t.rank === Number(ordinal[1]));
        assert.ok(topic && date === '2026-11-16','Unrecognized ordinal topic mapping');
        return {...m, topic_id:topic.topic_id};
      }
      if (m.topic_id) return m;
      const outcomes = ledger.topic_outcomes.filter(o => o.candidate_ids?.includes(m.candidate_id));
      assert.equal(outcomes.length,1,'Ambiguous legacy selection for ' + m.candidate_id);
      return {topic_id:outcomes[0].topic_id, item_id:m.selected_item_id, url:m.selected_url, format:m.format};
    });
    for (const m of selected) assert.ok(report.topics.some(t => t.topic_id === m.topic_id),'Unknown selected topic: '+m.topic_id);
    coverage = {...input,selected_mappings:selected};
  }
  return {input, coverage, bundle:readJson(commit,dir+'edition-bundle.json')};
}

if (action === 'stage') {
  const changed = [];
  for (const [i,date] of dates.entries()) {
    const {input,coverage,bundle} = archiveInput(date,day(i-1),revision.editions[date]);
    const result = stageTrendingTopics(root,date,input,bundle,coverage,{late:true,archive:true,exactSourcesOnly:!coverage});
    const prefix = 'briefs/' + date + '/';
    assert.deepEqual(result.changed.map(r => r.route),[prefix+'index.html',prefix+'trending-topics/index.html']);
    linkReceipt(root,date);
    changed.push(...result.changed);
  }
  fs.writeFileSync(receiptFile,JSON.stringify({schema_version:'archive-dated-top10-v1', result:'PASS',
    files_changed:changed.length, changed},null,2));
} else if (action === 'verify') {
  const routes = new Map();
  for (const date of dates) for (const item of linkReceipt(root,date).changed) routes.set(item.route,item);
  const items = [...routes.values()];
  for (let i=0;i<items.length;i+=100) {
    const changed=items.slice(i,i+100);
    await verifyReaderLive({siteDir:root, revision:process.env.GITHUB_SHA,
      siteUrl:'https://gttome.github.io/Daily-AI-Brief-Compiler/',
      receipt:{result:'PASS',files_changed:changed.length,changed},
      fetchImpl:(url,options) => {
        const clean=new URL(url);
        clean.pathname=clean.pathname.replace(/\/index\.html$/,'/');
        return fetch(clean,options);
      }});
  }
  console.log('Verified '+items.length+' unique public routes for '+dates.length+' archived editions.');
} else throw Error('Expected stage or verify');
