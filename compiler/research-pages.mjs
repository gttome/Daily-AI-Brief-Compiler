// The December comparison is historical. The searchable inventory remains live.
const sections = {
  sources: `<section class="src-section" id="research-coverage">
<h2>How the source list grew</h2>
<p>For December 16 we added 22 sources to both the Brief and the Top 10. The same 16 article sources, two podcasts and four video channels appear in both lists. The Top 10 directory grew from 46 to 68. A new listing helps us find leads. Only measured activity can support a claim about attention.</p>
<p>On December 10, 2026, we reviewed 372 candidates, starting with 50 priority picks. We added 245 editorial sources and 32 sources for the Top 10. We held 90 for further review and found five already covered.</p>
<div class="src-scroll"><table class="src-role-table"><caption>Sources eligible for discovery in the December 10 review</caption><thead><tr><th scope="col">Coverage</th><th scope="col">Before</th><th scope="col">Added</th><th scope="col">After</th></tr></thead><tbody>
<tr><th scope="row">Articles</th><td>111</td><td>143</td><td>254</td></tr>
<tr><th scope="row">Videos</th><td>37</td><td>50</td><td>87</td></tr>
<tr><th scope="row">Podcasts</th><td>36</td><td>52</td><td>88</td></tr>
<tr><th scope="row">Top 10 research</th><td>14</td><td>32</td><td>46</td></tr>
</tbody></table></div>
<p>The editorial directory grew from 218 to 463 records. Of those, 452 were enabled and 11 were pending. Counts overlap because a source can serve several purposes. The Top 10 has a separate directory. The totals above describe the December review. The searchable directory below shows current eligibility.</p>
<p>For example, Microsoft Reactor offers workshops and Future of Agriculture brings a practitioner perspective. Discussions on Hugging Face Forums can signal interest. We look for original evidence before drawing conclusions about performance. Several sites repeating one announcement count as one source of evidence.</p>
<h3>What a media review covers</h3>
<p>A title and description help us find a lead. We look for the original program and its transcript, check the publication date and compare key claims with other evidence. When a player stalls, we try the publisher’s page and its caption or transcript controls.</p>
<p>A full transcript review means reading the entire available text and checking its coverage against the program. Automatic captions can miss names and numbers. A playback check confirms that the program advances. A complete video review also requires examining the sound and visuals throughout. We record partial reviews separately.</p>
</section>`,
  about: `<section id="research-coverage">
<h2>How we check the evidence</h2>
<p>Our December 2026 expansion more than doubled the sources available for articles, videos and podcasts. The Top 10 research list grew from 14 to 46 sources on December 10 and to 68 for December 16. The Sources page shows the full breakdown. Each day we choose which leads to investigate based on freshness, relevance and the strength of the evidence.</p>
<p>For the Top 10, we look for independent signs of attention. For the Brief, we ask what the original work established and what you can use. A widely discussed announcement may still lack independent testing.</p>
<p>For videos and podcasts, we check the original program, look for transcripts and test playback separately. Captions help us check what someone said. Visual demonstrations require a look at the video itself. You can open the original from the reader to check the context.</p>
</section>`,
  'build-your-own-brief-compiler': `<section id="research-coverage">
<h2>How to expand coverage and check media</h2>
<p>Start with a gap in your coverage. In December 2026 the Brief reviewed 50 priority candidates, then 322 more. That added 143 article sources, 50 video sources, 52 podcast sources and 32 separate Top 10 research sources. For December 16, we added 22 more sources to both lists. We count the same interview or announcement once across formats. Track how often new sources yield useful evidence.</p>
<ol>
<li><strong>Qualify the source.</strong> Record its publisher, original link, subject and evidence role. Check for duplicates and keep a reason for each deferred candidate. Rotate through underused sources.</li>
<li><strong>Verify the specific item.</strong> Match the title, date, channel and runtime. On YouTube, expand the description and look for <strong>Show transcript</strong>. Try the publisher’s episode page if the player stalls. Check the opening and closing words and look for gaps before reading the full text.</li>
<li><strong>Record what you checked.</strong> Keep separate notes for excerpts, full transcripts, playback and complete audiovisual reviews. Save a timestamp and one limitation. For a software tutorial, verify what appeared on screen before describing a successful result.</li>
<li><strong>Review the outcome.</strong> Compare sources available, sources inspected and items selected. Track independent discussion separately from evidence for a claim. Use the next review to address the biggest gap.</li>
</ol>
</section>`
};
const anchors = {
  sources: '<section class="src-section" id="source-featured">',
  about: '<h2 id="your-feedback-helps">',
  'build-your-own-brief-compiler': '<h2 id="the-adaptable-brief-compiler-architecture">'
};
export function addResearchCopy(page, input, markdown=false) {
  const anchor = markdown && page !== 'sources'
    ? (page === 'about' ? '## Your feedback helps' : '## The adaptable Brief Compiler architecture')
    : anchors[page];
  if (!Object.hasOwn(sections,page) || input.split(anchor).length !== 2 || input.includes('id="research-coverage"'))
    throw Error('Unrecognized research page or duplicate section: '+page);
  let output = input.replace(anchor, sections[page]+'\n\n'+anchor);
  if(page === 'sources') output = output
    .replaceAll('instructional videos','videos with practical or explanatory value')
    .replace('its instructional merit','its editorial value')
    .replace('recency, instructional, media-identity','recency, relevance, media-identity');
  return output;
}
