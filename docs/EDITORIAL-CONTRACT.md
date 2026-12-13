# Daily Compiler Editorial Contract

For new editions follow the [December 12 publication and recovery rules](automation/PUBLICATION_CONTINUITY.md). Preserve the current checkpoints, keep optional reporting separate and use existing workers and budgets.

For source eligibility, media review scope and daily evidence scoring, follow [Source qualification and media review](automation/RESEARCH_AND_MEDIA.md). Effective December 11, 2026 for unlocked work.

This document defines reader-facing output quality, not orchestration.

## Edition

Every edition must contain exactly:

- 6 article stories
- 2 Technical AI Engineering
- 2 Applied Generative AI for Knowledge Workers
- 2 Agents for Everyone
- exactly 1 reusable Agent Skills story
- 2 verified videos
- 2 source-diverse podcasts
- 1 refreshed Emerging AI Watchlist
- reader-value book connections
- 6 accepted professional explanatory diagrams

## Freshness

1. prioritize the most recent 24 hours;
2. normal fallback through 72 hours when needed;
3. extended fallback through 168 hours / 7 days only when fresher qualifying material is insufficient and editorial value justifies it.

Use original publication date, not modification time.

## Story requirements

Each story requires a headline, source date, authoritative/credible source, professional explanatory diagram, substantive summary, Why it matters, reading-time estimate, focus/category, reader-facing topics/coverage labels where used, and permanent story route.

## Per-article audio controls

Use the owner-approved compact row on each of the six article items in every new edition. On the edition page, place it directly below the headline and the separate **Share** control, above the article body. Group the controls in this exact order and casing: **Summary**, **Read article**, **Podcast**, **In Practice**. Immediately after the buttons, show **Original · <publisher> ↗** as a separate link to that article's verified original source. Open it in a new tab without replacing the Brief or the reader. Keep the row on one line where space allows. On narrow screens, let it wrap in the same order without clipping or horizontal scrolling.

- **Summary** starts that article's Brief summary.
- **Read article** plays the full original only when public narration is cleared and a playable recording is available. Otherwise keep the button visible in its position, muted and disabled, and leave **Original** active.
- **Podcast** plays that article's original two-host Brief companion. It is distinct from the edition's featured external podcasts.
- **In Practice** plays that article's separate practical application recording.

The row acts on its own article. Preserve keyboard access and visible focus for enabled controls, the existing Short and Full reader choices and voice navigation, and the original-source actions for featured videos and podcasts. Do not add article-only buttons to those media items.

## October 13 and later reader-density requirement

The October 8, 2026 published Brief is the normative *reader-length* exemplar, not a requirement to reduce factual research or source verification. For every **new edition dated October 13, 2026 or later**, each of the six article stories must have:

- **Topics:** exactly 3 distinct concise keyword phrases, each 1–4 words.
- **Summary:** **45–60 words**, grounded in actual verified source facts.
- **Why it matters:** **32–45 words**, communicating a professional consequence or decision rather than repeating the Summary.
- **What you'll learn:** **32–45 words**, conveying a reader capability or outcome. The current canonical reader derives this block from the same story-level `why_it_matters` field, so that field's 32–45-word bound applies to both rendered sections.

These limits apply to the *reader-facing editorial text*, not full publisher reading/evidence records, underlying research capsules, image specifications, or immutable historical content. **Do not truncate using CSS or blind programmatic slicing.** Rewrite only the invalid new story while retaining the facts, citations and accepted content, before sealing its new immutable bundle.

The Release 1 validator enforces word counts and topic cardinality as a hard gate on new editions beginning October 13. The canonical homepage, dated Brief and permanent pages must show equivalent concise copy. The October 8–12 corpus remains unchanged and must never retroactively fail or be republished.

### Prospective article publisher balance — October 19, 2026 onward

The October 18 edition contained three AWS and two SAP articles out of six. This was allowed by the old distinct-URL check, because an AWS blog department and an SAP news page count as different URLs but are **not** independent publishing organizations. The same type of concentration should not recur in new editions.

