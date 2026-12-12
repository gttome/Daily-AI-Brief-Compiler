# Semantic Producer Contract

For new editions follow the [December 12 publication and recovery rules](automation/PUBLICATION_CONTINUITY.md). Preserve the current checkpoints, keep optional reporting separate and use existing workers and budgets.

The Daily Compiler uses one semantic producer for EDITORIAL, CONTENT and the semantic image specifications needed by IMAGES. D1 delegates visual generation/acceptance to a fresh cloud Image Studio and exact-byte repository transport to a narrow Work Cloud Porter. GitHub owns deterministic integrity validation and compilation. The producer operates only in `gttome/Daily-AI-Brief-Compiler`.

## Edition narration from December 7, 2026

Apply the [one publicly readable original goal](automation/current/COMPILER.md) after choosing six provisional articles and before locking them. Keep the six when any qualify. At zero, search the registered article sources for a qualified replacement for the lowest-value compatible slot. Publish on schedule even if none qualifies.

The existing publisher generates Short and Full recordings of the Brief from the final edition. During normal source review, check that each article URL opens the selected item. For each source whose full text may be recorded and distributed, include the approved text and permission evidence in `shadow-runs/YYYY-MM-DD/editorial/reader-sources.json` on the same run branch before signaling the sealed edition. Use the final permanent feedback story ID (for example, `dab-story-compiler-YYYY-MM-DD-<story slug>`) and the exact publisher URL. Only include complete, verified article passages. The Compiler can narrate its own summaries for every story regardless of full-source availability.

```json
{"edition_date":"YYYY-MM-DD","articles":{"<feedback story ID>":{"url":"https://publisher.example/article","public_narration":true,"permission":"Documented public narration and distribution permission, reference and required credit","paragraphs":["First full passage.","Next full passage."]}}}
```

Set `public_narration` to true only after verifying the specific grant for public distribution. Omit it or set it to false for private-only recordings. Never include material whose terms do not permit the editorial handoff. Only a completed public recording enables Read article. The publisher prioritizes public originals within the existing rendering time limit.

The existing publication build encodes cleared full articles in Kokoro Heart before activating the reader. From the December 8 edition, full source MP3s go into the owner’s encrypted player in the same Pages release. Both Brief lengths retain their ordinary listening controls. Supply source text in the public editorial handoff only when its terms permit that handoff, narration and encrypted delivery. Record required credit and notices in the narrated passages. The build uses the owner’s public encryption key. Keep the owner’s unlock code outside all branches, logs and site files. Each completed article can publish independently of the other five. Review all six outcomes in the readiness receipt. Investigate any cleared input reported as `recording_incomplete`. The same-run `compiler/verified-article-audio.json` receipt records the successful live byte check.

Record the reader result, six per-article outcomes and private_source_recordings count from `briefs/YYYY-MM-DD/audio/readiness.json` in the edition AAR. An absent receipt means audio was unavailable. To withdraw the player for one edition, add its ISO date to the repository Actions variable `DISABLED_AUDIO_DATES` and use the ordinary reader rebuild for that edition. The written Brief remains available.

## November 21 source qualification — first genuine November 22 intake

For editions dated November 22 onward, read `docs/source-expansion/NOV21_ALL_216_QUALIFICATION.md` alongside the current registry before EDITORIAL; consult the dated receipt `config/source-qualification/2026-11-21-all-216.json` for relevant per-source evidence rather than loading the whole development audit again. The source-only review preserves 216 records and admits 77 previously disabled sources (128 → 205 enabled); eleven reviewed exclusions remain disabled. Recalculate current totals rather than pinning future runs to these numbers. Follow exact publisher-owned feed and migrated-route evidence, keep date-only/month-only precision honest, and count corporate aliases as one original publisher family. Qualification is discovery eligibility, not fresh-item selection, substantive whole-item reading, actual playback, podcast AI share/cooldown or proof of better future outcomes. The development observations must not be copied into a later edition as that edition’s searches or preselection evidence. All existing production safeguards and the sole existing scheduled producer remain in force.

