> **Historical reference only. The earlier hosting, quota, staging, forecast and rollback procedures below are retired.** [Sites production contract](DELIVERY_CUTOVER.md) takes precedence. Keep the previous public reader during staging. Upload new media to R2 only, verify all hashes and use private Drive recovery. Never publish to Pages or upload media to Releases or Git. Preserve all editorial and quality requirements.

# Brief archive retention and release recovery

Effective December 15, 2026. Review during the existing weekly review and after any storage incident. No extra job, purchase or automatic deletion.

## Protect readers first

Keep every published HTML route, discovery index, story and media page, feed, image, reader runtime, voice model pin, metadata revision, licensed recording, encrypted payload, source registry, historical rating and rollback dependency. Include assets outside Pages. Older readers use raw GitHub URLs on main under briefs/images. Keep the literal paths and both protected voice pins even when no current page contains a direct link. Preserve branch names used by release provenance, image jobs, correction scripts, scheduled prompts, operational reports, active PRs and restore procedures. Age never overrides an active dependency.

The December 15 repair restores 159 legacy paths for August 24 through September 18. Of these, 155 use the original same-path bytes from the vendored snapshot, three old September 9 paths use that day's matching v2 images, and the September 17 accounting diagram is a labeled reconstruction from the article. The original truncated file remains in the snapshot and historical release. No archived page needs a URL rewrite. The duplicate paths add about 42.65 MB to a full checkout but only the new diagram needs a new image blob. Keep root aliases out of the Pages artifact.

## Review and approval

1. On each regular run measure the actual archived site and forecast incoming audio, non-audio changes and the 30 MB image reserve. Keep the 970 MB reader gate and 1 GB final gate. Log size, headroom, changes and recovery actions in the existing AAR. Escalate when fewer than two full incoming editions fit. If the forecast exceeds the working limit, check real sizes before expensive rendering.
2. Weekly, record branch count, repository size, changed pinned dependencies, active releases, Actions artifact bytes and expiration, archive link failures, retries, checkout and reader duration. Record usage only from measured data. Compare seven-day medians. Review evidence before normal expiration. Preserve sole recovery evidence privately. Avoid retaining redundant transient builds indefinitely.
3. A development ref becomes eligible for consideration only after 30 days, confirmed ancestry on main, exact merged PR head, no open PR or active work and review of literal and dynamic references across main, archived releases, operational records, task prompts and external links. Hold uncertain cases. Approval is limited to the exact name and SHA list supplied to the owner. Never include unlisted names, tags, content or history rewrites.
4. Before retiring anything capture all advertised refs, a complete verified Git bundle, task recovery settings and GitHub metadata. Keep bundles, checksums, instructions and audit evidence private. Preserve prior successful checkpoints. Confirm free space, split into parts under the transfer limit, download each, check SHA-256, restore into an empty repository, compare every ref and object, run fsck, compiler tests, bootstrap, fixture and reader parity. Keep external bindings and secrets out of public repositories. No paid storage or metered recovery.
5. Recheck exact heads, PRs and active jobs immediately before each batch. Start small. Require expected SHA protection where possible. Stop on drift, missing assets, unexpected workflow activity or changed production heads. Verify the ref difference after every batch. Confirm both voice pins, dated archive routes, reader assets, original and repaired images, recordings, jobs, source records and top-level pages. Log actual outcomes and any exceptions.
6. If a necessary ref is missing, recreate only its original branch name at its saved commit after confirming the name is vacant. Restore missing objects from a verified private bundle into an isolated clone first. Never mirror-push. Confirm the original tree and repeat release checks. Recreating a branch can activate a workflow, so coordinate with the active publisher.

## Media storage design

The project uses one production Pages site. The December 15 archive measured 962,807,579 bytes. Retaining every direct URL leaves 7.19 MB under the reader gate. See [current capacity](STORAGE_REVIEW.md). At roughly 50 MB a day the margin is temporary. A monthly audio archive could exceed 1 GB. Use measured sizes to choose a boundary.

**Preferred pilot** is a separate public, static archive project for a verified immutable group of already public media. Evaluate a 14-edition or 700 MB ceiling, whichever comes first. Confirm host terms, traffic and no added charges before provisioning. Use real content groups with independent archive indexes. Do not split sites to bypass provider restrictions. Do not expose private payloads or publish Drive links. If hosting cannot meet these conditions, keep the production gate closed and report the capacity shortfall.

| Layer | Retain or deliver | Verification |
|---|---|---|
| Main site | All existing page routes, archive index, accessible text, reader code, current media, feeds and navigation | Compare every stable URL and test both reader modes |
| Immutable public archive | Only eligible media already authorized for public delivery, with original encoding, exact file hashes and license records | Verify MIME, byte ranges, cold and warm fetches, cross-origin access, seek and download |
| Private recovery | Git bundles, ref maps, scheduler snapshots, checksums and audit evidence | Restore and compare independently of production |

Pilot using one copied public edition first. Map each prior URL to source commit, blob hash, SHA-256, size, media type, rights, consumer pages, new URL and rollback source. Verify exact bytes before changing any reference. Keep prior URLs working for direct visitors and saved clients. Static Pages cannot transparently proxy arbitrary legacy audio paths. An old URL that cannot be preserved disqualifies that migration. For new media, publish stable content-addressed URLs from day one so old links never need relocation. New-only separation still leaves existing archive bytes in place. Track residual page growth and prove sufficient headroom before activation.

Test playback from a signed-out browser on desktop and mobile, original voice, six article choices, full and short reads, podcasts, practice, chapter navigation, pause/resume, older editions, deep links, image zoom, Watchlist, Top 10 and Sources. Require zero new link errors, hash mismatches, missing chapters, quality loss or additional charges. Retain last-known-good assets until verified after publication. Revert manifests and reader references together on failure. Preserve support for old clients. This design does not authorize new hosting or service subscriptions.

References include [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), [Git bundle](https://git-scm.com/docs/git-bundle) and [model recovery](DEC16_CAPACITY.md).
