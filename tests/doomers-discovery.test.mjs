import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildEditorialResearchPlan} from '../operations/editorial-research-plan.mjs';
import {renderSourcesExperience} from '../compiler/source-transparency.mjs';

// https://doomers.ai/guides/best-ai-newsletters and https://doomers.ai/guides/best-ai-podcasts
// Include the contextual mentions and keep each publication's formats distinct.
const expected = {
  article: [
    'article-rundown-archive',
    'article-tldr-ai-archive',
    'article-superhuman-archive',
    'article-neuron-archive',
    'article-bens-bites-archive',
    'article-import-ai-archive',
    'the-batch',
    'article-one-useful-thing-ethan-mollick',
    'universe-20261026-every-ai-editorial',
    'article-latent-space',
    'article-ainews',
    'article-interconnects',
    'article-lennys-newsletter',
    'article-pragmatic-engineer',
    'article-stratechery',
    'article-semianalysis',
    'article-not-boring',
    'article-exponential-view',
    'article-tldr-founders',
    'article-tldr-tech',
  ],
  podcast: [
    'podcast-ai-daily-brief',
    'podcast-latent-space',
    'directory-06aa5423549ae7ab03534d6d',
    'deep-20261026-p01-lex',
    'research-20261026-p01',
    'podcast-cognitive-revolution',
    'podcast-no-priors',
    'podcast-a16z-show',
    'directory-d8bbfa9efb621702f6eb9672',
    'podcast-acquired-podcast',
    'directory-d2316acd033bdfbce6d25fa2',
    'podcast-tbpn',
    'podcast-pragmatic-engineer',
    'podcast-y-combinator-startup',
    'podcast-all-in',
    'podcast-bg2pod',
    'podcast-cheeky-pint',
    'podcast-lennys-podcast',
    'podcast-20vc',
    'podcast-sourcery',
    'podcast-this-week-in-startups',
    'podcast-sources-alex-heath',
    'podcast-sota-wives',
    'podcast-european-technology-network',
  ],
};
const registry = JSON.parse(readFileSync('config/resource-registry.json', 'utf8'));
const plan = buildEditorialResearchPlan({registry, editionDate: '2026-12-15'});
const html = renderSourcesExperience(registry);
for (const [role, ids] of Object.entries(expected)) {
  test('Doomers guide ' + role + ' sources enter discovery once and appear in Sources', () => {
    assert.equal(new Set(ids).size, role === 'article' ? 20 : 24);
    for (const id of ids) {
      const rows = plan.resources.filter(row => row.resource_id === id && row.roles.includes(role));
      assert.equal(rows.length, 1, id);
      assert.ok(html.includes(rows[0].url.replaceAll('&', '&amp;')), id);
    }
  });
}
