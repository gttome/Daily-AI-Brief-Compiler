import {openReaderLinksSeparately} from './reader-links.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const base = '/Daily-AI-Brief-Compiler/';
const title = 'Top 10 Trending AI Topics';
const sheet = 'assets/css/trending-topics.css';
const esc = value => String(value).replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[char]);
const longDate = date => new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long', timeZone: 'UTC'
}).format(new Date(date + 'T00:00:00Z'));
const stamp = value => createHash('sha256').update(value).digest('hex');
const emblem = '<svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 44 32 10 17-10M6 39l31 10 13-8M5 33l27-16 21 7-18 18zM15 32l14 4m-6-9 8 2"/><circle cx="42" cy="20" r="12"/><circle cx="42" cy="20" r="8.5" stroke-width="1"/><path d="m50 29 11 12-3 3-11-13"/></svg>';

function sourceUrl(value) {
  try {
    const url = new URL(value);
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) return url;
  } catch { /* Missing or unusable citation. */ }
  return null;
}

// A pinned benchmark can verify the same event as the moving citation.
// Require an independent observation. This never creates a selection mapping.
function observedArticle(item, topic, observations, searches) {
  if (item.format !== 'Article' || !item.topicId || item.topicId !== topic.topic_id ||
      !Number.isInteger(item.rank) || item.rank !== topic.rank ||
      !Array.isArray(observations) || !observations.some(m =>
        m?.relationship === 'discovery_unknown' && m.topic_id === item.topicId &&
        m.item_id === item.id && m.url === item.source)) return false;
  // A verified primary text may differ from the ranked reporting. Require
  // a verified source read, an explicit same-event reason and an exact
  // claim citation in the dated article search. Never infer discovery.
  const source = sourceUrl(item.source);
  if (source?.protocol === 'https:' && source.hostname !== 'github.com' &&
      item.reviewed && observations.some(m => m?.relationship === 'discovery_unknown' &&
        m.topic_id === item.topicId && m.item_id === item.id && m.url === item.source &&
        typeof m.reason === 'string' && m.reason.startsWith('Follow-up on same event. ')) &&
      Array.isArray(searches) && searches.some(s => s?.topic_id === item.topicId &&
        s.format === 'article' && s.outcome === 'searched' && Array.isArray(s.source_urls) &&
        (topic.evidence || []).some(e => e.role === 'claim_verification' &&
          sourceUrl(e.url ?? e.source_url) && s.source_urls.includes(e.url ?? e.source_url)))) return true;
  const pinned = /^(https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/blob\/)[0-9a-f]{40}(\/[\w./-]+\.md)$/.exec(item.source);
  if (!pinned || pinned[2].split('/').some(part => part === '..' || part === '.')) return false;
  const citation = pinned[1] + 'main' + pinned[2];
  return (topic.evidence || []).some(e =>
    e.role === 'claim_verification' && (e.url ?? e.source_url) === citation);
}

function editionCoverage(home, topics, input, bundle, coverage, allowObserved) {
  const date = input.edition_date;
  if (bundle.edition_date !== date) throw Error('Coverage bundle edition mismatch');
  if (coverage && (coverage.edition_date !== date || coverage.cycle_date !== input.cycle_date ||
      coverage.report_sha256 !== input.report_sha256 || coverage.source_commit !== input.source_commit))
    throw Error('Coverage mappings are for a different research report');

  const pages = new Map(), sources = new Map();
  for (const [tag] of home.matchAll(/<a\b[^>]*data-action="(?:permanent_page_clicks|source_clicks)"[^>]*>/g)) {
    const href = tag.match(/\bhref="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&');
    const id = tag.match(/\bdata-item-id="([^"]+)"/)?.[1];
    if (!id || !href) continue;
    if (tag.includes('data-action="permanent_page_clicks"')) pages.set(id, href);
    else sources.set(href, [...(sources.get(href) || []), id]);
  }
  const items = [];
  for (const [format,section] of [['Article','stories'],['Video','videos'],['Podcast','podcasts']]) {
    for (const item of bundle[section] || []) {
      const source = item.source?.url ?? item.url;
      const href = (sources.get(source) || []).map(id => pages.get(id))
        .find(url => url?.startsWith(base + section + '/' + date + '/'));
      if (href) items.push({format, source, href, title:item.headline || item.title,
        id:item.id || source, topicId:item.topic_id, rank:item.top10_rank,
        reviewed:item.source?.full_source_read === true && item.source?.read_evidence?.status === 'verified' &&
          item.source?.read_evidence?.full_source_read === true});
    }
  }
  const byTopic = new Map();
  for (const topic of topics) {
    const evidence = new Set((topic.evidence || []).filter(e => !/background/i.test(e.role))
      .map(e => e.url ?? e.source_url));
    const selected = (coverage?.selected_mappings || []).filter(m => m.topic_id === topic.topic_id);
    const links = items.filter(item => evidence.has(item.source) || selected.some(m =>
      m.url === item.source && m.format === item.format.toLowerCase() && m.item_id === item.id) ||
      (allowObserved && observedArticle(item, topic, coverage?.same_event_observations, coverage?.searches)));
    byTopic.set(topic.topic_id,links);
  }
  return byTopic;
}

