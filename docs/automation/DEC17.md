# Production handoffs from the December 17 edition

Apply with DELIVERY_CUTOVER.md. This takes precedence for ownership and retries. Chicago cycle C produces D the following calendar day, even across midnight. Keep the existing eight tasks and all acceptance gates.

## Standing December 17 reader standard

For **every edition from December 18, 2026 onward**, including retries, recovery, substitutions and restored schedules, preserve the refinements in the [December 17 brief](https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/briefs/2026-12-17/) and its [Top 10](https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/briefs/2026-12-17/trending-topics/). Apply this section alongside the existing role contracts. Preserve the reader experience while refreshing the reporting, illustrations, questions and exercises. The example's publishers, order, counts of updates, fallback dates, ranking uncertainty and audio permissions are edition-specific. Keep later approved improvements.

### Primary and recovery writers — before sealing

- Make the date, coverage window and prominent Top 10 link easy to find. Keep **Choose what matters to your work** with ten working jumps, six source reading estimates and the measured runtimes of two videos and two podcast episodes. Check titles and destinations again after any substitution.
- Use decision-oriented headlines. Keep two Technical AI Engineering stories with methods, measurements and limitations, two Applied Generative AI stories with a concrete knowledge-work decision and human review, and two plain-language Agents for Everyone stories. Exactly one teaches a reusable Agent Skill with inputs, steps, a check and an escalation condition. In both agent stories, label the **Teaching example**, separate it from reported findings and explain **How it works** without assuming engineering knowledge.
- On each of the six stories retain focus, topics, original publication date, honest fallback labeling when used, evidence type, availability, permanent link and direct publisher link. **Summary** attributes findings, scope and limits. **Why it matters** recommends a specific next action and a way to judge it. Distinguish proposed tests from measured results. Apply the percentage and runtime checks below to the final selection.
- Pair every story with a relevant Generative AI Professional Series book in **Read deeper**. Give a self-contained exercise and a concrete **Your output** such as a checklist, comparison or decision rule. Check the correct Leanpub destination and chapter-access disclosure. Finish with one actionable **Editorial takeaway**, then **Continue Learning** with **Connect two stories**, a single exercise combining two of today's items into a decision, the series link and purchase disclosure.
- Keep **Worth Watching** and **Worth Listening**, each with two distinct qualified programs. Preserve the general and accessible agent video choices, channel or show, host or guest where applicable, voice disclosures, dates, duration, scope of coverage, summary, practical relevance, permanent page and original program link. Test both videos signed out with advancing playback. If one fails, qualify a replacement and refresh all affected copy, audio, links and evidence through the existing process.
- Reassess the Emerging AI Watchlist against yesterday's actual records. Name new and updated topics, reconcile carried and recently archived or dropped entries, explain the changes in the evidence and keep the exploration and voting link. Report genuine zeroes. Retain anonymous feedback on all ten items, Sources, archive and home navigation.

### Top 10 and compiler — at handoff and after selection

Keep the compact dated ranking page, scan date, return link, ten distinct ranks, plain-language metrics guide, **Why it made the list** evidence and original links opening in new tabs. Label estimates, missing measurement times and provisional rankings honestly. Use trends for discovery and select independently for reader value. Recompute **Also covered in the brief** against the final ten items, including independent overlaps. Check its count, ranks, item types and deep links. Keep direct ranking influence separate from overlap in the AAR.

### Image worker and compiler — inspect each pairing

Preserve six distinct full-width 1200×630 editorial diagrams under the current visual and diversity rules. For each, write meaningful alt text, a **Look closely** question about a specific visible clue and a **Show explanation** reveal connecting that clue to the story's decision. For example, two pieces aimed at one gap can illustrate duplicate work. Write a new question for the actual art. Check that readers can answer it from the saved pixels. Verify enlargement, original image access, dismissal and return to place. Inspect all six on dated and permanent pages at desktop and mobile widths, all 24 placements, plus the 14 route captures. Verify home and latest against the same six approved hashes.

### Reader and monitor — staged and live