## October 26 prospective all-source coverage pilot — every enabled source accounted for

**Effective for the next ordinary 19:15 America/Chicago EDITORIAL invocation, forward-only.** After reading actual current protected `config/resource-registry.json`, enumerate every resource ID and role, including disabled records. The October 26 reference is **208 catalogued / 94 enabled / 114 disabled**; of the enabled, **83 Article/Video/Podcast** sources (56/6/21) require source-item index review and 11 other enabled research/Watchlist-only IDs require separate route accountability. Recalculate counts from live main rather than hard-code them. **Earlier instructions to prioritize 4 or 5 new sources or a bounded shortlist are not permission to omit other enabled sources from the coverage inventory.**

Read `docs/source-expansion/OCT26_ALL_SOURCE_COVERAGE_RUNBOOK.md` and the two pure coverage contracts (`operations/source-coverage.mjs` and `operations/source-item-census.mjs`). Where the existing scheduled runtime actually provides Node and public networking, run the zero-paid `scripts/source-coverage-sweep.mjs` against all enabled routes and persist its evidence on the *same current edition branch*. Do not claim it ran without an actual execution/output. Independently attempt to inspect the original item index/episode feed/channel for **all** 83 enabled content sources, recording the exact source ID, actual visit time, precise index URL, `CANDIDATES_FOUND` with dated original item evidence, `NO_ELIGIBLE_ITEMS` with real observations, or exact `ACCESS_BLOCKED`/`SOURCE_ERROR`. Do not treat a HEAD/HTTP 200 as a dated item, real full-video playback, or genuinely AI-dominant podcast audio. The `scripts/validate-source-coverage.mjs` reporting gate may claim `ALL_SOURCES_ACCOUNTED` only when every enabled route and eligible item source was actually attempted and both bound receipts pass. A skipped source must remain `NOT_CHECKED` or `NOT_VISITED`, never synthetic PASS.

**Publication-preserving pilot gate:** Do not add extra AI schedules, GitHub jobs, paid providers or open-ended polling to finish this census; do not impose a new production publication blocker until actual same-runtime exhaustive route+item coverage is rehearsed. If capability/time makes full coverage infeasible, persist the incomplete IDs, an honest `INCOMPLETE/UNKNOWN` outcome, source-yield counts actually observed and the reason; then continue the existing validated editorial publication and 21:15 image handoff without claiming all sources were examined. The owner requested complete coverage; full retrieval is **not yet proven by the registry or source-specific unit tests**. Preserve all existing 24/72/168-hour article freshness, 2/2/2 allocation and Agent Skills, video educational playback, podcast content/cooldown, full archive, publisher diversity, Watchlist and cost rules.

## October 28 full-universe source review (prospective only)

**Effective solely when `bundle.edition_date >= 2026-10-28`.** This entire section is **not operative for the October 27 edition**. Before source selection, enumerate every record in current `config/resource-registry.json` (208 as of October 26, including 114 disabled) and create a separate, truthful source-by-source coverage ledger using `operations/oct28-full-universe.mjs`. Every source must be included in the audit; disabled sources may receive research/qualification checks but are NOT authorized as publication candidates until individually admitted through normal protected source updates. Report actually attempted, blocked, unavailable and untouched IDs separately; do not turn registry membership into claimed website access.

If permitted runtime capabilities exist, attempt the public original index/route for every source and record genuine timestamps and outcomes. This is not merely the previous 83/94-source limited enabled set. Preserve article freshness, original dates, 2/2/2 allocation with one Agent Skills, real video playback, podcast program rotation/content verification and full archive reuse prohibitions. If 208 live checks cannot be made in time, report incomplete coverage honestly and continue safe eligible-source publication; do not invent success, introduce metered services, delay images or run a competing editor.

The existing October 27 run must use **unchanged** source and publication behavior. No October 27 shadow branch, previously sealed bundle, scheduled-task time or image work is changed by this prospective instruction.

## Primary and recovery behavior