function coverageLink(item) {
  return '<span class="trend-format">' + esc(item.format) + '</span> <a href="' + esc(item.href) +
    '">' + esc(item.title) + '</a>';
}

function coverageSummary(topics, byTopic, date) {
  const covered = topics.filter(topic => byTopic.get(topic.topic_id).length);
  const rows = covered.map(topic => '<li><div class="trend-crossref-topic"><span class="trend-rank">#' +
    topic.rank + '</span> ' + esc(topic.name) + '</div>' +
    byTopic.get(topic.topic_id).map(item => '<div class="trend-crossref-link">' + coverageLink(item) + '</div>').join('') + '</li>');
  return '<section class="trend-crossref" aria-labelledby="brief-coverage"><p class="trend-kicker">' +
    esc(longDate(date)) + ' edition</p><h2 id="brief-coverage">Also covered in the brief</h2><p>' +
    covered.length + ' of ' + topics.length + ' ranked topics have a matching article, video or podcast in this edition.</p>' +
    (rows.length ? '<ul>' + rows.join('') + '</ul>' : '') + '</section>';
}

// The same keys drive both the counts shown in a topic and their linked definitions.
const metricDefinitions = {
  views: 'Times the platform counted a video play or a post being seen. A YouTube video view and an X post view follow different counting rules. One person can account for multiple views.',
  points: 'The score a community platform assigns to a submission. On Hacker News, points reflect voting on the story. The number of people who read it is unknown.',
  comments: 'Comments recorded under the item, including replies when the platform includes them. One person can contribute several comments.',
  likes: 'Likes recorded on that specific post or video when the count was captured.',
  reposts: 'Times users reshared the original post through the platform’s repost feature.'
};

function metricGuide() {
  const entries = Object.entries(metricDefinitions).map(([key, definition]) =>
    '<dt id="metric-' + key + '"><strong>' + key[0].toUpperCase() + key.slice(1) +
    '</strong></dt><dd>' + esc(definition) + '</dd>').join('\n');
  return `<section aria-labelledby="metric-guide"><h2 id="metric-guide">How to read the metrics</h2>
<p>Each count belongs to the specific post, video or discussion linked beside it. The figure available at review time can include activity from earlier days. We show up to two counts per cited attention source. An omitted figure may be unavailable or left out of this summary. A displayed zero means the source reported zero.</p>
<dl>${entries}</dl>
<h3>Where the numbers come from</h3>
<p><strong>Direct observation</strong> means the researcher saw the count on the source platform. A <strong>tracker estimate</strong> comes from a third-party service. An <strong>indexed estimate</strong> comes from a previously captured listing. <strong>Recorded</strong> means the report includes a count without a more specific source label. When the measurement time is unavailable, the age of that count is unknown.</p>
<h3>Rank and confidence</h3>
<p><strong>Rank</strong> is the order in which the editors prioritized topics for research. Views, points and comments measure different things, so adding them would give a misleading total. <strong>Attention confidence</strong> expresses how strongly the available evidence supports the observation that a topic drew attention. Verifying the underlying claim is a separate editorial step.</p>
<h3>What the coverage totals count</h3>
<p><strong>Source items screened</strong> counts individual items the research team checked, including videos, documents and discussion threads. <strong>Distinct videos</strong> counts each video once. <strong>Channels</strong> counts the distinct channels behind those videos. A video can contribute to all three totals. Screening can mean checking its listing or metadata.</p>
<p>Platform definitions · <a href="https://developers.google.com/youtube/data/reference/rest/v3/videos#statistics.viewCount">YouTube video statistics</a> · <a href="https://help.x.com/en/using-x/view-counts">X post views</a> · <a href="https://github.com/HackerNews/API#items">Hacker News story scores and comments</a></p>
<a href="#topic-ranking">Back to the ten topics ↑</a></section>`;
}