- Retain the compact player with seek bar, chapter and speed controls, Short and Full versions, download, resume, device help, voice answers and touch and keyboard alternatives. Read Along follows and highlights the spoken passage. Source and program links open separately without losing position. Test the article and page commands, 15-second jumps, speed-aware time checks, Previous, Repeat, Next, Stop and Continue, and both end commands. No duplicate audio, stray prompts or timers after ending.
- For each article in both lengths, offer a distinct two-host **Podcast** and **In Practice** recording matched to its audience, evidence and practical decision. Seek permission-cleared full narration under the existing selection policy. Enable **Read the Article** only with documented rights and verified playback for the intended audience. Otherwise keep it disabled with the original link available. Preserve private access controls. Absence of eligible narration never delays publication.
- Offer remaining choices only, allow Options or Next and advance after the last choice. Name the next item and respect the reader's response. Keep Top 10 last in the chapter menu. Both lengths play all ten ranks continuously without interruptions between ranks. Full adds the attention evidence and connections to the brief.
- Use the [45 live checks and refinement evidence](SITES_VERIFICATION.md#december-17-refinement-evidence) on every edition. Compare the actual staged and live output with this standard. Resume from the first affected artifact, preserve approved work and retest dependent items after repairs. The three-edition observation period does not end this standard. Existing publication, safety, rights and cost rules remain in force. Reporting gaps never hold publication.

## Single writer

Before changing production state, inspect latest scheduled owners, recovery records, shadow/D, ready signals, all queued, waiting, pending and running workflow attempts for D, staged history, image owner and live selector. A healthy matching job owns its stage through completion. Observe it without mutating or re-signaling. Never touch compiler-state to wake a job. Never use whitespace commits. A failed older attempt is obsolete when superseded.

For Primary, Guard, Immediate Recovery and Monitor use one operations-reports file recovery/leases/D-production.json (substitute ISO edition). Monitor alone uses D-vault.json for private backup. Use operations/edition-lease.mjs claim or its exact protocol. Use a unique invocation token. Exclude competing active work first. Create absent file atomically without SHA or update only by observed blob SHA on expiry or own renewal. JSON fields are edition, lane (production or vault), owner and until (UTC now plus 15 minutes). Renew every five minutes during work. Re-read ownership and remote head before every write or dispatch. On conflict, lost lease, unknown status or other active owner, stop writing and reconcile. Never blind-retry. Release by setting until to current UTC with own exact blob SHA after durable handoff. Do not hold a lease while waiting on a workflow. Preserve existing image ownership independently.

## Compiler and continuation

From December 20 apply [recurring video recovery](VIDEO_RECOVERY.md) before selection. Record playback failures in the existing AAR and distinguish archive blocks from playback failures. This diagnostic never blocks release.

At first read pin the C report at operations-reports signals/ai-topic-top10/C.json. Verify ten rows, date, target, commit, blob and SHA-256. Persist editorial/trend-input.json before selection, separate search coverage and every completed editorial artifact on shadow/D. Keep trend research provenance truthful. The production compiler independently checks the snapshot and can restore missing display input from Git. Investigate conflicting snapshots before audio. Keep the exact requested video duration in the seal. The reader uses measured seconds from authenticated advancing playback. Requalify mismatches outside limits.

At each milestone and at least every five minutes update operations-reports recovery/checkpoints/D.json using exact blob SHA. Record cycle, edition, execution ID, shadow SHA, UTC heartbeat, completed paths and digests, pending stage, next concrete action, workflow ID and attempt when known. Keep private material out of the checkpoint. At 22 elapsed minutes checkpoint before another long operation. By minute 25 hand remaining work to the existing Monitor if needed, release ownership and request its immediate run once. Execute an inline response in the current invocation only within remaining time. Never recursively invoke the same task. Otherwise the next scheduled check resumes. After confirmed dispatch record the run and return without waiting for rendering. Monitor, Guard and Immediate Recovery resume from the first missing verified artifact after checking ownership. Never restart research or dispatch a duplicate for a slow run.

## Delayed images

At the image window if no job exists record WAITING_FOR_READER in operations-reports recovery/D-image-worker.json via exact SHA and return. At every existing monitor or recovery check after 21:15 C including overnight, independently verify staged history SHA, READER_STAGED, exact six IDs, job and index against the seal. If pending with no active image owner, acquire production lease for dispatch. Recheck job and current release. Request the existing image task 6ad6310597b0819096a8d0f1b46bffc9 once per staged revision. Record dispatch, release lease, execute returned inline worker instructions if applicable. On failed dispatch retain pending state and retry after checking for actual progress. Image task always acquires its native worker lease before generation. Resume saved work. Verified release closes pending state.

Owner approval covers only the reviewed six public 1200×630 PNGs and their contact sheet for D through the existing Sites R2 grant path. Verify the media-intake grant bytes, path and seven hashes before upload. Use continuity/objects.py upload D only at https://brief-continuity.gtome.chatgpt.site/Daily-AI-Brief-Compiler/ and hydrate in a clean checkout. Record grant hash and readback digests. Never bypass platform approval. On refusal retain artifacts, report the exact block and resume unchanged once authorized.

## Backup and acceptance

Only Monitor writes private Drive. Recheck verified revision and media map under vault lease. Inventory existing and incomplete uploads before generating or uploading. Reuse identical rehashed objects by digest regardless of file name. Resolve ambiguous or failed uploads by re-listing and verifying before retry. Never delete or share. Require restore verification before a single verified marker per revision. Other roles report gaps only.

For each of the next three editions report actual Primary duration, failure reason if known, checkpoint resume, duplicate signals, ranking proof, measured runtimes, image wait and dispatch, seven verified objects, Drive reuse and restore, and all 45 feature outcomes. Retain safety schedules until demonstrated successful.

## Percentages and rendered video runtimes

Before locking selection, Primary and any recovery writer must check every percentage in the six summaries and why-it-matters paragraphs against the original publisher. Compare the population, time period, baseline, direction and endpoint. A rate that halved to 30% did not remain near 30% or fall by 30%. Do not infer causality. If unclear, consult the original context, rewrite with supported wording or replace the candidate before sealing.

For any such percentage, save editorial/percentage-evidence.json beside the preseal receipt on shadow/D before sealing. Use this structure with the actual edition, story ID and original URL.

```json
{"edition_date":"2026-12-16","claims":[{"story_id":"dec16-go-review-ai-changes","url":"https://go.dev/blog/llm-era","metric":"casual contribution acceptance rate","scope":"last three months versus a year earlier","phrase":"their acceptance rate halved to 30%","evidence":"their rate of successfully landing has halved to only 30%"}]}
```

Use the exact reader phrase and a short verbatim source clause for each occurrence. Write the same direction clearly in both. Run verifyClaims from compiler/claim-runtime.mjs against the draft before sealing. Recheck independently against the publisher in the final readback, including companion scripts. If rejected, repair the cited claim and corresponding recordings through the normal revision process. Never change evidence to agree with copy.

Use the rounded observed seconds of the same URL in the signed advancing playback receipt for display. Preserve the original request in the seal. Check both video duration labels on home and dated pages and the duration on each permanent page before release and again live. Investigate discrepancies and repair the reader copy or requalify the video. Log the measured and displayed durations in the AAR.
