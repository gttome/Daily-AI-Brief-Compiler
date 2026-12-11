import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {renderSourcesExperience} from '../compiler/source-transparency.mjs';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const review = read('config/source-qualification/2026-12-10-expansion.json');
const registry = read('config/resource-registry.json');
const supplement = read('config/top10-public-directory.json');
const revision = read('config/reading-copy-revisions/2026-12-10-source-expansion.json');

test('December 10 dispositions cover each candidate and bind every editorial admission to its discovery evidence', () => {
  const rows = review.candidates;
  assert.equal(rows.length, 372);
  assert.equal(new Set(rows.map(row => row.candidate_id)).size, rows.length);
  assert.ok(rows.slice(0, 50).every(row => row.priority_wave === 'Top 50'));
  assert.ok(rows.slice(50).every(row => row.priority_wave === 'Full list'));
  const editorial = rows.filter(row => row.status === 'Qualified' && row.lane !== 'Top 10');
  assert.deepEqual(editorial.map(row => row.registry_id), revision.added_ids);
  const byId = new Map(registry.resources.map(row => [row.resource_id, row]));
  for (const row of editorial) {
    assert.ok(byId.has(row.registry_id));
    assert.match(row.evidence.url, /^https:\/\//);
    assert.match(row.evidence.date, /^\d{4}-\d{2}-\d{2}$/);
  }
});

test('the Sources page includes each Top 10 addition with its registered evidence role', () => {
  const html = renderSourcesExperience(registry);
  assert.match(html, /id="top10-source-directory"/);
  const byUrl = new Map(supplement.resources.map(row => [row.url, row]));
  for (const row of review.candidates.filter(row => row.lane === 'Top 10' && row.status === 'Qualified')) {
    const entry = byUrl.get(row.discovery_url);
    assert.ok(entry?.role, row.name);
    assert.ok(html.includes(new URL(entry.url).href.replaceAll('&', '&amp;')), row.name);
  }
});