For target date `YYYY-MM-DD`, inspect Compiler state first and reuse the existing execution. Recovery never allocates a duplicate execution and never redoes valid completed editorial/content work.

Accepted images are immutable. Accepted/locked image bytes and identities must be reused exactly. D0 does not lock individual images early: an individual visual PASS becomes `REVIEW_PASS_PENDING_SET`, and only a set-review PASS creates the atomic six-image `ACCEPTED_LOCKED` record.

## EDITORIAL and CONTENT

EDITORIAL persists the candidate evidence and locked six-story selection. CONTENT persists stories, media, Watchlist and book mappings. For editions dated October 14, 2026 onward, every Watchlist New, Updated, Carried Forward and Dropped item must carry three distinct evidence-grounded fields: `summary` (what the emerging capability is), `why_now` (what dated evidence changed or why the item remains/retires now), and `practical_value` (the bounded professional application or test). Each is a separately written explanatory sentence of at least seven words; no literal or near-duplicate sections. Cite the item's own evidence, never another story's fallback URL. If editorial fields are absent or repeated, repair the item before sealing the bundle. The reader adapter must not synthesize all three from `why`, `what_changed`, or `reason`. Completed semantic outputs are not replayed merely because image work is incomplete.

### Forward-only selection diversity — October 19, 2026 and later

**Before starting EDITORIAL**, read current protected-main docs/EDITORIAL-CONTRACT.md, contracts/editorial-contract.json, config/resource-registry.json and scripts/verify-media-freshness.mjs, then inspect seven previously published editions for publisher and podcast program exposure. The existing producer may use public source research and the connected GitHub integration, but must not add paid services, new automation or billable research providers.

**Articles:** Build a research shortlist across **at least eight credible publishing organizations** where qualifying items actually exist. Evaluate full articles and original dates before considering rotation. Select six original URLs with a goal of six independent publisher organizations and a hard floor of five; no one organization can supply more than two; AWS and SAP may each supply at most one. AWS's different blog departments, SAP's different newsrooms, and Google's research/cloud subsidiaries are not independently owned editorial organizations for this count. Account for the seven previous published editions when ranking otherwise comparable candidates; deliberately seek useful perspectives outside previously dominant sources. A source may be authoritative and still be unsuitable for a given edition because it adds little marginal reader value. Do not fill quotas with shallow announcements, syndicated duplicates, unverified URLs, marketing copy without concrete evidence, or late articles that fail the normal 168-hour ceiling. Keep exact 2/2/2 focus and one Agent Skills procedure.

**Podcasts:** The resource registry contains an expanded set of established programs, not a mandatory quota. Research eligible fresh episodes from a range of independent shows, with a **three-previous-published-edition hard program cooldown**, a **seven-edition preferred cooldown**, **two different shows** in today's edition, and the existing seven-edition **exact episode identity prohibition**. A different episode from a recently used program **does not** count as variety. Inspect program identity across native show titles, normalized publisher labels and stable Apple show IDs when present. Prefer source pages with actual release dates, verified runtime and accessible public episodes; don't use an old or unavailable program just to meet a numerical target.

**If candidates are insufficient:** expand investigation across the active registry and original sites, preserve the existing 24/72/168-hour article rule and the trustworthy podcast verification contract, and correct the candidate bundle **before** it is sealed. Never silently replace a podcast program with another episode from the same show, fabricate a publisher alias, or weaken an existing validator. Keep any last-good published page intact if the genuinely required evidence is missing. No historical reseal and no new owner authorization gate.

The prospective deterministic gate runs in compiler/source-diversity.mjs and scripts/verify-media-freshness.mjs using the **same existing publisher workflows**, and writes counts/show identities to the media admission receipt. Historical editions through October 18 remain valid without re-evaluation. The saved daily Compiler task must read this prospective section on each run; repository changes alone cannot modify a separately stored external task prompt.

### Marginal reader-value review — October 27, 2026 and later