For each **new** six-article edition, select for depth, factual significance, freshness and relevance while ensuring:
- **Target six different publishing organizations**, with a **hard minimum of five**. A second story from one other organization is permissible when it adds distinct evidence or substantial reader value, but no organization may supply more than two.
- **At most one AWS article and at most one SAP article.** Normalize the original source URL to the publishing organization; AWS Machine Learning and AWS Public Sector are both AWS, all SAP News domains are SAP, and Google Research/Google Cloud are Google. Rebranding a source label does not create a different publisher.
- Before locking a new selection, inspect the **seven most recently published editions** and deliberately prioritize authoritative publishers underrepresented in that period. Record the seven-edition source exposure in the release receipt, including gaps in archived evidence. These rolling counts guide editorial ranking; they never justify invented articles or manipulation of the source identities.
- Look beyond one vendor's feeds for credible source documents from independent researchers, Microsoft, IBM, NVIDIA, Databricks, Google, GitHub, Anthropic, OpenAI, open research venues and independent practitioners. Publisher-authored claims must still be represented as such; don't invent independent confirmation.
- Preserve the **2 technical / 2 knowledge-worker / 2 nontechnical-agent** allocation and **exactly one Agent Skills article**. Preserve the 24h/72h/168h freshness ladder and verified full reading evidence. An extra brand is not worth a speculative, old or irrelevant story.

The same prospective diversity check is enforced before new pending-image bundle sealing and independently in the existing bundle-ready and Pages publisher validation flow. On failure, correct only the unsealed future selection; don't relax the rule, borrow an already published article as filler, or touch a historical bundle. No new AI schedules, workflow runners or paid APIs are authorized.


### Historical article links — October 20, 2026 onward

The `Earlier Brief` panel is **opt-in, never inferred**. Do not select a prior article by category, date, or the original reader's frozen October 6 snapshot. The story-level `related_coverage` field describes the current edition and **must never be reinterpreted as evidence of a historical connection**. Without a verified historical reference, omit the panel entirely.

An optional story-level `historical_related` object may contain `url` (an exact prior `/stories/YYYY-MM-DD/slug/` route), `headline` (exact historical headline), `relationship` (`builds_on`, `contrasts`, `updates`, or `applies`), and `connection` (at least 16 meaningful words specifically explaining what the earlier article contributes). The deterministic reader verifies that the link, headline, availability and date appear in the actual prior published `data/archive-index.json` from the same Pages-history revision as the prior Watchlist. Reject a current/future link, missing archive evidence, mismatched headline, generic companion-story inventory or empty explanation. Do not invent a link to fill space; editorial review remains responsible for checking factual relevance.

Historical editions and accepted image assets stay immutable except for narrowly scoped, explicitly audited reader-text corrections. No production AI usage, new scheduler or external paid service is required.

## Media

### November 7+ complete video discovery sweep (all registered sources)

For every new edition, attempt a dated-video discovery check at **every video registry entry**, enabled or disabled, before final video selection. The snapshot as of November 6 contains 29 video sources: six enabled sources and 23 disabled qualification leads. The registered count must be derived at runtime; future additions and removals change the denominator. Planning or linking a channel directory does not count as an actual attempted inspection. Record exact source ID, timestamp, checked URL, method, outcome, any genuine candidate URLs and a specific reason in the new edition bundle's `video_source_sweep` ledger. Record access failures and no-new-video observations truthfully; never fabricate attempts or playability. The existing new-pending-editorial validator rejects incomplete preselection sweeps on November 7+ new editions. This is a source-coverage gate, not a replacement for substantive video prequalification or signed-out video playback.

**All video sources are searched as discovery/qualification leads; only actually qualified, publicly playable, editorially useful and correctly authorized videos may be selected.** The 23 disabled feeds do not become enabled or eligible for unattended selection merely because they were searched. Enable additional sources only through a separate evidence-backed, protected registry change. Preserve the exact two-video publishing requirement, original-source and full-program checks, 320px reader quality, the existing 2/2/2 allocation, immutable historical bundles and six-image process. Report 29/29 (or the later registry denominator) only when 29 genuine current-edition attempt receipts exist; do not conflate source attempts with content reviews.

### November 7+ video source-family rotation (new-edition selection)