function attentionNote(item, archive = false) {
  const url = sourceUrl(item.url ?? item.source_url);
  if (!url) return '';
  const source = (archive && (item.channel || item.publisher)) || item.publisher_family?.replaceAll('-', ' ') || url.hostname;
  const link = '<a href="' + esc(url.href) + '">' + esc(source) + '</a>';
  const metrics = Object.keys(metricDefinitions).filter(key =>
    Number.isFinite(item.metrics?.[key]) && item.metrics[key] >= 0).slice(0, 2);
  if (!metrics.length) return 'Coverage recorded from ' + link + '.';
  const counts = metrics.map(key => item.metrics[key].toLocaleString('en-US') + ' <a href="#metric-' + key + '">' + key + '</a>').join(' and ');
  const tracker = sourceUrl(item.measurement_source_url);
  let provenance = 'Recorded';
  if (archive && /original_platform|platform_page_as_exposed/i.test(item.provenance)) provenance = 'Recorded';
  else if (/index/i.test(item.provenance)) provenance = 'Indexed estimate';
  else if (/third.party|tracker/i.test(item.provenance)) provenance = 'Tracker estimate';
  else if (/direct/i.test(item.provenance)) provenance = 'Direct observation';
  if (tracker && tracker.href !== url.href) provenance = '<a href="' + esc(tracker.href) + '">' + provenance + '</a>';
  const scope = archive && item.scope === 'rolling topic cluster' ? ' across the tracked cluster' : '';
  const precision = archive && /round|approx/i.test([item.precision, item.review_scope, item.observation?.precision].join(' '))
    ? ', figures may be rounded' : '';
  return link + ' — ' + counts + scope + ' (' + provenance + precision + (item.source_metric_checked_at ? '' : ', measurement time unavailable') + ').';
}

// Older scans stored the observed count on the citation, in a quantity list, or in a separate snapshot.
function archiveObservations(topic) {
  const records = [...(topic.reported_metrics || []), ...topic.evidence].filter(e => e.role === 'attention');
  const observations = new Map();
  for (const item of records) {
    const source = item.url || item.video_url || item.observation?.original_url || item.source_url;
    if (!sourceUrl(source)) continue;
    const values = Array.isArray(item.metrics)
      ? Object.fromEntries(item.metrics.map(m => [m.quantity, m.value])) : item.metrics;
    const metrics = Object.fromEntries(Object.keys(metricDefinitions).map(key =>
      [key, values?.[key] ?? item.observation?.[key] ?? item[key]]));
    const counted = Object.values(metrics).some(n => Number.isFinite(n) && n >= 0);
    const record = {...item, url:source, metrics, measurement_source_url:item.measurement_source_url ||
      item.measurement_source || (item.source_url !== source ? item.source_url : undefined)};
    if (!observations.has(source) || (!observations.get(source).counted && counted))
      observations.set(source, {record, counted});
  }
  return [...observations.values()].sort((a,b) => Number(b.counted) - Number(a.counted)).map(v => v.record);
}