**Before locking the six source-reviewed stories**, inspect the newest **seven complete published editions**, using their actual permanent story pages or canonical `data/archive-index.json`, not only today's title/URL or a publisher-rotation counter. For *each* candidate, ask: **What can a reader learn or decide after this piece that the previous seven Briefs did not already teach?** Compare the mechanism, reusable procedure, actual reader action, distinct dated evidence and limitations; record the closest prior coverage and the substantive delta in EDITORIAL research notes. A different product, publisher, publication date or source URL by itself is **not** new teaching value. Treat similarly worded Skills advice from different vendors as potential instructional duplicates.

**October 26 retrospective, forward-only:** The Microsoft "reusable Skill-authoring lab" was a different original source from the October 25 Plaud, October 23 Metis and October 22 Salesforce articles, but their generic *create/package → inspect/test → reuse* instruction offered significantly overlapping reader value. Record October 26 as a near-duplicate editorial selection without replacing its already published story or rebinding the six-image package.

**Prospective deterministic defense:** Existing `scripts/verify-media-freshness.mjs` now invokes `compiler/editorial-novelty.mjs` through **both existing protected publisher gates** for October 27+; there is no new workflow, job or paid API. It compares all six selections against original published archive summaries and rejects (a) substantially near-copied editorial explanations under different source identities and (b) generic Skill-authoring loops already taught in at least two separate editions within the previous seven published dates. The failure lists exact prior dated story routes and asks for **editorial reselection**, not cosmetic headline changes or fabricated differentiation. It emits `editorial_novelty` and closest similar articles in the existing receipt. It does **not** ban Agent Skills, genuine new domain-specific Skills, or distinct standards/governance developments merely because keywords overlap.

The mechanical gate is intentionally conservative: it cannot determine all semantic overlap or independently prove the truth of an editor's claimed novelty. The existing producer must review meaningful marginal value for **every** story, even when the machine passes, and reselect low-value near-duplicates before sealing. Preserve exactly one genuinely helpful Agent Skills item and the fixed 2/2/2 allocation. If high-quality original alternatives cannot be verified, record the evidence gap honestly rather than weakening the gate or inventing a source. Prior sealed editions and premium PNGs remain immutable; preserve the sole 19:15/21:15 scheduled tasks.

### October 26 AAR — Oct27+ distinct freshness and video teaching value

Read [approved deduplicated October 26 implementation](automation/OCT26_APPROVED_UNIFIED_AAR_INCREMENTAL.md) before EDITORIAL. The existing source-discovery gate already reviews eight original-date candidates, five publishing domains and actual compared fresher options; **do not invent fresh developments or select weak promotional content to satisfy a 24-hour quota**. For each source older than 24 hours write a genuinely **article-specific** comparative fallback rationale grounded in its distinctive evidence and decision; the new prospective validator rejects copy/paste of one identical rationale across unrelated stories. The established <=168-hour source age and full-history exact reuse gates are unchanged.

For video selection, prefer two distinct publishers with useful verified content and original-date-accurate **Evergreen** labels when appropriate. The existing six-candidate/three-publisher research and two-publisher documented exception are already enforced. From Oct27, the existing same-publisher exception must additionally show *two distinct reader learning objectives* and *two individual, distinct reasons for choosing the winners over truly reviewed cross-publisher alternatives*. Source dates, instructional substance and signed-out player acceptance are still independent checks. Do not disguise an old video as new or misreport metadata as actual playback.

After sealing, remain in the **existing** editorial invocation long enough to inspect the exact protected Actions outcome and image handoff; immediately attempt only authorized same-edition safe corrections for a failed stage. If the invocation actually terminates, GitHub cannot magically resume AI candidate research; persist the actual blocked stage and owner-dependency risk, without claims of unattended self-healing or creating another scheduled editor. Preserve the October 26 owner-initiated recovery incident as an example. No Work/Codex/TinyFish or billable APIs in unattended production.

### Watchlist research rubric — required from October 16, 2026

