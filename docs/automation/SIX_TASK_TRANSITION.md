# Daily AI Brief consolidation from eight tasks to six

Approved December 14, 2026 Central. The first full prospective edition is December 16. December 15 and simulations cannot count. The earliest third assessment is December 18 at 3:35 p.m. Central if three editions qualify. No calendar date forces retirement. The live phase is in [control.json](https://github.com/gttome/Daily-AI-Brief-Compiler/blob/operations-reports/consolidation/v1/control.json). D is the edition date and C is its preceding Chicago calendar date.

## Ownership

| Task | America/Chicago | Trial and final role |
| --- | --- | --- |
| Daily AI Topic Top 10 | C 17:00 | Independent discovery and ranking |
| Daily Compiler Primary — Chat | C 19:15 | Independent editorial and publication owner |
| Daily Brief Images — Fresh Work | C 21:15 and D 08:45 catch-up | Sole image worker |
| Daily AI Brief — End-to-End Production Monitor | Hourly at :35 | Direct GitHub checks, recovery, private rights comparison and completion |
| Daily AI Brief — Immediate Failure Recovery | Matching GitHub failure email | Independent event response. Keep its existing sender and repository filters |
| Weekly Daily AI Brief Review | Fridays 16:00 | Independent seven-day review |
| Daily Brief Recovery Guard | 06:55, 20:55, 23:55 | Enabled safety check through trial. Pause only on validated cutover |
| Compare Brief narration rights | Hourly at :15 | Enabled comparison fallback through trial. Pause only on validated cutover |

Normal scheduled invocations move from 55 to 28 per day, or 386 to 197 per week including Friday. Email events are additional. These counts do not predict actual usage savings. The monitor covers the three former Guard windows at :35, 20 minutes earlier. Never defer a discovered failure to a window. This replaces three independent timed checks with the monitor's checks. An outage of the monitor can delay both functions. Email recovery remains independent but cannot detect every missing start.

## Operating procedure

1. Resolve current main and read [immediate recovery](IMMEDIATE_RECOVERY.md), [continuity](PUBLICATION_CONTINUITY.md), [common](current/COMMON.md) and [recovery](current/RECOVERY.md) when relevant. Use the existing monitor's full stage checks. Check task history, publication-health, continuity, actual Actions runs, image lease, release hashes and operations-reports recovery/D.json. Match edition, stage, run, attempt and time. Successful later verification supersedes stale failures. Never republish a verified release for a reporting issue.
2. The monitor owns first response when it discovers a gap. Never delay the compiler, image owner or email recovery. Coordinate via existing repository locks and version checks. Record real interventions in recovery/D.json and the AAR. Preserve checkpoint, costs, selection lock, rights, protected gates and the single image worker. Failures during an active repair require observation and evidence, not duplicate work.
3. At each monitor invocation prioritize production. Then read the existing private narration report and skip complete comparisons. For new live editions use all original comparison rules, rights evidence, editorial allocation, cutoff, novelty, reassessment, delivery and workload limits. Compare the six original selections to six slots, including honest unfilled slots. Six decisions do not imply six licensed sources. Save privately with version checks, read back and resume oldest gaps first. No article text, report contents, private identifiers, delivery links or private task prompts in the public repo. Never generate recordings or change production from the comparison.
4. During trial the old Guard still checks and immediately covers real uncovered failures. The old rights task checks the report and recent ownership before expensive work. Give the monitor its first actual opportunity after publication. If the monitor missed that opportunity, failed or left work incomplete after its bounded window, the fallback resumes safely. Fallback intervention invalidates that trial date. A read-only safety check does not. Never bypass a healthy writer or duplicate research. Non-trial backlog stays covered.
5. After transition the monitor keeps both responsibilities and the existing triggers of the other five tasks remain unchanged. Preserve enabled backups until all evidence passes. If a single consolidated invocation cannot perform both roles, prioritize publication, record the gap and keep or restore backups.

## Trial records

Use branch operations-reports under consolidation/v1/. Start with control.json and read it fresh before any transition. Never store evidence on main or in the rendered site. Create dated records only for real events. Use compare-and-swap on existing files. Re-read after writing. Never overwrite other owners. When evidence cannot be saved, retain all eight tasks. Do not write hourly no-op records.

- At the first actual monitor examination in each window create D/evening.json (C 20:30–21:29), D/late.json (C 23:30–D 00:29) and D/morning.json (D 06:30–07:29). Record observed ISO timestamp with offset, edition, check name, outcome, examined revision and public evidence references. A blocked check must be followed through and resolved. Never backfill unobserved checks.
- On verified private readback write D/rights.json with only edition, owner, observed time, six-row count and verification boolean. Log backup use in D/fallback-guard.json or D/fallback-rights.json and any collision in D/duplicate.json. Check actual run history and the report privately as well. Absence of a file alone proves nothing.
- At or after D 15:00 Central, assess once using the latest actual evidence, including all work through the morning catch-up. Save D/result.json and a concise reason. Count only a release verified by D 08:00, verified reader routes, media, Watchlist, linked Top 10, six exact live approved images, 24 visual checks, closed AAR and no unresolved incidents. Advisory research quality stays visible without being a new publishing gate. Require both monitor-owned duties including same-edition private readback by 15:00, three guard windows, no backup intervention, no duplicate work and no manual rescue. A failed or unproven date breaks the streak. Do not retroactively invent a pass. Continue until three adjacent dates pass.
- The result schema is defined by [the read-only validator](check_six_task_trial.py). Include edition (YYYY-MM-DD), result (PASS or FAIL), assessed_at, published_at (complete public release), rights_at, evening, late and morning with explicit UTC offsets, rights_rows, image_count, visual_checks, rights_owner and guard_owner (monitor), booleans reader, media, watchlist, top10, images, review, aar, rights_readback, no_duplicate, no_fallback, no_open_blocker and public evidence pointers reader_ref, images_ref, aar_ref, monitor_ref. A failed result may omit unknown fields. Never guess timestamps.
- Use Python 3.11+ with Chicago timezone data. Run `python docs/automation/check_six_task_trial.py FIRST.json SECOND.json THIRD.json` on the latest three due dates oldest first. Use only the reviewed version from this PR or apply equivalent strict checks directly. HOLD, missing proof, invalid data, changed owner instructions or failed recheck means no cutover. ELIGIBLE_FOR_RECHECK alone never authorizes retirement. Verify references against authoritative records and check that no newer failed date exists.

## Cutover and rollback

Only after three consecutive verified passes, update control.json from TRIAL to READY with three dates and result references. Before pausing either backup verify the six surviving tasks enabled, exact trial identities, healthy monitor, no active competing writers, no open blockers, no intervening failures and unchanged owner authorization. Pause only the two named legacy schedules. Each backup may pause itself on its next eligible invocation if coordinated updates are unavailable. Do not delete. Confirm both paused by fresh readback before marking SIX. Report actual outcome, three evidence links and continuing services. If an update fails or the pair cannot converge within one guard interval, restore both enabled, verify and record HOLD. Never report success on partial cutover. A recovery interruption overrides cutover.

For missed coverage, duplicate writes, failed private access, renewed timeouts, a sustained monitor outage or owner direction, roll back promptly. An operator can do this even if the monitor itself is unavailable.

1. Set control phase to ROLLBACK with timestamp and reason using the current blob SHA. Stop new consolidated rights work. Preserve in-flight locks, private report versions, prior evidence and verified site. Re-enable both original tasks at their original times above. Never create a second copy of a task that still exists.
2. Restore the three original prompts from the private backup **Brief_PreConsolidation_20261214.json**. Alternatively extract the original text between the exact standalone markers BEGIN ORIGINAL TASK and END ORIGINAL TASK from each wrapped prompt, dropping only the separator newline at each boundary. Verify the SHA-256 of the original UTF-8 text before restoring. Preserve any later authorized changes. Retain the original IDs, inherited environments, timing modes, time zone and schedules. Leave the other five untouched.
3. Verify eight enabled tasks, original schedules, next runs and no double writers. Check publication and the next private comparison. Log the rollback and evidence. Restart a trial only after fixing the cause and obtaining approval. Never roll back public content for a scheduler change.

| Original prompt | SHA-256 |
| --- | --- |
| Monitor | 6e3c8e77ba16c84a768b973c41a3834c881e80e9f82263fba45ee5042d8d4eef |
| Guard | 93a9bd0b97b396e47ae7bff1dd28936141048f63b1f76b7e6f3dad6bea3289f5 |
| Rights | 028a9e7d6f316ee6a79cdd5e70218bd9eb656db76c3f52e6ac663cf8709364d6 |

The private backup contains the exact three pre-change configurations. GitHub intentionally excludes private file references and task IDs. The ledger is operational evidence, not a credentials store. Existing published content, deployment workflows and subscriptions are unchanged.
