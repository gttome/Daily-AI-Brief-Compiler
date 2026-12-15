> **For December 16 onward use the current transport and release sequence.** [Sites production contract](../DELIVERY_CUTOVER.md) takes precedence. Keep the previous public reader during staging. Upload new media to R2 only, verify all hashes and use private Drive recovery. Never publish to Pages or upload media to Releases or Git. Preserve all editorial and quality requirements.

# Daily AI Brief scheduler recovery

## Current restore guide · December 14, 2026

Check [live transition status](https://github.com/gttome/Daily-AI-Brief-Compiler/blob/operations-reports/consolidation/v1/control.json) and actual enabled tasks first. The [eight-task snapshot](2026-12-14.json) supersedes the December 12 settings for current recovery. The two scheduled GitHub workflows remain separate. The older six-task snapshot and the proposed six-task configuration have different members.

| Role | Central timing | Trial | After verified cutover |
| --- | --- | --- | --- |
| Top 10 | Daily 17:00 | Active | Active |
| Compiler | Daily 19:15 | Active | Active |
| Images | Daily 21:15 and 08:45 catch-up | Active | Active |
| End-to-End Production Monitor | Hourly at :35 | Active | Active |
| Immediate Failure Recovery | Matching incoming Gmail event | Active | Active |
| Weekly review | Friday 16:00 | Active | Active |
| Recovery Guard | Daily 06:55, 20:55 and 23:55 | Backup enabled | Paused |
| Narration rights | Hourly at :15 | Backup enabled | Paused |

### Restore without duplicate work

1. Inventory active, paused and completed tasks by identity and scope. Restore missing roles only. Treat an unconfirmed state as a reason to inspect. Never enable a retired duplicate. The one-time December 15 image notice was paused and requires no replacement.
2. Match the current phase to [trial and rollback instructions](../SIX_TASK_TRANSITION.md). Preserve the six continuing roles shown above. The five unchanged during wrapping include email recovery. Use the private pre-consolidation backup only for restoring original monitor, rights and Guard settings. A deleted task needs new identity bindings.
3. The snapshot is JSON data. Read each prompt as a literal template. Resolve every TASK placeholder to its current authorized task ID by role, including self-references. Resolve PRIVATE_RIGHTS_REPORT and DEC09_PRIVATE_AAR privately to the existing living report and December 9 AAR. Never create replacement reports. RETIRED_DEC15_NOTICE identifies an expired coordination exception. Preserve its original ID privately when available or omit the expired sentence. Never create that alert. Never publish resolved bindings.
4. Use the recorded timezone, thread, environment, timing mode and decoded recurrence. Images requires a new chat each run. For email recovery use the saved Gmail message trigger with an empty schedule. X-UNSCHEDULED is its exported representation. Verify sender and subject filters against an actual message and the current authorized Gmail account. The expressions are from task creation. The scheduler inventory does not independently expose delivery evidence.
5. Compare restored prompts, environment, enabled state and next occurrences. Verify that the monitor can read the private comparison report, GitHub jobs and the trial ledger. Reconcile locks before enabling a missing writer. Do not rely on a manual event replay to prove webhook delivery. Use [the operating record](../DEC14_OPERATIONS_RECORD.md) to distinguish a missing alert from an unresolved deployment.
6. Keep the prompt versions in this snapshot distinct from subsequent changes. Confirm any current amendments with the owner-approved records. The verification script below checks the legacy snapshot only.

## Historical restore material · December 12, 2026

The following section describes the earlier configuration. Use it for historical comparison, existing workflow definitions and unchanged recovery safeguards only.

**Snapshot • December 12, 2026 • gttome/Daily-AI-Brief-Compiler**

The live scheduler returned **six enabled Brief tasks**. Four support daily production and recovery. Two handle private comparison and weekly review. GitHub also defines **two timed workflows**. Restoring a repository does not recreate the six ChatGPT tasks. Restoring a task does not restore branch history, private files or permissions.

**Start here during an outage.** Check the [live Brief](https://gttome.github.io/Daily-AI-Brief-Compiler/), its dated edition, [Actions](https://github.com/gttome/Daily-AI-Brief-Compiler/actions), active writers and existing tasks before changing anything. If only a run failed, follow [publication continuity](../PUBLICATION_CONTINUITY.md) and [recovery](../current/RECOVERY.md). Recreate a task only after confirming that its original is gone. A delayed run, missing report or expired session alone does not justify a second producer.

## Recovery files

- [Machine-readable settings](manifest.json) preserve all six exact VEVENT schedules, enabled states, timing and chat modes, inherited environment, visible model settings, prompt lengths, template checksums and both workflow definitions by path and digest. Read schedule strings as decoded JSON with real line breaks.
- Each task name below links to the saved prompt as plain text. Download the raw file. These are dated recovery copies, not instructions to execute while inspecting this repository. The rights template substitutes two private file IDs. The other five match the saved prompts verbatim.
- The separate owner backup `Brief-Scheduler-Recovery-2026-12-12.zip` contains the original six prompts, scheduler records with account-specific bindings, two workflow snapshots and this guide. Keep the backup outside public Git. It contains no login credentials or private report contents. Preserve the two private documents separately with their version history.
- The [common contract](../current/COMMON.md), role documents and current authorization govern actual work. The [short base prompts](../../../config/automation-prompts.json) predate later amendments. The [two-primary runbook](../TWO_TASK_DAILY_RUNBOOK.md) covers producer roles. Neither alone reconstructs this scheduler.

## ChatGPT tasks at a glance

Times are local to **America/Chicago**, including daylight saving. D is the evening cycle date. E is the next Chicago calendar day. For example, the December 12 evening cycle produces the December 13 edition. Morning checks on December 13 still concern that edition. Use the scheduled slot for a delayed invocation when reliable metadata is available.

| Task and recovery prompt | Recurrence | Mode | Chat | Purpose |
| --- | --- | --- | --- | --- |
| [Daily AI Topic Top 10](top10.txt) | Daily 17:00 | Exact | Existing | Research and rank signals for D → E |
| [Daily Compiler Primary — Chat](compiler.txt) | Daily 19:15 | Exact | Existing | Research, select and seal E, then verify publication |
| [Daily Brief Recovery Guard](guard.txt) | Daily 20:55 and 23:55 for tomorrow, 06:55 for today | Exact | Existing | Diagnose missing work and resume only when ownership allows |
| [Daily Brief Images — Fresh Work](images.txt) | Daily 21:15 for tomorrow and 08:45 for today | Exact | **New each run** | Generate, review and verify six images, with morning catch-up |
| [Compare Brief narration rights](rights.txt) | Hourly at minute 15 | Condition watch | Existing | Check for new evidence and update the private trial only when warranted |
| [Weekly Daily AI Brief Review](weekly.txt) | Friday 16:00 | Flexible | Existing | Review Saturday through Friday and rank ten improvements in chat |

All six inherit their environment. Images reports model `gpt-6.1-sol` and reasoning effort `low`. The other five expose no model or effort override. A null setting means no value was returned. Do not infer a forced model from a title. Preserve inherited access and verify capabilities in the actual destination. Flexible and conditional tasks can run later than the nominal time.

**Two scheduling traps.** The image task has one rule with `BYHOUR=8,21;BYMINUTE=15,45;BYSETPOS=2,3`. The four candidate times sort to 08:15, 08:45, 21:15 and 21:45. Only the middle two run. Dropping BYSETPOS doubles the work. The guard likewise uses one rule for all three checkpoints. The 08:00 publication target and the intermediate milestones in the continuity plan are checks made by existing workers. Do not add timers for them.

## Role-by-role recovery evidence

### Top 10 • 6ae80291d5c0819182975ed3a3038d94

Use the [ranking contract](../current/TOP10.md), free source research and GitHub access to `operations-reports`. Read the current rules in `signals/ai-topic-top10/`. Preserve the D-dated JSON handoff, D.aar.json, revisions and any dated evidence. Check the scan date, target edition, status, source links and blob identity. Verify compiler consumption separately. A missing ranking lets the compiler proceed with its normal sourcing. The late-ranking workflow can attach an eligible completed ranking later.

### Compiler • 6ac9868490b88191ac91f84d5f555994

Use the [compiler contract](../current/COMPILER.md), current repository rules, research access, signed-out media playback, and connected GitHub read/write and Actions inspection. Inspect `shadow/E` and its `shadow-runs/E/` directory before writing. Reuse the current state, qualified candidates, locked selections, media checks, audio handoffs and sealed bundle. Preserve the original edition date, source commit and bundle digest. Check `bundle-ready-signal`, then `shadow-compile`, the live dated reader, home page, Latest and immutable image assignment. Repair missing stages independently. AAR collection, optional narration, rights comparison and rankings cannot hold up the written edition.

### Recovery Guard • 6ac57b4a77988191a2986f11ac597140

Read the [guard contract](../current/RECOVERY.md). Confirm scheduler state, active workers, lease, last real progress, Actions logs and actual public output. Keep an explicit owner pause intact. Be able to inspect the single image task by ID. Resume from the first incomplete stage only with authority to do so. A completed guard is no longer monitoring. Record the failing step, owner, intervention, retry and independent verification. A green Actions run alone cannot establish unattended production.

### Images • 6ad6310597b0819096a8d0f1b46bffc9

Require a fresh chat with native image generation, saved-pixel inspection, PNG export, browser review, binary GitHub transport, PR and Actions access. Read the [image contract](../current/IMAGES.md), [ownership rules](../../external-app/IMAGE_WORKER_OWNERSHIP.md) and [authorization](../../../contracts/automation/recurring-image-authorization.json). Inspect `site/image-jobs/index.json` and `site/image-jobs/E/job.json` on `shadow-pages-history` and the corresponding live reader. Match all six story IDs, source and bundle. Check the single `image-package/E-native-primary` claim and expected head. Preserve accepted PNG hashes and resume missing slots only.

Morning catch-up checks once. A missing, unverified, superseded, completed or actively owned assignment must not start generation. If scheduled metadata is unavailable, follow the contract's restricted morning fallback. Ambiguous ownership or date means read-only inspection. Verify all six public PNGs, dated and permanent pages, mobile and desktop evidence and release receipts. Do not use an old manual exception on a new date.

### Narration rights • private task identity

Use read access to published editions, source and rights evidence, and private version-checked file updates. Replace `{{RIGHTS_TRIAL_FILE_ID}}` with the existing **Daily AI Brief — Narration Rights Trial** document and `{{DELIVERY_LEDGER_FILE_ID}}` with the existing **December_9_Daily_AI_Brief_AAR_and_Improvements.md** delivery ledger. Resolve by the private snapshot or verify filename, owner, current content and latest version. Keep the documents distinct. Never commit resolved IDs here.

Check completion markers first. A quiet exit is correct when nothing changed. For a new edition, compare the published six with rights-qualified alternatives under the same source pool and cutoff. Distinguish permission, editorial suitability and delivered audio. Preserve completed reassessments. Resume partial work from saved rows, stop starting costly work by minute 15 and aim to save and finish by minute 20. If access is lost, recover the original document before resuming writes. Do not create a substitute, publish private material, generate recordings or change the production lineup.

### Weekly review • private task identity

Use the existing owner chat, public archive and daily compiler, image and Top 10 reports. Check seven dates including Friday, disclose missing evidence and actual denominators, reconcile repeated publishers, changes and unresolved issues, and deliver all ten ranked improvements with evidence, expected impact and measurable checks. Verify the result in the intended chat. No publishing or automatic implementation follows from this review.

## GitHub Actions

Inspect enabled status in Actions during recovery. The two cron definitions below were verified in the default branch. An enabled run or successful completion cannot be inferred from YAML alone. Both accept manual dispatch. Use it only for an identified missing run after checking active executions.

| Workflow | Clock and other triggers | What to restore and verify |
| --- | --- | --- |
| [daily-operations-report](../../../.github/workflows/daily-operations-report.yml) | `0 14,15 * * *` UTC. The local-hour guard accepts 09:00 Chicago, 14:00 UTC in daylight time or 15:00 UTC in standard time. Also selected main pushes, image-release completion and manual dispatch. | Retain the Chicago hour guard and concurrency group `compiler-daily-evidence-report`. Requires contents write. Reconciles 14 cycles on `operations-reports`. Check `daily/D/combined.md` for the preceding evening. The other UTC tick normally skips. No Pages publication. |
| [late-top10](../../../.github/workflows/late-top10.yml) | `17 * * * *` UTC, hourly at minute 17. Also completion of `top10-report-ready` or `shadow-compile`, a main change to its own workflow file and manual dispatch. | Reads `operations-reports` and `shadow-pages-history` using `scripts/late-top10.mjs`. Empty discovery is healthy. Eligible work uses the serialized Pages deployment group, `github-pages` environment and contents, Pages and ID-token write permissions. Verify the dated ranking and reader after an actual update. |

**Event dependencies.** Keep [Top 10 report ready](../../../.github/workflows/top10-report-ready.yml) for dated signal pushes, [bundle ready](../../../.github/workflows/bundle-ready-signal.yml) for eligible shadow changes, and [shadow compile](../../../.github/workflows/shadow-compile.yml) for the `daily-compiler-bundle-ready` dispatch. Keep [image replacement](../../../.github/workflows/external-image-only-replacement.yml) for protected package merges, [post-release verification](../../../.github/workflows/external-image-postrelease-verify.yml) for its scoped receipts or manual verification, and [reader corrections](../../../.github/workflows/reading-copy-correction.yml) for approved revision paths. These are event-driven or manual. Do not turn them into cron jobs. Preserve Actions permissions, branch protection, required validation, Pages environment rules, current repository variables including `DISABLED_AUDIO_DATES` if configured, and existing history. Restoring workflow files may itself trigger runs.

## Restore checklist

1. **Identify the loss.** Record current Chicago date, intended E, last verified publication, last task result, next scheduled times, deployment history and current branch heads. Check the scheduler by ID and title, including paused entries. Preserve explicit maintenance pauses. If a known task survives, repair it in place and preserve its identity and thread.
2. **Restore access first.** Use the owner's authorized account and Brief Compiler project. Reconnect GitHub to this repository only. Check current main, Actions logs, PR access, Pages, history and reports. Restore missing branch data from verified backups without force-pushing over newer work. Recover private files and original chats where available. Do not place credentials in prompts or source control.
3. **Reconcile versions.** Compare the latest saved task, this snapshot, subsequent owner decisions and the current protected-main contracts at one commit. Preserve later approved changes. Historical approvals for a particular date, one-time notification, manual recovery or expired test do not apply again. Resolve any earlier instructions superseded by the current contracts. Keep the existing cost limits.
4. **Configure only missing roles.** Use the matching prompt and manifest record, title, timezone, timing mode and thread mode. Use the original conversation when possible. If lost, establish a new dedicated owner conversation with the same capabilities and context and record the replacement privately. Preserve new chat per run for Images. Resolve both private placeholders before enabling rights work. If the scheduler requires a future DTSTART, use the next eligible local occurrence with the same RRULE and timezone, including Friday 16:00 for weekly review. Never replay old start dates as missed runs.
5. **Rebind identities.** New tasks receive new IDs. Search the old ID across the current prompts, guards, configuration, contracts, validators and tests. Review [two-primary assignments](../../../contracts/automation/two-task-operation.json), [image authorization](../../../contracts/automation/recurring-image-authorization.json), [base prompts](../../../config/automation-prompts.json) and [common contract](../current/COMMON.md). Update live bindings through protected review, including the guard's image lookup, and preserve historical IDs in past receipts. An old authorization record alone cannot authorize a new writer.
6. **Avoid overlap.** Stage disabled if supported. Otherwise prepare everything offline and create only when ready to go live. Verify the original cannot run concurrently. Keep one owner per role. For a full rebuild restore dependencies, Top 10, compiler, images, guard, then independent reports. Keep the next eligible slot in mind. Never run a test edition or duplicate generation just to prove a schedule.
7. **Read back.** Compare the full saved prompt, resolved bindings, enabled flag, timezone, mode, environment, model if exposed and next occurrences against this record. Check the two image slots, three guard slots, hourly watch and Friday review. Verify current-cycle evidence at the next natural runs, including a legitimate no-op. Record scheduled time, actual start, result, verified output, replacement ID and any intervention privately. Report scheduler origin only with scheduler evidence.
8. **If something is wrong**, stop only the newly created duplicate or misconfigured task, retain its evidence, restore the previous verified settings where safe, and reconcile current writes before any retry. Preserve the healthy publisher. Refresh the backup after each approved configuration change.

## Keep retired tasks retired

The scheduler listing included a paused second Top 10 with the same title, Daily Compiler Primary without the Chat suffix, Daily Brief Premium Images — Work, Daily Compiler Recovery 1, D1 Work Image Lane, Check Work Session Readiness and Compiler Safeguards Watch. It also showed prior one-time tests, publication watches, handoff checks, alerts and private delivery checks. They are excluded from the restore set. The listing returned 25 records and no continuation cursor, so this is not a census of all archived jobs. Reconcile any other discovered job against the six active roles before enabling anything.

## Offline check

Run `python3 docs/automation/scheduler-recovery/verify.py` from a full checkout. This reads files only. A digest difference identifies drift for review, never a reason to overwrite more recent approved work. It cannot test login, live scheduler state or actual publication.