Read `contracts/editorial-contract.json`, `docs/EDITORIAL-CONTRACT.md`, `compiler/watchlist-rubric.mjs` and `compiler/pending-editorial.mjs` from current protected main before research. The semantic producer authors the Watchlist entries directly into `edition-bundle.json`; there is no deterministic scorer that can supply missing research. Preserve `rubric` and any `momentum` observations when copying research/content records into the final bundle. Do not copy the October 15 bundle format unchanged or reopen/reseal that historical bundle.

For **each new or materially updated** item, include exactly six `rubric` keys. Each value is `{ "score": <integer 0–5 or null>, "reason": <separately authored source-grounded explanation> }`. Each reason must contain at least seven words and 42 characters, address that criterion specifically and be distinct from the other five. Bind the assessment to the item's own dated `evidence.url` / `evidence.date` and documented source-reading observations. A source link alone is not a rationale. Do not invent observations, independent corroboration or confidence to pass validation.

| Criterion | Weight | Required assessment |
| --- | ---: | --- |
| novelty | 20% | What changes relative to the documented prior capability; bound the claim. |
| evidence | 25% | What the actual source demonstrates, verification depth and limitations. |
| independence | 15% | Independent corroborating developments; one publisher is not multiple independent sources. |
| momentum | 15% | Comparable observations over time, or explicit unknown with `score:null`. |
| relevance | 15% | A concrete professional use or bounded test supported by this topic. |
| durability | 10% | Reasons the capability may persist, with source-specific uncertainty. |

**Unknown momentum stays null for both new and updated topics.** A numeric momentum score requires `momentum.metric` naming one comparable measure and `momentum.observations` containing at least two numerical observations at distinct valid `observed_at` timestamps, each with its own HTTPS `source_url` and numeric `value`. Explain the comparison in `rubric.momentum.reason`. Multiple URLs or publication dates without comparable measurements are insufficient. An example shape is `{ "metric": "<same measured quantity and units>", "observations": [{ "observed_at": "<ISO date>", "value": <observed number>, "source_url": "<actual HTTPS evidence>" }, ...] }`; this notation is not data to paste into production.

Keep all three October 14 editorial fields and legacy `why` / `what_changed` / `reason` alongside the rubric. Do not author a public `/100` total: the reader calculates `round(sum(weight * (score ?? 0) / 5))`, without renormalizing unknown criteria. Never assign all six criteria 3/5, copy reasons or mechanically vary scores. A genuinely researched total of 60 is not itself prohibited; synthetic defaults are.

**Carried forward / dropped:** use the stable topic identity matching the current published Watchlist. Preserve its last genuinely reviewed rubric; do not rescore because the date changed. If the compiler cannot resolve a prior record, supply its genuinely reviewed rubric explicitly or research it; never invoke a legacy default. A material evidence change belongs in `updated` with six refreshed assessments, not disguised as carry-forward. The existing adapter fails closed when neither a prior topic nor a valid supplied rubric exists.

**Before sealing:** inspect each new/updated topic's six assessments and evidence; correct missing/duplicate/unsupported reasons through research. Assemble the candidate `BUNDLE_READY` files locally with the exact bundle SHA-256 in state, where Node is available, run `node scripts/validate-semantic-bundle.mjs <state.json> <edition-bundle.json>` before committing/signaling them. This calls the production deterministic validator with the normal pending-image contract; it does not publish. A connected-GitHub-only producer must inspect the same fields on exact bundle readback and retain the existing mandatory protected GitHub validation; absence of local Node is not a new host-admission gate, and must never be reported as a local validation PASS. No fixture/preview exemptions, paid APIs, validator weakening or production restarts. Normal protected compilation additionally resolves prior Watchlist identities and validates reader output. A deterministic PASS proves format/integrity, not the truth of research or successful scheduled execution.

The saved Compiler task must explicitly read this current section and enforce the October 16 gate before `BUNDLE_READY`. Repository edits do not rewrite a saved external task prompt. Preserve its existing task ID, enabled state and 19:15 America/Chicago recurrence; preserve the 21:15 image task untouched.

