# Production handoffs from the December 17 edition

Apply with DELIVERY_CUTOVER.md. This takes precedence for ownership and retries. Chicago cycle C produces D the following calendar day, even across midnight. Keep the existing eight tasks and all acceptance gates.

## Single writer

Before changing production state, inspect latest scheduled owners, recovery records, shadow/D, ready signals, all queued, waiting, pending and running workflow attempts for D, staged history, image owner and live selector. A healthy matching job owns its stage through completion. Observe it without mutating or re-signaling. Never touch compiler-state to wake a job. Never use whitespace commits. A failed older attempt is obsolete when superseded.

For Primary, Guard, Immediate Recovery and Monitor use one operations-reports file recovery/leases/D-production.json (substitute ISO edition). Monitor alone uses D-vault.json for private backup. Use operations/edition-lease.mjs claim or its exact protocol. Use a unique invocation token. Exclude competing active work first. Create absent file atomically without SHA or update only by observed blob SHA on expiry or own renewal. JSON fields are edition, lane (production or vault), owner and until (UTC now plus 15 minutes). Renew every five minutes during work. Re-read ownership and remote head before every write or dispatch. On conflict, lost lease, unknown status or other active owner, stop writing and reconcile. Never blind-retry. Release by setting until to current UTC with own exact blob SHA after durable handoff. Do not hold a lease while waiting on a workflow. Preserve existing image ownership independently.

## Compiler and continuation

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
