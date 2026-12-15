> **Historical reference only. The earlier hosting, quota, staging, forecast and rollback procedures below are retired.** [Sites production contract](DELIVERY_CUTOVER.md) takes precedence. Keep the previous public reader during staging. Upload new media to R2 only, verify all hashes and use private Drive recovery. Never publish to Pages or upload media to Releases or Git. Preserve all editorial and quality requirements.

# Bounded reader rehearsal • December 15, 2026

The active publisher, image stage, Pages origin, current URLs, schedules, rights controls, both byte limits and recovery roles retain their existing authority. No hosting change. The private Sites rehearsal stays private. No new provider, billable runner or paid API. See [prior pilot](PUBLICATION_CONTINUITY_PILOT.md), [media](MEDIA_DELIVERY.md) and [retention](ARCHIVE_RETENTION.md).

## What runs automatically

After the existing daily reporter confirms a released edition, its existing catalog step also rehearses a package from the same frozen history commit. It writes only daily/CYCLE/bounded.json on operations-reports. The cycle is the prior Chicago evening. A missing measurement is unknown. Always require history and edition to match continuity.json and storage.json before use. A warning must never block publication. The optional rehearsal can be removed through a protected revert without changing the published tree.

Inspect actual_bytes, reader_margin, final_margin, missing_paths, changed_outside_home, extra_paths and extra_path_bytes. The baseline is the original 3,387 site paths at 1c79a3eb. All original paths count individually. Newly allocated or changed routes outside the three homepage files remain in actual_bytes. Their presence is a delivery obligation even when the home-only estimate stays flat. Inspect differences before promotion. Never credit the estimate against actual release gates.

The overlay replaces index.html, latest.html and latest.md in a model of the baseline and adds window.json for the latest 30 dates. Full search, feeds, older dates, shared runtimes and media remain separate dependencies. The package holds those three views, ten public item pages, the dated page, Top 10, the edition JavaScript and the window. It includes neither media binaries nor private source files. Do not serve the store as a directory. The digest identifies exact compressed bytes in that run. Different compressor versions may produce different bytes. Use individual file hashes and the frozen history for comparisons.

## Media and fallback

The rehearsal checks six unique image records, pinned route shape, release asset metadata, counts and deterministic release tag. It does not download media or replace the existing signed-out playback and pixel checks. Check all six actual pins, eligible audio assets, source and private recording counts, review image volume and recovery exports. Keep the public release separate from private recovery files. Missing or partial remote delivery requires examining local retention and the existing release receipts.

The modeled local margin adds back remote asset lengths against the reader gate without overhead. A positive estimate cannot authorize deployment. A negative estimate requires checking the remote route immediately and raising capacity risk through existing recovery. Preserve the last complete edition, try the same approved bytes again and use local assets only if both gates actually fit. Never unpack into a publisher working directory.

## Reproduce offline

Use Node 20 or newer with a full local checkout containing the baseline and the verified shadow-pages-history commit. Use only trusted commits. No network calls are made by the store. From the repository root in Git Bash run

~~~bash
node --test tests/bounded-edition.test.mjs tests/continuity.test.mjs tests/storage-review.test.mjs
store=$(mktemp -d)
rev=$(git rev-parse refs/remotes/origin/shadow-pages-history)
node continuity/edition-store.mjs "$store" "$rev"
~~~

Record the returned key, prior key and revision independently. Reuse that private directory for subsequent editions. Content objects use SHA-256 names. A local pointer change verifies the full object and predecessor, then atomically replaces only current. The reader adapter accepts trusted local replica directories and an explicit key, with unchanged paths delegated to a revision-bound history reader. Replace reader instances after local promotion. Do not let a visitor specify keys, mounts or origins.

Rollback locally by supplying the previous key followed by the expected current key. Restore missing objects from a matching independent copy before switching. For a first run without a prior key leave the store isolated. Never reset history or remove a release.

~~~bash
node continuity/edition-store.mjs "$store" "$previous_key" "$current_key"
~~~

## Evidence and open gates

The December 15 isolated run matched all 17 response bodies. The 30-day window added 44,885 bytes to a modeled 962,807,579-byte baseline. Local Chromium at 390 and 1280 pixels exercised Read Along, archive search and December 14 navigation. Audio seeking used an intercepted sample. The December 15 readiness record had zero approved source recordings. A separate metadata replay matched the 119-asset pilot release tag and six original PNG hashes. These are not December 16 live results.

Before public promotion, require three real consecutive post-release observations, complete route and feature parity, an edition with actual licensed and private audio, real playback and microphone testing, an approved durable free destination for future paths and review evidence, independent recovery of media and service data, and working origin permissions. Keep original interactive services on the original origin. No automatic public switch is installed. The measured reader margin remains 7,192,421 bytes until a new actual release is measured.

## Revision-pinned delivery for the private reader

The existing post-release pass now also saves daily/CYCLE/delivery.json and daily/continuity-index/current.json in one operations-reports commit. These small records identify 17 route digests, shared entries, month hashes and the exact published history revision. The records contain no page bodies or additional media. A stale or divergent history cannot advance the index. A correction retains earlier records in Git history. A missing record, a failed optional pass or mixed report revisions must leave the private reader on its last verified key.

Use continuity/delivery.mjs from reviewed main with an existing full local mirror containing both histories. Independently pin the released history and reports commit from verified production receipts. Supply an empty private directory outside the checkout for first use. Never accept these arguments from HTTP requests.

~~~js
import {privateReader} from './continuity/delivery.mjs';
const candidate = privateReader(storeDirectory, historyCommit, reportsCommit, previousKey);
const response = await candidate.fetch(new Request('https://example.invalid/Daily-AI-Brief-Compiler/'));
~~~

Use null as previousKey only at initialization. Retain the returned key and the prior in-memory reader. Install verifies the archive months byte for byte, rebuilds the pack, checks the route map and advances the local store by compare and swap. Run smoke checks before replacing the in-memory reader. On failure retain the prior reader and use the explicit local rollback command above if the store advanced. Reverting this code through a protected change disables future records without removing old reports.

The resolver reads only regular blobs from the pinned site tree, checks identity and length and supports single byte ranges for archived audio. External release media still require the production transport and rights checks. Keep this adapter internal. It starts no server, grants no rights, cannot promote production and provides no independent Git backup or reduction in Pages usage. Continue the three-edition observation and full acceptance review before changing any production origin.

For isolated read failures after installation, privateReader accepts an optional fifth argument, an array of trusted synchronous lookup functions. Use only prevalidated in-memory maps of published paths to Buffer values. Never construct a filesystem path or URL from the lookup argument. A missing, corrupt or unavailable history blob can use an identical replica after Git length and object identity verification. A mismatch across all copies returns 503. No credentials are forwarded. This does not replace release checks, decrypt protected content or enable automatic public failover.