## IMAGES — D1 Cloud Image Studio

D1 is the target permanent reader-image path after activation.

1. The semantic producer locks six story-specific image specifications and differentiation assignments.
2. The Dot launches one fresh Image Studio cloud task by default.
3. The Studio receives image specifications and the Perfect Image standard only; repository/orchestration context is excluded.
4. The Studio generates, visually reviews and retries candidates as needed, with at most four genuine visual-quality attempts per story.
5. The Studio reviews the six-image set and locks the exact six accepted assets.
6. The Studio emits `daily-compiler-d1-image-acceptance-manifest-v1` binding each story to its cloud asset, filename, Git target path, dimensions, byte count, SHA-256, attempt and composition signature.
7. The Dot hands the six individual assets and manifest to Work Cloud. No ZIP is required.
8. Work operates only under `IMAGE_PACKAGE_INGEST`: exact-byte retrieval, structural/hash validation, Git upload, protected PR/CI/deploy/live-byte verification. Work performs no visual-quality review and no generation/editing.
9. A Work/Git/CI/deploy failure reuses the exact accepted assets. It never returns to image generation.
10. The edition can reach BUNDLE_READY only when the D1 activation and exact-byte bundle gate pass.

The image-quality authority is the Image Studio acceptance manifest. GitHub proves asset identity, not aesthetics.

## IMAGES — D0 Native Image Capsules — preserved development path

D0 is usable for reader-story generation only after its activation receipt proves P0-A through P0-F. Before activation, a D0 reader-story path remains blocked rather than pretending isolation or byte capture is proven.

For an activated D0 edition:

1. create and validate the six-image composition reservation plan;
2. create Image Packet v3 for each story;
3. find the first incomplete image operation from durable attempt files;
4. establish a genuinely fresh story-only capsule admission when generation is required;
5. generate exactly one image with built-in native ChatGPT image generation;
6. capture and persist the returned raw bytes before that capsule ends;
7. let deterministic GitHub code normalize to exact 1200x630 and produce structural evidence;
8. review the exact persisted final candidate against the packet and locked benchmark;
9. retry only a genuine rejected candidate, with a new invocation/context and at most four quality attempts;
10. after six individual passes, run Set Review v3;
11. atomically lock all six images;
12. bind exact evidence identities into the edition bundle.

A raw/final/review already persisted must be finished/reused before a new attempt is allocated. Infrastructure/capability failures consume zero visual attempts. There is no low-quality or Proposal 1R reader-story fallback.

The generator capsule sees only one story's generator projection. It does not see other stories, prior images, benchmark assets, publication state, repository paths, run IDs, recovery prose, or orchestration context.

## BUNDLE

`BUNDLE_READY` is fail-closed. A D0 edition cannot seal unless six images are atomically `ACCEPTED_LOCKED`, set review is PASS, every packet/admission/raw/final/structural/review identity validates, exact final PNGs are 1200x630, every image passes the exact-text/people/branding/benchmark requirements, set differentiation thresholds pass, and versions/cache keys/supersedes identities are complete.

After `BUNDLE_READY`, ChatGPT performs no deterministic compilation or publication work.

## Proposal 1R

Proposal 1R remains for historical/internal deterministic diagrams only. It is not an automatic reader-story fallback after D0 activation.

## Runtime software rule

No active shadow edition may modify compiler/workflow/schema code. A genuine code/platform defect preserves completed outputs and stops. Development fixes happen outside the active execution.

Forbidden: Supervisor, Watchdog Ring, writer/recovery leases, worker pools, wake PRs, continuous AI polling, runtime software repair, owner upload/manual transfer, general-purpose Work, Codex, paid model/image API, alternate account, local-computer dependency, or owner liveness prompt. The sole Work exception is D1 `IMAGE_PACKAGE_INGEST` after six images are already accepted and locked.

## Operational learning and observability

