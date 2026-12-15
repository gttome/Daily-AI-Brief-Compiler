> **Historical reference only. The earlier hosting, quota, staging, forecast and rollback procedures below are retired.** [Sites production contract](DELIVERY_CUTOVER.md) takes precedence. Keep the previous public reader during staging. Upload new media to R2 only, verify all hashes and use private Drive recovery. Never publish to Pages or upload media to Releases or Git. Preserve all editorial and quality requirements.

# Publication safety and private restoration

Effective for the December 16, 2026 cycle onward. Continue using [retention](ARCHIVE_RETENTION.md), [public media](MEDIA_DELIVERY.md), [image checks](PINNED_IMAGES.md) and [bounded rehearsal](BOUNDED_EDITION.md). The GitHub entry address and existing workflows remain authoritative. No new cron, cloud service, billing, AI call in CI, user credentials in code or public cutover.

## Existing production checkpoints

1. On the sealed ready path of shadow-compile, read the checked-out remote history tree before source inspection. CAPACITY_PREFLIGHT reports both margins, a 1.5 MB planning allowance and a recent audio proxy. This is an advisory snapshot. Its absence cannot authorize or prevent rollout. The publisher later fetches and checks the exact history revision.
2. Before remote MP3 installation, compare the measured staged bytes and eligible release bytes. Check both the local margin and best possible margin. A transient transport or GitHub CLI failure retries once on the same sealed index. Draft resumption validates each existing asset. Verification retry never republishes. Invalid hashes, identity or incomplete validation do not authorize remote installation. When local media fits, enforce the original final checks before use. The same release tag must never be overwritten.
3. Before each normal reader and image upload compare history/site with the staged site. Account for every historical file path. Compare every older dated page and dated asset plus protected reader binary types by SHA-256. Mutable current pages may change. Any lost path or protected mismatch rejects the candidate. Inspect the first ten affected paths in the budget receipt and totals. Reject nonregular files. Use the frozen verified revision to repair disposable staging. Re-run both existing checks. Do not loosen the 970,000,000-byte reader or 1,000,000,000-byte completed limit. Corrections must retain published paths and approved bytes.
4. After the existing verified combined report, inspect operations-reports daily/CYCLE/safety.json. CYCLE is the prior evening date. Check history against storage.json, bounded.json and continuity.json. Missing or stale observations are unknown. Compare review_bytes, actual growth, repository KiB deltas, pins and recovery independently. Three transport observations require consecutive dates, sealed compiler and image evidence, matching audio and image receipts, an intact baseline and the bounded package. This cannot switch production. A transport observation is not a complete reader test or proof of spare storage.

## Private backup procedure

Use the existing production monitor only after urgent work. No public backup links, private account identifiers, narrative source text, secrets or subscriber data in GitHub. Require a verified combined AAR and matching edition and history across the reports and the live homepage. Use the owner-designated unshared Drive folder. Check for a previously verified file first. One immutable ZIP per edition and revision. Never overwrite an earlier recovery point.

For a new revision use the reviewed continuity/recover_edition.py from protected main, pinned by its independently recorded file digest. Do not execute downloaded edition code. Use Python 3.11 or newer in private scratch. The script reads only fixed public GitHub sources. For the example substitute the target date and full history SHA. Use the first 12 SHA characters for the filename.

~~~bash
python3 continuity/recover_edition.py "Brief_${edition}_${history:0:12}.zip" --build "$edition" "$history"
python3 continuity/recover_edition.py "Brief_${edition}_${history:0:12}.zip"
~~~

Compare byte count and SHA-256 after uploading to private Drive. Confirm the stored file and folder are both unshared. Record the checksum separately in the private recovery record. For subsequent checks use that receipt and file metadata. If a file lacks a receipt, verify a downloaded copy before crediting it. After a partial upload inspect Drive before any retry. No duplicate copies. Report any unavailable connector, exhausted capacity, failed byte comparison or private-data concern. Never let backup trouble suppress the live Brief. Preserve the sealed source revision to retry. Check free capacity weekly. Never enable paid overflow.

The ZIP holds dated published paths including release and image receipts, reader manifest, article, video, podcast and Top 10 pages, original public audio and images, current homepage views and the archive index. External assets are indexed under their original logical paths. It contains only already published material. Treat any encrypted files as restricted. The bundle is private and needs the shared runtime, service state, authorization and independent Git backup. Public URLs do not change.

## Restore and rollback

Verify the outer digest against the separate trusted receipt, then run the offline verification command. Reject duplicate, unsafe or corrupt members. In isolated storage reconstruct the known Git baseline, apply verified increments and stage the matching edition. Compare every RESTORE.json hash and media inventory. Rehearse original paths, seek, full reads, privacy, archive search and interaction checks offline before any planned switch. Recovery to another host cannot take control of the original github.io name.

If the delivery experiment fails, retain the previous verified homepage, preserve staged assets and correct the exact failure through the protected branch. For a confirmed defect in this change use a new reviewed revert, keep all previous production checks and restore the prior monitor prompt from its private backup. Never reset history or delete releases or published URLs.

## Activation holds

Keep publication_authority false on the rehearsal. A qualified alternate public store, full private and source audio tests, 45 acceptance checks, three actual dated release validations, working service origins, proven recovery and a zero-cost capacity budget remain required before switching. A failed fallback, missing live test or unverified storage capacity must remain visible. Keep the Sites rehearsal private.

## Lost publication confirmation and December 16 rehearsal

If both attempts to publish the same sealed audio index fail with a transport or CLI error, the reader now checks the exact release tag through the public GitHub API without credentials. This recovery step performs reads only. Require a published release and the complete list of uploaded assets with unique names, byte lengths and SHA-256 values matching the sealed index. Then run the normal full download, byte-range and browser playback checks before rewriting a single reader link. Do not recover an identity error. An unavailable API, missing asset or conflicting digest leaves the original fallback and size rules intact. Never overwrite a public asset or substitute another edition. Revert the change through a protected PR to restore the prior retry logic.

A December 15 fixture relabeled for December 16 tested the current player and existing historical snapshot 1c79a3ebee69546afe3c9f8b114b239affac05e7. It used local media endpoints and previously reviewed content. No December 16 publication or readiness credit. The reader with offloaded audio and no new images used 963,747,770 bytes. The final image stage measured 963,791,634 bytes with pins or 967,733,754 with six local images. The fixture includes full archive growth and the new runtime. It does not predict all changes to the real edition. Measure each actual build. The rehearsal with images and all audio local exceeded the reader limit. Keep the last verified edition online during a sustained media outage. Never deploy a partial reader.

Test both reader versions, all listening choices and article transitions with the production runtime built for this edition. A legacy player using a transitions/ subfolder cannot serve the flat release URLs. Preserve legacy readers unchanged. Verify every newly generated media link against the sealed inventory.