function topicRow(topic, matches, archive) {
  const evidence = topic.evidence ?? [];
  const observations = archive ? archiveObservations(topic) : evidence.filter(e => /attention/i.test(e.role));
  const attention = observations.map(item => attentionNote(item, archive)).filter(Boolean);
  const primary = evidence.find(e => /claim|original|primary/i.test(e.role) && sourceUrl(e.url ?? e.source_url));
  const why = archive ? [esc(topic.why_included || topic.why_now), ...attention.slice(0, 2)].join(' ') : attention.length ? attention.slice(0, 2).join(' ') : esc(topic.why_now || topic.summary);
  const links = [];
  if (primary) links.push('<a href="' + esc(sourceUrl(primary.url ?? primary.source_url).href) + '">Original source</a>');

  return '<li value="' + topic.rank + '"><h2>' + esc(topic.name) + '</h2><p>' + esc(topic.summary) +
    '</p><p><strong>Why it made the list</strong> · ' + why + '</p><p class="trend-meta">Attention confidence · ' +
    esc(topic.attention_confidence || (archive ? 'Unreported' : topic.confidence) || 'Unreported') + (links.length ? ' · ' + links.join(' · ') : '') + '</p>' +
    (matches.length ? '<div class="trend-row-coverage"><strong>Also in the brief</strong>' +
      matches.map(item => '<div>' + coverageLink(item) + '</div>').join('') + '</div>' :
      '<p class="trend-meta">No linked item in this brief.</p>') + '</li>';
}

function beforeOnce(html, marker, addition) {
  if (html.split(marker).length !== 2) throw Error('Missing or ambiguous reader anchor: ' + marker);
  return html.replace(marker, () => addition + marker);
}