The producer and delegated cloud stages record structured timing/usage events. Every material problem is persisted as a problem-learning record with root cause, attempted fixes, actual fix, outcome, timing impact, Work/Dot impact, recurrence, permanent action and regression test. Run close produces metrics plus a post-run analysis of speed, reliability, source yield, image attempts, Work time, Dot time, CI/deploy latency and improvement opportunities.

The producer reads the extensible resource registry and records source observations for articles, videos, podcasts, Watchlist and general research.

### Full source portfolio for the next existing EDITORIAL cycle

Read the current full `config/resource-registry.json` before selecting Article, Video, and Podcast discovery routes. The October 26 reconciliation restores 204 historical role memberships and increases the v1 registry to 208 resources, of which 94 have `enabled:true`. Use the complete enabled role-matched pool as potential candidate sources, not only the five examples below. Prioritize a bounded diverse shortlist rather than mechanically fetching every publisher each night. Preserve every existing original-date, publisher-diversity, video full-playback, podcast program-reuse and editorial-value gate. The mapping and qualification receipts are in `docs/source-expansion/OCT26_FULL_SOURCE_UNIVERSE_RECONCILIATION.json`. Catalogued disabled entries remain unavailable to unattended research.

### October 26 Deep Research — existing 19:15 source sampling

The protected registry now has a **second, bounded source-discovery cohort**; see `docs/source-expansion/OCT26_DEEP_RESEARCH_1915_ADMISSION.md`. The next **already scheduled 19:15 America/Chicago EDITORIAL** invocation should read current `config/resource-registry.json` and, without creating another task, sample at most one original dated candidate item each from the five newly enabled IDs: `deep-20261026-a01-google-research`, `deep-20261026-a02-microsoft-ai`, `deep-20261026-a03-nvidia-news`, `deep-20261026-p02-data-skeptic` and `deep-20261026-v01-two-minute-papers`. Compare them with the normal incumbent shortlist, record route/item checks and honest source-observation yield, and stop investigating a route when it has no useful eligible candidate. Never force a source into the final six stories/two videos/two podcasts to make this trial look successful.

The first-wave paragraph below describes its original **zero newly enabled video routes**. This second wave adds one independent video-channel **discovery** route supported by a dated exact YouTube watch URL and an independent content index, **not** an accepted video: the signed-out full-player test remains unverified and the existing video verification gate is mandatory before any final selection. Likewise, the recent Data Skeptic example is HCI and **not** a verified AI-dominant podcast episode. Google Research and Google DeepMind are one Google publishing organization; NVIDIA News and NVIDIA Technical Blog are one NVIDIA organization. Do not use different routes as a source-diversity loophole. Three stale/irrelevant Deep Research entries are present but `enabled:false` and must not be queried during the unattended cycle. Preserve all prior source rows and existing article original-date/24–72–168-hour, full-archive uniqueness, marginal novelty, video playback, podcast show cooldown/75%-AI and editorial quota gates. **No new schedules**, images, Work/Codex/TinyFish, paid APIs or publication workflow changes. The source-yield result remains `AWAITING_NATURAL_CYCLE` until an actual existing-run receipt is read.

### October 26 source-only registry expansion — forward-looking discovery

Before EDITORIAL candidate research, inspect **current protected `config/resource-registry.json`**. For each article, video or podcast discovery pass, admit a registry row only if `enabled === true` **and** `content_types` contains the requested role; preserve its exact `resource_id`, canonical `url`, publisher/show identity and original dated item URL in the research evidence. `operations/resources.mjs:activeDiscoveryResources` exposes this same deterministic filter for local fixture validation. Rows marked `enabled:false` are **review leads, never automatic inputs** to unattended research. Do not infer health=healthy from a web-index lookup.

The October 26 bounded source addition activates three article discovery routes and one podcast discovery route on the strength of an original publisher page plus a dated sample. It activates **no new video routes** without dated, playable, independently assessed instructional items. A registry entry authorizes discovering and evaluating a candidate, **not** including that candidate in the edition. The existing article original-date/24–72–168-hour, publisher-diversity, novelty and full-archive checks, verified video/full-playback/education requirements, and podcast episode date, show-cooldown, identity and AI-content minimum continue to govern final selection without exemption. Apply existing 2/2/2 and Agent Skills quotas unchanged.

