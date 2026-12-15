> **Historical reference only. The earlier hosting, quota, staging, forecast and rollback procedures below are retired.** [Sites production contract](DELIVERY_CUTOVER.md) takes precedence. Keep the previous public reader during staging. Upload new media to R2 only, verify all hashes and use private Drive recovery. Never publish to Pages or upload media to Releases or Git. Preserve all editorial and quality requirements.

# Fixed legacy artifact and private reader delivery

The original 3,387 routes are a fixed Git tree under site/ at 1c79a3ebee69546afe3c9f8b114b239affac05e7. Its 962,807,579 file bytes contain no later edition. Build a clean private export with the following command from a trusted full checkout containing that commit. Choose a fresh destination outside the working tree.

~~~bash
python3 -I continuity/split_delivery.py --legacy /tmp/brief-legacy-export
~~~

The export reproduces the original December 15 homepage. Never deploy that export alone as the live site. It requires a separately qualified delivery origin for newer pages, the current homepage, feeds, search, changing runtime files and authenticated services.

The existing post-release run writes daily/CYCLE/edge.json and daily/continuity-index/edge.json on operations-reports only after matching delivery and distribution records, archive validation and the frozen path checks. These records describe the candidate, never the measured production size. Consult storage.json for the actual public deployment. New files and replacements are read separately from the verified reader release and its matching history commit. The ZIP lacks recordings and some shared dependencies. Keep the audio release, image pins, authenticated services and original HTTP URLs.

The private continuity reader uses the current record for discovery and the prior cycle's dated record for older packages. Verify the archive digest before serving an entry. Never execute downloaded code in the server or forward browser credentials. Retain the bundled December 15 fallback. Missing records must leave the public publisher and its byte limits intact. Roll back the private reader to its previous saved version if necessary. Revert the optional reporter step through a protected change to stop index updates. Preserve existing reports and releases.

Promotion requires routing every new page, direct media, subscribed feed and interactive service through a public origin with equivalent support. A static github.io host cannot route arbitrary missing URLs to a server worker. Do not claim a capacity saving from this candidate while the existing reader and image publishers still upload full sites.

## Before each production upload

The reader, first image pass and synchronized image pass each run a separate private candidate build on the existing runner. Each checks all anchored paths, hashes actual staged blobs, reconstructs the public entry and archive routes for testing, verifies the changed-file ZIP and measures the resulting candidate. This ZIP can contain restricted delivery material. It stays outside the upload and evidence directories and expires with the runner. Never distribute it. Unchanged files use read-only-by-convention hard links. Do not edit the candidate in place.

The active upload still uses the fully verified original directory. A rehearsal failure cannot bypass the live budget or parity tests. A candidate over the baseline cap cannot be promoted. JSON and feed updates consume finite room even when all new dated files are external. Resolve their long-term delivery and validate new canonical links and direct downloads before routing public traffic. Running the candidate is not permission to deploy it. Existing GitHub links in historical HTML remain part of acceptance.

The operations-reports index retains the prior distinct verified edge record at daily/continuity-index/previous.json in the same Git commit as the next pointer. The first release has no predecessor. For a correction keep both package identities. On cold start a reader can verify the previous package on failure and then use the embedded snapshot if neither package is available. Do not roll back production data or expose private backups. Retain the existing public publisher until all acceptance checks and three live observations pass. Roll back the candidate via a protected revert and keep old releases.

## Bounded discovery in the candidate

The production archive and the full feeds remain authoritative. The private candidate retains dates through December 15, 2026 and up to 30 later editions. The archive page uses the full reader. The static JSON index includes a full_archive link. New links for later dates use the reader origin. Legacy URLs, Atom IDs, JSON IDs and RSS GUID text survive. A later RSS GUID is an identifier only. All four outputs use the same dates. A combined 3,700,000-byte cap reduces the new window to 21, 14, 7 or 1 complete edition if necessary. A failure at one edition prevents qualification. This protects the candidate size, but long-offline feed consumers may miss updates. Test their recovery before public activation.

The operations report writes daily/CYCLE/discovery-check.json only after matching the public full-file hashes and date against the edge record. It records counts, actual selected window and digests. A missing, stale or inconsistent receipt is unknown. No rehearsal measurements count as production savings.

Using the real December 15 fixture and repeating its ten items with date substitutions, 1,826 further editions produced 19,340 total items. The 1,380-item static window occupied 3,412,471 bytes at 30, 31, 365, 1,095 and 1,826 additional dates. This is a size simulation. It excludes traffic, provider retention, repository and backup quotas, mutable assets, artwork review files and licensed media. Preserve the complete publication and all historical bytes while checking those constraints.

## Reconcile each edition before promotion

The existing operations job runs continuity/release_audit.py from protected main. It checks the release and archive receipts against the same history snapshot, hashes the actual pages and full feeds, compares archive totals, and checks the two sets of six listening options. It writes daily/CYCLE/release-audit.json. Require a successful RELEASE_AUDIT line for the matching date and run, the current history and package hash, and matching current and dated pointers. Ignore old output after a warning. Check the three dates in consecutive_editions against the transport observations. Missing dates, revisions, mismatched data and unverified packages break the streak starting December 16. Reruns do not advance it.

This is evidence only. A zero recording count means playback of that type was untested. Keep production on Pages until the full reader checklist, private restoration, subscription delivery, all historical paths, hosted routing and cost checks are independently verified. If this check fails, reconcile the source receipts and run the existing report again. To disable the audit, revert its protected change. No publication or service settings depend on its output.
