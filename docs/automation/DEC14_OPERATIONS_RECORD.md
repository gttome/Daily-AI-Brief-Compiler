# December 14 operating changes and December 15 publication record

The production evening was Monday, December 14, 2026 in America/Chicago. The edition date was Tuesday, December 15. Use the edition date in branch names and the preceding scan date for Top 10. The [live edition](https://gttome.github.io/Daily-AI-Brief-Compiler/briefs/2026-12-15/) and the [scheduler trial](SIX_TASK_TRANSITION.md) have different completion criteria.

## Standing decisions

- The first participant to detect a real failure starts recovery immediately, including during a status inquiry. Never wait for the 20:55 Recovery Guard or for a second owner request. Follow [immediate recovery](IMMEDIATE_RECOVERY.md).
- Keep the compiler, image worker, Top 10 and weekly review independent. Add two complementary ways to detect failures. A matching email can start an investigation on arrival. An hourly monitor checks GitHub directly, including missed starts, stale checkpoints and failures without email. No Dot was added. Neither path guarantees continuous observation.
- The eight enabled tasks are in [the restore inventory](scheduler-recovery/README.md). The completed December 15 image notification was a temporary hourly check at :55. It was paused after verification. It is outside the eight. Other retired tasks remain paused or finished. Permanent deletion was unavailable. Do not restore stale duplicates.
- Preserve all editorial, rights, source, image, reader and deployment checks. No additional paid API, hosting or monitoring CI was introduced. ChatGPT task usage still applies.

## Recovery timeline

All times below are Central on December 14. An Actions stage label alone was insufficient to diagnose two of the failures.

| Time | Observation | Resolution or evidence |
| --- | --- | --- |
| 17:15 | Top 10 report and supplement saved. Rankings remained provisional. | [Scan evidence](https://github.com/gttome/Daily-AI-Brief-Compiler/blob/operations-reports/signals/ai-topic-top10/2026-12-14.json) covered 36 inspected sources, two full transcript reviews and no complete audiovisual reviews. The score increased from 45 to 55.25 out of 100. Preserve the limitations. |
| 20:07 | [First attempt](https://github.com/gttome/Daily-AI-Brief-Compiler/actions/runs/49444009179) reported reader compatibility. | The readiness log showed two missing Watchlist Momentum observations. Subsequent attempts advanced beyond this check. |
| 20:12 | [Second attempt](https://github.com/gttome/Daily-AI-Brief-Compiler/actions/runs/49444651625) reported video playback. | The receipt comparison failed at byte 596, line 15 before the player check. Retain both selections. A later run verified both. |
| 20:38 | [Publication attempt 1](https://github.com/gttome/Daily-AI-Brief-Compiler/actions/runs/49445494935/attempts/1) stopped at reader staging. | 965,793,557 existing bytes plus 46,144,007 new bytes exceeded the 970,000,000 staging ceiling by 41,937,564 bytes. |
| 20:46 | [PR 550](https://github.com/gttome/Daily-AI-Brief-Compiler/pull/550) merged after validation. | Retried the same sealed edition before the guard. The separate compiler session later reported failure while Actions continued. |
| 21:03–21:06 | [Attempt 2](https://github.com/gttome/Daily-AI-Brief-Compiler/actions/runs/49445494935/attempts/2) passed. | Archive savings were 56,969,280 bytes. Final reader stage used 958,735,649 bytes. All 11 reader routes, both video players and 43 integrity targets passed. Six image assignments were handed off. |
| 21:35–21:47 | Six approved PNGs from nine generations. [PR 551](https://github.com/gttome/Daily-AI-Brief-Compiler/pull/551) merged. | The image task session ended with an error, but [the release job](https://github.com/gttome/Daily-AI-Brief-Compiler/actions/runs/49457252117) verified all six live image bytes and bindings. Final size was 962,807,579 bytes with 37,192,421 bytes remaining under the separate 1,000,000,000-byte complete-site ceiling. |
| 21:51 | [PR 552](https://github.com/gttome/Daily-AI-Brief-Compiler/pull/552) records the visual review. | [Worker record](../../external-image-packages/2026-12-15/reviews/worker-state.json) shows PUBLISHED_COMPLETE, RELEASED and 24 passing review targets. Earlier GENERATING and handoff-only records are superseded for this purpose. |

[Publication health](https://github.com/gttome/Daily-AI-Brief-Compiler/blob/shadow/2026-12-15/shadow-runs/2026-12-15/publication-health.json) and [recovery history](https://github.com/gttome/Daily-AI-Brief-Compiler/blob/operations-reports/recovery/2026-12-15.json) are event records. Check the [image release](https://github.com/gttome/Daily-AI-Brief-Compiler/blob/shadow-pages-history/site/image-jobs/2026-12-15/release.json) independently. The combined December 15 AAR was unavailable at documentation time. The image review alone cannot establish combined AAR completion. This incident involved owner intervention and cannot count toward prospective validation.

## What the tests proved

The Gmail sender and subject expressions matched all 43 sampled historical failure subjects. The December 15 read-only replay matched both available alerts, classified them as superseded and rejected a duplicate. No matching email was found for the third failure. Manual Run Now was rejected for the event task. The replay tested filters and decisions, not incoming webhook delivery or automatic repair. The published history head, homepage, dated HTML, audio readiness and image job hashes were identical before and after that test.

The initial direct GitHub check found the unemailed storage failure and the later successful attempt. The expanded monitor was checked against real December 15 records. These checks do not establish three consecutive autonomous successes. Record the first genuine event delivery and recovery outcome separately.

## End-to-end evidence checklist

Use the least expensive authoritative evidence first. Investigate missing or stale evidence before taking action. Paths below are relative to the edition's shadow run unless a branch is named.

| Stage | What to verify |
| --- | --- |
| 1. Top 10 | On operations-reports read the preceding date's ranking, media supplement and AAR. Check ten ranks, source depth, transcripts, independent evidence, metrics and provisional status. |
| 2. Discovery | Inspect execution milestones, compiler state, source inspections, coverage, retries and dated originals. Check 30 topic and format searches and ten dispositions. |
| 3. Selection | Check the locked bundle for six distinct articles, a 2/2/2 split and one Agent Skills selection. Confirm freshness, novelty, variety and justified fallback. |
| 4. Media | Require two videos and two podcasts, original links, dates and durations. Compare receipt identity before playback. Check archive, rotation, transcript coverage and actual advancing signed-out playback. |
| 5. Watchlist | Compare new, updated, carried and dropped items with prior evidence. Investigate repeated unchanged counts. Never invent movement. |
| 6. Reader | Check Short and Full paths, six article podcasts, six In Practice tracks, original-source availability, audio bytes, transitions, links, read-along and voice test evidence. Identify any untested behavior. |
| 7. Storage | Read compiler/pages-budget.json and final image logs. Forecast from measured increments and remaining eligible archive savings before costly retries. |
| 8. Publication | Match edition, workflow, run, attempt and timestamp across health, continuity and Actions. Check current main, shadow, image and relevant PR heads. Fetch jobs by run ID even if a head query is empty. |
| 9. Images | Verify immutable job and six identities, current lease, progress, accepted hashes, protected CI, release record, placeholder replacement, live bytes and 24 visual contexts. |
| 10. Live completion | Verify homepage, latest, dated routes, articles, audio, media, Watchlist, Top 10 and six images. Send one verified completion notice per edition. Suppress unchanged and duplicate alerts. |
| 11. AAR | Check daily combined report, improvement metrics, incident history, Top 10 impact, ten ranked actions, actual timings and usage or unknown. Reconcile later evidence separately from public release. |

Check Chicago milestones from [publication continuity](PUBLICATION_CONTINUITY.md). After 30 minutes without observed progress, inspect current ownership and actual work. A clock, failed session, expired lease or empty query alone never transfers authority. Coordinate by edition, workflow, run and attempt. Recheck the current writer and newer success before each write. Resume only the missing work. If safe recovery is exhausted, record the obstacle and notify the owner.

## Transition and reversal

[PR 553](https://github.com/gttome/Daily-AI-Brief-Compiler/pull/553) added the [trial protocol](SIX_TASK_TRANSITION.md) and [validator](check_six_task_trial.py). The live [control record](https://github.com/gttome/Daily-AI-Brief-Compiler/blob/operations-reports/consolidation/v1/control.json) starts with zero credits. The 17 passing simulated cases and prompt round-trip checks are installation evidence only. The monitor, Guard and rights prompts were wrapped. Five other tasks were unchanged. All eight retained their schedules and execution environments. Preserve the private rollback copy and the original prompt boundaries. If rollback is needed, follow the protocol before changing anything. Never infer cutover from a planned date.
