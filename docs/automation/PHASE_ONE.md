# Phase One daily standard

Owner approved December 14, 2026. Apply to December 16 and every subsequent unlocked edition. No backfill, extra workflow, schedule change, new service, paid API or change to selection, rights or image standards.

## Compiler and recovery

On the existing dated shadow branch, create `shadow-runs/YYYY-MM-DD/editorial/phase-one.json` **before BUNDLE_READY**, in the same commit as the companion handoffs or earlier. The signal already reads that directory. Use the exact date and all six feedback IDs and publisher URLs from podcasts.json. Record the following JSON shape, expanding the illustrative single row to six and replacing every example. Never publish fixture copy as a default.

```json
{
  "date": "2026-12-16",
  "stories": {
    "dab-story-compiler-2026-12-16-orders": {
      "url": "https://example.org/orders",
      "book": "https://leanpub.com/reliablegenerativeai",
      "agentLead": "A missing order can delay delivery. Check that every overdue order appears exactly once.",
      "limitation": "The publisher demonstrated one query. Reliability across customer data remains unknown.",
      "technicalNote": "A query asks for specific fields from a dataset.",
      "podcast": "Hear how a correct count can conceal a missing order.",
      "deepDive": "Compare the returned order numbers with a hand-checked list.",
      "nextTask": "Give two customers the same name and design a report that distinguishes them.",
      "expectedOutput": "A heading and two sample lines that identify each order."
    }
  },
  "editionTask": {
    "ids": ["dab-story-compiler-2026-12-16-orders", "dab-story-compiler-2026-12-16-files"],
    "text": "For the order lookup and file rename, define a stop condition and choose who can restart each operation."
  }
}
```

- Only the two Agents for Everyone entries carry agentLead, limitation and technicalNote. Verify the original source. Write a business problem and observable outcome in up to two sentences, around 40 words. Put attribution, essential cautions and the limits of the evidence in limitation, which stays visible and spoken. Put technical specifics in technicalNote. The reader labels the teaching example. Retain the source, date, evidence label and other metadata.
- Give all six entries a distinct nextTask and expectedOutput, plus the exact approved Leanpub URL already mapped to the article. Compare with Why it matters and In Practice. Reject near duplicates and unsupported chapter claims. No purchase is needed for the task. Preserve book links and disclosures. The closing task names two actual stories and appears once per reading length.
- For every story write a short, accurate one-line description of each final script in podcast and deepDive, at most 30 words each. Never estimate lengths. The audio stage measures decoded final files once, caches by file for this build and binds hash, kind and story. Regenerate the catalog for any corrected file. No restricted audio is fetched for timing.
- Run the existing check-practice-handoff command with the dated bundle and in-practice.json. Resolve Phase One warnings before sealing while edits are still possible. Inspect the actual rendered page, both lengths, matching transcripts, article menus and six permanent pages. Verify 2 leads, 6 distinct tasks, 1 closing activity and 12 timed choices in the readiness receipt and preview. Check button descriptions, focus, return, publisher access, Next and both end commands. Existing required reader checks continue to apply.

## Image worker

After inspecting each accepted final PNG, include **phaseOne** in the existing external-image-packages/YYYY-MM-DD/manifest.json before committing and hashing it. Do not add a separate package file. Use the same six feedback IDs as the reader. For each job story use compilerStoryFeedbackId(date, story.id) from compiler/feedback-identity.mjs. Keep the other required manifest fields intact.

```json
{
  "phaseOne": {
    "date": "2026-12-16",
    "stories": {
      "dab-story-compiler-2026-12-16-orders": {
        "question": "Which order appears twice?",
        "explanation": "The last two rows repeat B07. Counting rows alone hides the missing C31.",
        "visualCue": "Repeated B07 in the last two rows",
        "imageRevision": "replace with the 64 lowercase hex characters of the accepted PNG SHA-256"
      }
    }
  }
}
```

Write a question of 20 words or fewer about one visible relationship. Give a direct explanation in at most 45 words. Confirm the cue and answer against actual pixels, independently of alt text. Use the normal image replacement path. Recheck six questions on the dated page, homepage and latest when current, plus one per permanent page. If pixels change, review again. Suppress stale pairs and log the affected IDs. Keep existing immutable assignment, package and deployment checks.

## Verification and recovery

The daily standard is full coverage. Keep valid base content available if optional data is late. Record any omission and use the existing authorized repair path for that component only. Never launch another publication job for an enhancement. For the first three editions log actual additional editorial minutes, coverage, defects, corrections and remaining device checks in the existing AAR. Continue reporting coverage and exceptions thereafter.

For a targeted rollback use the top-level off array in the dated input with any of leads, audio, learning or figures. Mirror figures in phaseOne.off in the image manifest. Preserve approved records and rebuild from pristine inputs. For regressions affecting rights, accessibility or playback, restore the affected verified renderer via protected review. Verify the live edition, permanent story and reader before closing. An earlier published edition remains sealed.