The November 6 owner review verified that the October 29–November 6 video inventory used nine TED/TED-Ed, six PBS and three CBS family videos across 18 slots. Exact videos were not reused, but rotating individual programs inside these three families failed source variety. For newly sealed November 7+ editions, read the latest seven *published* predecessor editions before media lock. Normalize TED/TED-Ed, PBS affiliates/programs and CBS News/local affiliates to their shared publishing families. Treat use within either of the previous two editions, or three-or-more videos in the previous seven editions, as an overexposure warning requiring original-source-supported reselection and a documented evidence-backed exception only if genuinely different playable and substantive alternatives cannot be qualified. During the next three new-edition cycles, focus discovery outside TED/PBS/CBS and particularly avoid TED and PBS fallback. Do not republish historical selections, disguise a publisher alias or substitute an unplayable, promotional or irrelevant video to hit a variety target.

Use the forward-only seven-edition video family audit in the existing media-history receipt; include actual history completeness and qualifying evidence in the daily AAR. The audit is **advisory** and adds no new CI hard gate. Keep the existing six-candidate/three-original-publisher prequalification requirement, two independent selected publishers, complete content review, exact-program archive uniqueness, signed-out advancing playback and source-date/duration standards. Disabled or unverified video feeds are qualification leads, not a source of automatically accepted videos. A failure to find two compliant videos requires honest existing recovery, not lowered playback or research standards.

### October 30+ video editorial quality and publisher independence

The October 29 owner reported two same-company Workday product-configuration tutorials as promotional and low-diversity. Content/transcript review and short verified player advancement do not establish independent educational value. Follow [October 29 media incident follow-up](automation/OCT29_VIDEO_EDITORIAL_VALUE_FOLLOWUP.md).

For October 30 onward the existing preseal production evidence validator **requires two distinct original video publishers** (no same-publisher fallback), and rejects **two medium-promotional-risk videos together**. At least one independently supported low-promotional-risk video must be selected, and both must satisfy substantive editorial value, identity, playback, novelty and duration checks. The videos need not be instructional: substantive reporting, interviews, analysis, debate, research talks and credible non-promotional demonstrations are eligible. Reclassifying vendor-led product sales or proprietary software walkthroughs as low risk without true independent educational evidence is prohibited. If no such pair is genuinely available, record the exact failed gate and perform existing recovery rather than publish misleading source-diverse or playable claims. This is forward-only; October 29 stays sealed and the open reader incident cannot be marked resolved until a separately validated media-only correction actually publishes.


- 2 verified videos; target <=10 minutes, fallback <=20 minutes only when necessary.
- 2 source-diverse podcasts with verified episode identity/date/source.

### Prospective media non-repetition — October 19, 2026 onward

For every newly sealed edition, check both video identities and both individual podcast episode identities against the **seven most recently published previous Briefs** (not merely the current candidates). A reused YouTube video, podcast episode URL/Apple episode ID, or identical substantive title is a publication defect even if metadata was rechecked. **Program rotation is additional to episode uniqueness.** The two podcasts must be from two different programs, and neither program may have appeared in the **three most recently published previous editions**, even if the episode, URL or display title has changed. Prefer a **seven-edition program gap** when qualifying fresh episodes exist. Match both the normalized program/publisher label and a stable show ID (for example, Apple Podcasts show ID), not just the episode ID. Return to a high-quality program only after the cooldown. If the available pool is insufficient, expand research among verified programs rather than repeat a show by default; preserve source verification and never fabricate an episode. Past October 15–18 editions remain immutable. Source verification does not imply actual audiovisual playback. The bundle-ready and Pages workflows independently fail closed when published media history cannot be verified or an exact item is repeated. Previously published October 15–18 bundles remain immutable. Select genuinely new media; never falsify identities or disable the validation gate.
- Source links open in a new tab.

### Video editorial value and AI focus — October 22, 2026 onward

The October 21 edition was published with two videos the owner identified as low-value advertising (a 32-second product-launch montage and a 96-second branded demo), and a Reuters general-news podcast in which AI occupied only a small segment. Metadata, channel variety, public access and source dates did **not** establish reader usefulness. The [October 21 media AAR](after-action/2026-10-21-media-quality-aar.md) records the observations, replacement sources and failure analysis.

**Video admission — October 22–29 historical rule:** Originally required three teaching points or a reproducible procedure. That was a too-restrictive interpretation of the owner's October 21 complaint about advertisements and is **superseded for October 30+**. Preserve original published editions and their original evidence.

