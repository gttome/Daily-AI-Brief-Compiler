import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {stageTrendingTopics} from '../compiler/trending-topics.mjs';

const date = '2026-12-24', cycle = '2026-12-23';
const base = '/Daily-AI-Brief-Compiler/';
const route = 'briefs/' + date + '/';
const link = base + 'stories/' + date + '/example/';
const repo = 'https://github.com/example/project/blob/';
const pinned = repo + 'a'.repeat(40) + '/docs/RESULTS.md';
const main = repo + 'main/docs/RESULTS.md';
const source = '<li><a href="' + base + 'sources/">Sources</a></li>';
const page = '<html><head></head><body data-brief-date="' + date + '"><header>' + source +
  '</header><h1>Daily Generative AI Brief — December 24, 2026</h1><section class="edition-overview"></section>' +
  '<a href="' + link + '" data-item-id="story" data-action="permanent_page_clicks">Story</a>' +
  '<a href="' + pinned + '" data-item-id="story" data-action="source_clicks">Original</a>' +
  '<footer class="site-footer">Footer</footer></body></html>';

function render(t, change = () => {}, options = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rank-link-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  for (const file of ['index.html','latest.html','sources/index.html',route + 'index.html']) {
    const dest = path.join(dir, file);
    fs.mkdirSync(path.dirname(dest), {recursive:true});
    fs.writeFileSync(dest, page);
  }
  const identity = {edition_date:date, cycle_date:cycle, source_commit:'b'.repeat(40), report_sha256:'1'.repeat(64)};
  const evidence = {role:'claim_verification', url:main};
  const topics = Array.from({length:10}, (_,i) => ({
    rank:i+1, topic_id:'t'+i, name:'Topic '+i, summary:'Summary', evidence:i === 3 ? [evidence] : []
  }));
  const input = {...identity, source_path:'signals/ai-topic-top10/'+cycle+'.json',
    report:{target_edition_date:date, report_date:cycle, topics}};
  const story = {headline:'Example', id:'story', source:{url:pinned}, topic_id:'t3', top10_rank:4};
  const observed = {relationship:'discovery_unknown', item_id:'story', topic_id:'t3', url:pinned};
  const coverage = {...identity, selected_mappings:[], same_event_observations:[observed]};
  change({coverage, story, observed, evidence});
  if (story.source.url !== pinned) {
    for (const file of ['index.html','latest.html',route + 'index.html'])
      fs.writeFileSync(path.join(dir, file), page.replace(pinned, story.source.url));
  }
  const before = structuredClone(coverage);
  stageTrendingTopics(dir, date, input, {edition_date:date, stories:[story]}, coverage, options);
  assert.deepEqual(coverage, before);
  return fs.readFileSync(path.join(dir, route+'trending-topics/index.html'), 'utf8');
}

test('observed pinned article appears once in the summary and once in its rank', t => {
  const html = render(t);
  assert.match(html, /1 of 10 ranked topics/);
  assert.equal(html.split('href="' + link + '"').length - 1, 2);
});

test('a moving URL alone never establishes an overlap', t => {
  for (const change of [
    x => delete x.coverage.same_event_observations,
    x => x.observed.topic_id = 't5',
    x => x.observed.item_id = 'different',
    x => x.observed.url = main,
    x => x.observed.relationship = 'other',
    x => x.story.topic_id = 't5',
    x => x.story.top10_rank = 9,
    x => x.evidence.role = 'background',
    x => x.evidence.role = 'attention',
    x => x.evidence.url = main.replace('RESULTS', 'README'),
    x => x.evidence.url = main.replace('project', 'other')
  ]) assert.ok(!render(t, change).includes(link));
  for (const flags of [{late:true}, {exactSourcesOnly:true}])
    assert.ok(!render(t, undefined, flags).includes(link));
  assert.throws(() => render(t, x => x.coverage.report_sha256 = 'wrong'), /different research report/);
});

test('existing exact citation and selection links remain independent', t => {
  for (const change of [
    x => x.evidence.url = pinned,
    x => x.coverage.selected_mappings.push({topic_id:'t3', format:'article', item_id:'story', url:pinned})
  ]) assert.ok(render(t, x => {
    delete x.coverage.same_event_observations;
    change(x);
  }).includes(link));
});

test('a reviewed primary source connects to ranked reporting without discovery credit', t => {
  const primary = ({story, evidence, coverage, observed}) => {
    story.source = {url:'https://court.example/news/ruling', full_source_read:true,
      read_evidence:{status:'verified',full_source_read:true}};
    observed.url = story.source.url;
    observed.reason = 'Follow-up on same event. Court notice confirms interim ruling.';
    evidence.url = 'https://press.example/court-story';
    coverage.searches = [{topic_id:'t3', format:'article', outcome:'searched', source_urls:[evidence.url]}];
  };
  assert.equal(render(t, primary).split('href="' + link + '"').length - 1, 2);
  for (const change of [
    x => delete x.story.source.read_evidence,
    x => x.observed.url = 'https://other.example/',
    x => x.observed.reason = 'Related topic only',
    x => x.observed.relationship = 'discovery',
    x => x.story.top10_rank = 1,
    x => x.coverage.searches[0].topic_id = 't4',
    x => x.coverage.searches[0].format = 'video',
    x => x.evidence.role = 'attention',
    x => x.evidence.url = 'https://press.example/another'
  ]) assert.ok(!render(t, x => { primary(x); change(x); }).includes(link));
  for (const flags of [{late:true}, {exactSourcesOnly:true}])
    assert.ok(!render(t, primary, flags).includes(link));
});