Keep normal source inspections bounded: prioritize the four newly verified routes alongside previously productive existing resources; sample relevant dated items and stop querying a source once it is empty or unproductive for the edition. Record attempted source IDs and observed outcomes using existing resource observation facilities. Do not query all disabled leads, create a crawler/schedule/paid dependency, or count a promotional library listing as an accepted video or episode. The first naturally scheduled compiler run alone can establish real unattended yield; this change does not start a run or modify either the 19:15 compiler or 21:15 image process.
 The producer also reads the future-Brief suggestion inbox before research/selection and records a resolution for each eligible suggestion.

Post-publication corrections are additive protected revisions. They do not allocate a new execution for the published edition and must preserve superseded historical artifacts.


## October 20 owner-approved improvements — October 21 onward

Read and apply [the six approved production improvements](automation/OCT20_APPROVED_IMPROVEMENTS.md). New editorial bundles require real chronology, nontechnical audience-fit evidence, video publisher variety and exact podcast episode links. New image packages require story-specific label/causal-state preflight plus canonical reviews/after-action.json and after-action.md. Preserve historical bundles and accepted PNGs. Complete actual 24-context visual QA and terminal closeout after release; never infer semantic PASS from screenshots or CI. Keep existing schedules and one worker per lane.


## October 21 owner-approved AAR hardening — mandatory for October 22+ editions

Before new source selection, read [October 21 permanent improvements](automation/OCT21_AAR_IMPROVEMENTS.md) and current compiler/media-quality.mjs alongside the editorial contract. Candidate videos now require real instructional quality_review evidence and three concrete transferable teaching points or a reproducible procedure. Candidate podcasts require timecoded editorial_segments covering >=90% of episode runtime and >=75% substantive AI share after excluding ads. The same prospective deterministic admission runs in the existing bundle-ready and Pages gates; do not borrow metadata-only evidence or invent transcripts.

The existing public browser video gate must observe both public full-program-duration players advancing for new editions; oEmbed identity-only fallback is NOT accepted after October 21. When no suitable playable educational video exists, research different candidates, preserve the last-good public Brief and keep failed admission evidence. Do not claim an unseen video was fully watched.

The image worker must record truthful UTC task-first-observed and pre-first-native-call timestamps with the exact declared observation sources in the canonical image AAR for October 22+, without inferring actual scheduler invocation time. Existing 24 actual pixel reviews remain mandatory. Both AAR renderers must report cycle-specific owner usage only with its provenance fields; otherwise display Not reported. Maintain zero added-cost production and the current 19:15/21:15 schedule.

## In Practice audio companions from December 8

Ordinary Chat writes one original, source-informed analysis for each of the six final articles during editorial research. Before marking the bundle ready, commit `shadow-runs/YYYY-MM-DD/editorial/in-practice.json` alongside the final bundle on the existing edition branch. Use the six exact feedback IDs from `compilerStoryFeedbackId(edition_date, story.id)` as the keys in `articles`, plus the top-level `edition_date`. Each entry contains the exact selected `url`, the display `publisher`, an editorial `title`, a spoken `invitation`, an on-screen `description` and an ordered `paragraphs` array. See the six different worked examples in `edition-audio/deep-dives/2026-12-07/in-practice.json`.

In the invitation, encourage reading the original using its named link, suggest a specific detail to look for, and ask whether to hear In Practice. Start the recording with the listener's decision or example. Include a source finding and its limits, a practical test and a takeaway. Write roughly 365–425 spoken words for 2–3 measured minutes in Kokoro Heart. Keep the original link invitation out of the narration. Distinguish hypothetical situations from evidence. Update the matching entry if an article changes. Run `node scripts/check-practice-handoff.mjs BUNDLE_PATH SCRIPT_PATH`. The protected publication build renders each track and invitation once and shares them across Short and Full. Full-source permission records stay separate.