**Video admission — October 30 onward:** Choose **substantive, relevant AI videos**, not necessarily tutorials. Expert interviews, news reporting and analysis, research presentations, debates, independent explainers, conference discussions and evidence-backed demonstrations qualify when genuinely informative. Reject advertisements, marketing montages, thin product launches, undifferentiated vendor feature pitches and other low-value filler. Review the actual program or sufficiently complete original transcript/chapters, with its source, factual scope, context, limitations and specific value to readers. Record source-grounded `video_prequalification.candidates[].editorial_evidence` (or compatible older `teaching_evidence`) and `quality_review.editorial_value_basis`, plus either `editorial_relevance`/`reader_value` or compatible legacy review fields; **do not require teaching points, a procedure, a product configuration exercise or an action checklist**. Identity, original published date, source diversity, anti-ad risk and actual signed-out advancing playback remain separately required. Metadata-only discovery is not full-content or playback proof.

**Podcast admission:** Require the individual episode to be *primarily about AI*. As an editorial cutoff, at least **75% of substantive, nonadvertising episode duration** must cover AI methods, adoption, governance, practical workflows or directly supported AI developments. Substantiate the estimate from a whole-episode transcript, chapter/timecode listing or sufficiently complete listening observations; record supporting portions and any unrelated topics. A general world-news or politics digest does not qualify merely because one story mentions AI. If the AI share is unknown, research another episode rather than invent a pass. Keep program diversity and 3-edition cooldown.

**Per-item quality review:** For October 30+ videos, record editorial relevance, source-grounded substantive value, supporting content-coverage evidence, ad/promotional risk, original source/date/runtime, selection rationale, and separate content-reviewed and playback-verified scopes. Information and analysis are valid editorial value even without practical steps. For podcasts, retain original AI-majority editorial scope checks. October 22–29 historical video records used teaching-point or procedural fields; those are no longer required for new editions. Reject weak items early and research alternatives instead of filling a quota. New editorial controls are **human/producer review criteria** until a compatible deterministic validator is merged and genuinely tested; do not claim that metadata-only CI checks prove editorial usefulness.

**Exceptions:** An explicit owner-directed post-publication correction may use evergreen educational material outside the new-edition 168-hour freshness ladder, clearly label the original publication date and the evergreen purpose, and preserve the immutable original bundle/images. Original historical material remains unchanged; repairs use a protected scoped reader-only correction. The October 21 exceptions are not reusable excuses to select old media in routine future briefs.

## Watchlist

Reader-facing states: New, Updated, Carried forward. Show what changed today and explain dropped topics when applicable.

### Watchlist editorial copy — effective October 14, 2026

Every **new, updated, carried-forward and dropped** item needs three **separately authored** reader fields in the sealed edition bundle:

- `summary`: **What it is** — describe the capability, workflow or research question in ordinary language.
- `why_now`: **Why now** — name the dated verified source development, changed evidence or reason a topic is carried/dropped; do not confuse an old original publication date with a corrected page date.
- `practical_value`: **Potential value** — explain a specific plausible use, reader decision, evaluation or bounded experiment. Keep uncertainty explicit; do not invent adoption, performance or broad availability.

All three are substantive, 7+ words and not substantially overlapping. They may share technical terms but **must not restate the same evidence sentence**. This is editorial work, not deterministic template expansion. If a field is missing or repeats another, the producer must correct the semantic bundle **before publication**. Deterministic compiler and built-reader validators fail closed. No copy padding, synonym-only rewriting, identical fallback fields or degraded placeholder text. Historical content before the effective date is not retroactively invalidated.

### Watchlist evidence-weighted scoring — October 16, 2026 onward

**No generic 60/100 fallback.** Each new or materially updated Watchlist topic in the sealed edition bundle must contain a real `rubric` object. It must give a separate `{score,reason}` for each of the six criteria: **novelty (20%)**, **evidence (25%)**, **independence (15%)**, **momentum (15%)**, **relevance (15%)** and **durability (10%)**. Scores are integers 0–5 or `null` when genuinely unmeasured. Each reason must be specific, substantive and distinct from every other criterion, explaining the available original evidence and its limitations. Compute the provisional /100 research score from these weights (the reader does this automatically); do not handwrite a score.