export function stageTrendingTopics(root, date, input, bundle, coverage = null, { late = false, archive = false, exactSourcesOnly = false } = {}) {
  const report = input.report;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || input.edition_date !== date || report?.target_edition_date !== date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(input.cycle_date) || report.report_date !== input.cycle_date ||
      input.source_path !== 'signals/ai-topic-top10/' + input.cycle_date + '.json' || !/^[a-f0-9]{40}$/.test(input.source_commit))
    throw Error('Daily trend report identity mismatch');
  const topics = [...report.topics].sort((a,b) => a.rank - b.rank);
  if (topics.length !== 10 || topics.some((t,i) => t.rank !== i+1 || !t.name || !t.summary))
    throw Error('Expected ten distinct ranked topics with summaries');
  const edition = 'briefs/' + date + '/', route = edition + 'trending-topics/';
  const href = base + route, fullDate = longDate(date);
  const read = file => fs.readFileSync(path.join(root,file),'utf8');
  const front = read('index.html');
  const current = front.includes('data-brief-date="' + date + '"');
  if (!current && !late) throw Error('Front page is for a different edition');
  if (archive && current) throw Error('Archive release cannot change the current edition');
  const home = current ? front : read(edition + 'index.html');
  const navbar = '<li><a href="' + href + '">Trending Topics</a></li>\n            ';
  // Previously published navigation can carry an older attribute set.
  const sourceItem = /<li><a\b[^>]* href="\/Daily-AI-Brief-Compiler\/sources\/"[^>]*>Sources<\/a><\/li>/;
  const rankItem = /<li><a\b[^>]* href="[^"]*\/trending-topics\/"[^>]*>Trending Topics<\/a><\/li>\s*/g;
  const withRanking = (html, item) => {
    const clean = html.replace(rankItem, '');
    const marker = clean.match(sourceItem)?.[0];
    if (!marker) throw Error('Missing reader Sources navigation');
    return beforeOnce(clean, marker, item);
  };
  const cssLink = '<link rel="stylesheet" href="' + base + sheet + '">\n';
  const strip = '<section class="trend-strip" aria-label="Daily topic ranking">' + emblem +
    '<a class="trend-ranking-link" href="' + href + '">' + title + ' <span aria-hidden="true">→</span></a>' +
    '<span class="trend-caption">Ranked by attention across sources.</span></section>\n';
  const files = new Map();
  for (const file of [...(current ? ['index.html','latest.html'] : []),edition + 'index.html']) {
    const original = read(file);
    if (!original.includes('Daily Generative AI Brief — ' + fullDate)) throw Error('Mismatched edition in ' + file);
    let html = withRanking(original, navbar);
    if (!html.includes(cssLink)) html = beforeOnce(html, '</head>', cssLink);
    // Upgrade the existing edition strip in place when revising a published reader.
    const existingStrip = /<section class="trend-strip"[^>]*>[\s\S]*?<\/section>\n?/g;
    const matches = [...html.matchAll(existingStrip)];
    if (matches.length > 1) throw Error('Multiple ranking strips in ' + file);
    files.set(file, matches.length ? html.replace(existingStrip, () => strip)
      : beforeOnce(html, '<section class="edition-overview"', strip));
  }
  // Sources links to the same edition as the current front page.
  if (current) {
    const sources = read('sources/index.html');
    files.set('sources/index.html', withRanking(sources, navbar));
  }
  const header = home.match(/<header\b[\s\S]*?<\/header>/)?.[0];
  const footer = home.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)?.[0];
  if (!header || !footer) throw Error('Reader masthead or footer missing');
  const styles = [...home.replace(cssLink, '').matchAll(/<link rel="stylesheet" href="[^"]+">/g)].map(m => m[0]).join('\n');
  const scope = report.sample_scope ?? {};
  const coverageTotals = [['screened_source_items','source items screened'],['unique_videos','distinct videos'],['distinct_screened_channels','channels']]
    .filter(([key]) => Number.isInteger(scope[key])).map(([key,label]) => scope[key] + ' ' + label);
  const provisional = /partial|provisional/i.test(report.status + ' ' + report.ranking_status);
  const byTopic = editionCoverage(home, topics, input, bundle, coverage, !archive && !late && !exactSourcesOnly);
  const record = 'https://github.com/gttome/Daily-AI-Brief-Compiler/blob/' + input.source_commit + '/' + input.source_path;
  files.set(route + 'index.html', `<!doctype html>
<html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · ${fullDate} | The Daily Generative AI Brief</title>
<link rel="canonical" href="https://gttome.github.io${href}">
${styles}
${cssLink}</head><body><a id="skip-to-content" href="#content">Skip to the content.</a>
${withRanking(header, navbar.replace('<a ', '<a aria-current="page" '))}
<main id="content" class="main-content trend-page"><p><a href="${base + edition}">← ${fullDate} brief</a></p>
<p class="trend-kicker">Daily ranking · Research scan ${longDate(report.report_date)}</p><h1>${title}</h1>
<p class="trend-status"><strong>${archive && report.status === 'partial' ? 'Partial research coverage' : provisional ? 'Provisional ranking' : 'Research priority'}</strong> · ${archive ? 'This page preserves the order of the original scan. Topics in the same evidence band have no measured order within that band.' : late ? 'This research ranking was added after the brief was selected.' : 'The order shows where the editors looked first.'} Exact popularity across the web is unknown.</p>
${coverageSummary(topics, byTopic, date)}
${archive ? '<p class="trend-meta">Coverage links identify matching items in the published edition. ' + (exactSourcesOnly ? 'The original selection log was unavailable for this date, so links require an exact source match.' : 'Each link is supported by a shared source or a recorded selection.') + '</p>' : ''}
<div class="trend-intro"><h2>What this list tells you</h2><p>These topics drew attention across the sources we reviewed. The brief uses the list to guide its search, then independently chooses articles, videos and podcasts for their evidence and practical value. A topic can appear here even when the brief carries no story about it.</p>
<h2>How topics make the list</h2><p>We group coverage of the same event, look for the original announcement, research or program, and check for independent signs of attention such as viewing or discussion. We prioritize timely, well-supported leads and label gaps in the evidence. A large view count alone does not decide the order.</p></div>
<p><a href="#metric-guide">What do the views, points and other counts mean?</a></p>
<ol class="trend-list" id="topic-ranking">${topics.map(t => topicRow(t, byTopic.get(t.topic_id), archive)).join('\n')}</ol>
<h2>Coverage for this scan</h2><p>${coverageTotals.length ? coverageTotals.join(' · ') + '. ' : ''}<a href="${record}">Read the dated research record</a></p>
${metricGuide()}
${footer}</main></body></html>\n`);
  files.set(sheet,fs.readFileSync(new URL('../site-content/trending-topics.css',import.meta.url),'utf8'));
  const changed = [];
  for (const [file,raw] of files) {
    const content = date >= '2026-12-06' && file.endsWith('.html') ? openReaderLinksSeparately(raw,file) : raw;
    const dest = path.join(root,file);
    if (fs.existsSync(dest) && read(file) === content) continue;
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,content);
    changed.push({route:file,current_sha256:stamp(content)});
  }
  return {schema_version:'daily-compiler-trending-topics-v1',result:'PASS',edition_date:date,files_changed:changed.length,changed};
}
