> **For December 16 onward use the current transport and release sequence.** [Sites production contract](DELIVERY_CUTOVER.md) takes precedence. Keep the previous public reader during staging. Upload new media to R2 only, verify all hashes and use private Drive recovery. Never publish to Pages or upload media to Releases or Git. Preserve all editorial and quality requirements.

# Independent reader archive

Use the private owner-only archive folder identified by the production monitor. Never put its IDs, private receipts, keys or credentials in the public repository. Never publish a test edition. This archive is outside the publishing path and cannot block a Brief.

Use Brief_Offline_Recovery_v2.zip for the new R2-aware vault and independent restoration. Match the revision, media map and private receipt. Verify only after the final release selector is active. Never archive an isolated candidate as a release.

After a verified edition or correction, confirm the dated release, six images, approved media, public readback and matching shadow-pages-history commit. Use that full history commit, including image-jobs release.json. Obtain the latest complete verified snapshot from the private archive. Verify its digest against the private receipt. Stop on missing history, untrusted files, or an unexpected predecessor. Resume at the last complete snapshot. Process intervening missed editions in date order.

Run from protected main on Python 3.10 or newer.

    python3 -I continuity/vault.py PREVIOUS_SNAPSHOT NEW_DIRECTORY YYYY-MM-DD HISTORY_SHA

The builder reads the public Git tree and fetches changed objects plus verified offsite media. New bytes are stored once by SHA-256, split at 32 MiB. A full compressed catalog for each edition identifies every required pack without a chain of prior catalogs. Keep all packs. Never replace the last verified snapshot.

Upload missing packs to the owner-only Google Drive folder using the connected Drive tool. Match exact filenames, sizes and SHA-256 after downloading each new pack. Fail on mismatched duplicate names. Verify every referenced pack is present and previously verified. Upload the new snapshot last, download it and verify its digest. Only then record a private receipt containing edition, full history SHA, snapshot filename and SHA-256, object and route counts, new bytes, total stored bytes and any failed checks. Avoid duplicate backups for a verified history SHA. If interrupted, reuse verified packs. Never enable paid overflow. Report remaining capacity when visible and alert immediately if unknown, insufficient or projected below 90 days. Run an offline restore monthly and after recovery-code changes. Record results in the AAR without private identifiers.

## Independent restoration

Use the copy of restore.py and serve.py saved in the recovery kit. Download the chosen verified snapshot and all referenced pack ZIP files to the same directory. Do not unpack the individual packs. Confirm the snapshot hash against the private receipt. Use a new empty destination name that does not already exist.

    python3 restore.py SNAPSHOT restored
    python3 restore.py SNAPSHOT preview --local
    python3 serve.py preview

The first command reconstructs original bytes. The second builds a separate local reading copy with media addresses redirected to loopback. Open http://127.0.0.1:8765/Daily-AI-Brief-Compiler/ after the third command. The server listens only on loopback. No GitHub, Sites, cloud credentials or Python packages are needed from the downloaded backup. External articles, embedded third-party media, live feedback, hosted databases and email are outside this public reader archive. Never expose the preview server to the internet.