A single original publisher source does **not** demonstrate two independent developments. Both new and materially updated topics must mark momentum unknown (`null`) unless comparable past observations are recorded in `momentum.metric` and at least two `momentum.observations` with distinct valid `observed_at` timestamps, numeric `value` and HTTPS `source_url`; do not substitute first publication date or an unrelated source as momentum evidence. A 3/5 score across all six criteria with copied reasons is a **publication defect**, not a neutral baseline. Read the source and assess each criterion independently rather than fabricate data to pass a check. Earlier original edition bundles remain immutable.

Existing carried-forward or archived topics may keep their last **genuinely reviewed** rubric until credible new evidence warrants revision. When an existing topic is updated materially, refresh its six reasons and scores alongside the dated evidence. For a post-publication score defect, use a scoped `watchlist_rubric_correction` with exact topic identifiers, original-evidence URLs and audited old scores; never recompile editorial content, replace accepted illustrations or reopen historical editions.

For corrections to an already illustrated published edition, change only the verified Watchlist reader surfaces. Preserve exact current and historical image bytes, published articles, archived source bundle, and the normal 19:15/21:15 autonomous schedules.

## Books

Mappings are for reader value, should draw across the required Generative AI Professional Series, and must contain no run/control-plane language.

## Editorial learning-value novelty — new editions from October 27, 2026

**Different publication is not necessarily different instruction.** Before selecting, compare all six reader outcomes with the last seven actual published editions, in addition to the full-history exact URL/episode/headline check. For each story assess source-backed new development, concrete new reader action, what differs from the closest earlier article, and the evidence and uncertainty behind that distinction. A vendor change, different noun in the headline, or product walkthrough repeating *create Skill → review/test → reuse* is insufficient. When marginal value is weak, choose a substantively different verified item before sealing—not a cosmetic rewrite.

The October 26 Microsoft business Skill-authoring lab overlaps the instructional value of the October 25 Plaud, October 23 Metis and October 22 Salesforce Skills stories. It is retained as an honest historical observation; no edited October 26 article/image digest, archive page, or image-job handoff is authorized by this forward-only rule.

For October 27 onward the **existing** bundle-ready and protected reader publishing workflows both run the narrowly scoped deterministic `editorial_novelty` validator inside `scripts/verify-media-freshness.mjs`. It compares against the published archive, produces auditable candidate links, and rejects high-confidence copied explanations or a generic Skill-authoring lesson taught in at least two of the past seven published editions. A keyword or topical match alone is a research lead, not proof of duplication. The actual editorial producer must still review all six individual outcomes; deterministic similarity is not an AI judgment and cannot guarantee semantic uniqueness.

Do not weaken 2/2/2, the mandatory single Agent Skills item, source reading, freshness, preservation, protected CI, or the zero-charge unattended production policy. Do not add a worker/schedule, paid semantic embedding API, image generation dependency, or changes to completed editions.

### Oct27+ research and video variety incremental controls

The October 26 unified AAR found **0/6 selected articles published within 24h** and **two evergreen videos from the same educational publisher**. Neither is automatically a policy violation: factual original publisher dates, verifiable teaching value and source-justified 72h/168h fallback outrank recency padding or promotional videos. The preexisting current source discovery, broad candidate pool, seven-edition publisher history, verified video prequalification and publisher exceptions remain in force.

New editions must document separate, source-specific freshness comparisons rather than repeating a generic fallback rationale across six different stories. A same-publisher video pair still requires the previously implemented independent cross-publisher candidate reviews and now, for October 27+, distinct substantive educational objectives and distinct comparative selection reasons for each chosen video. Two genuinely different publishers remain preferred. Preserve age-accurate **Evergreen instructional video** labels already verified on the original October 26 pages. Read [approved October 26 incremental implementation register](automation/OCT26_APPROVED_UNIFIED_AAR_INCREMENTAL.md); no additional worker, paid API, weakening of existing player checks or edits to published October 26 content.

## Images

Each of the six stories requires one professional explanatory diagram:

- approximately 1200 x 630
- white/light professional background
- textbook / consulting-report quality
- high detail and mechanism-oriented
- readable labels and clear hierarchy
- no overlapping text
- no sparse generic boxes
- visually differentiated across the set
- no people/humanoids/faces/avatars/decorative characters
- no low-quality fallback or placeholder
- exact persisted asset must be reviewed before acceptance
- an accepted immutable image is never regenerated during recovery

## Simplicity invariant

Reader quality may not be reduced to simplify production. Conversely, reader requirements may not be used as justification to reintroduce a Supervisor, Watchdog Ring, leases, 30-task orchestration, continuous AI polling, wake PRs, or runtime repair loops.


## October 20 owner-approved improvements — October 21 onward

Read and apply [the six approved production improvements](automation/OCT20_APPROVED_IMPROVEMENTS.md). New editorial bundles require real chronology, nontechnical audience-fit evidence, video publisher variety and exact podcast episode links. New image packages require story-specific label/causal-state preflight plus canonical reviews/after-action.json and after-action.md. Preserve historical bundles and accepted PNGs. Complete actual 24-context visual QA and terminal closeout after release; never infer semantic PASS from screenshots or CI. Keep existing schedules and one worker per lane.


## October 21 AAR corrective controls — effective October 22 onward

The previous subsection describes human editorial objectives; the actual new-edition deterministic schema and percentage checks are now provided by compiler/media-quality.mjs through validateMediaPrecision. Read [October 21 permanent safeguards](automation/OCT21_AAR_IMPROVEMENTS.md) for the required quality_review, substantive video evidence, three teaching points/reproducible procedure, podcast near-complete timestamp coverage and >=75% AI editorial share. These deterministic checks validate evidence structure and the declared source coverage, not the intrinsic truth of a review. The existing public video gate independently requires a duration-matched player to advance, not just metadata. Preserve both verification scopes and all already-published editions.

Image admission continues to require six accepted, hashed professional PNGs and actual 24-context pixel inspection. New image package AARs must carry executor-observed first-entry and immediately pre-generation UTC instants, not invented scheduled execution or native-provider times. Owner weekly Work usage is optional, source-bound per cycle, never estimated or carried forward. No new AI schedulers or paid workflows.


## October 23 approved forward-only hardening — October 24+ editions

Read [the nine-proposal deduplicated implementation contract](automation/OCT23_APPROVED_IMPROVEMENTS.md) before sealing an October 24 or later edition. Video research must substantiate six distinct reviewed substantive candidates across three publishers, podcast editorial form and long-episode multiple timestamp sections must be recorded, and original-source discovery must include at least eight reviewed candidates with truthful fallback decisions for items older than 24 hours. Existing actual playback, AI-percentage, rubric, human review, protected CI and historical non-repetition gates are unchanged. For image packets, retain accepted hashes and use the tighter pre-generation export-size geometry requirements. The sole scheduled workflows and zero additional-cost restrictions remain unchanged.

## Original scientific-paper inclusion — prospective quality-first cadence after November 11 AAR

For each **new** six-article edition, deliberately review original scientific-paper opportunities from the current enabled research source registry. Target **at least one qualified, original scientific-paper-led story in a rolling seven-edition window** (42 total article slots), ideally among the two Technical AI Engineering stories. It is an **editorial objective**, not an automatic quota, freshness exemption or release gate. Preserve exactly 2/2/2, one reusable Agent Skills item, six distinct reader outcomes, authoritative original reading, 24h/72h/168h provenance, original publisher variety and publication safety. Never select a weak, stale, misleading or unread study just to achieve the count. If no genuine relevant study qualifies, report specific methods/source attempts and the limitation; prioritize review again on the next edition.

Original scientific paper means a substantive source with a research question, described method and evidence, supported findings and limitations, not merely a vendor blog, press release, announcement, feature note or third-party summary. Preserve a direct primary-paper link and actual original publication date, with explicit `PREPRINT` or `PEER_REVIEWED` attribution backed by publication venue evidence; arXiv by itself is a preprint platform, not a peer-review certification. Translate technical methods and limitations into useful, understandable reader decisions and keep caveats in the Why it matters. A simple citation in an otherwise non-research story does not automatically count. Use `operations/scientific-paper-cadence.mjs` to prioritize enabled paper venues, validate dated edition receipts when available and report uncertainty where history is incomplete. The existing unified AAR includes the actual current-edition paper-led story count when such an evidence-bound receipt is supplied. Previously sealed editions remain immutable.
