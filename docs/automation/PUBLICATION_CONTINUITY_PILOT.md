# Future edition delivery • isolated rehearsal

December 15, 2026. The regular publisher, image replacement, verification, AAR and weekly owners retain their current roles. No scheduling or publication authority is granted to the mirror or catalog. No history is retired.

## Current production changes

Generate compact JSON for the public Watchlist, feed and archive index only. Parse the three outputs and compare values to the original. Preserve ordering, dates, URLs, images, HTML, recorded speech and all historical versions in Git. On the December 15 rehearsal, whitespace accounted for 104,506 + 104,524 + 170,452 = 379,482 bytes. This yields a hypothetical 962,428,097-byte site and 7,571,903 bytes of reader headroom before adding another edition. At 1.5 MB/day that is five editions with only 71,903 bytes to spare after five. Continue planning for four or fewer until measured. A local full-audio fallback still does not fit.

## Evidence-only integration

After normal reader and image publication, the existing daily reporter uses its frozen Pages history reference and confirmed AAR to write daily/CYCLE/continuity.json and daily/continuity-index/YYYY-MM.json on operations-reports. Only published search records are split by month. Each catalog binds the exact history revision, date, route totals, entry hashes, released-audio tag, pinned image count and monthly SHA-256 values. Read the monthly files at the same operations-reports commit that wrote the catalog. A month can grow. Do not use today's mutable month with an older catalog. No private package, source narration or authentication material belongs here.

Reject duplicate or invalid IDs, invalid dates and routes, missing permanent pages, unknown audio catalogs, incomplete release evidence and wrong counts. On a warning, keep normal release and AAR work independent. Check daily storage.json, both actual gates and real release receipts first. At weekly review compare catalog coverage, recovery status, both transports, usage, runtime and fallback with the prior week. Preserve original Git history plus a separate export of every release and its digest before recovery. A catalog is not a backup.

## Reproduce safely

From main, use a separate read-only checkout of the confirmed history revision. The reader reference implementation is pinned to the December 15 proof. Never point it at a URL or revision supplied by a visitor.

    node --test tests/continuity.test.mjs tests/history-discovery.test.mjs
    node continuity/verify.mjs
    node continuity/rehearse.mjs /absolute/path/to/verified/history/site

The transport fixture compares each response with local bytes and simulates monthly search indexes, ten items per edition, across 365, 1,095 and 1,825 days. It does not publish simulated articles, contact hosts, test throughput or grant a cutover. The December 15 snapshot yielded 3,387 matching files and 1,080 archive destinations. Five-year indexing yielded 19,330 distinct destinations over 65 months. The largest sample month was 287,225 bytes. Total five-year index size was 15,997,531 bytes. Real story lengths, private audio, host availability and Git growth vary.

## Transition design and holds

Keep every historical resource on the current origin. Stage new editions at a separate origin under the same path prefix. Use immutable release commits and a trusted server-side promotion pointer. Keep a bounded current homepage and feed bridge on the original origin and unify archive search through integrity-checked monthly files. The compiler and image job must agree on each staged release before public promotion. A failed publication must leave the last verified homepage online. A historical binary cannot be replaced with a redirect page. Never turn the private rehearsal into a production dependency.

The reference worker in continuity/reader.mjs is a pinned read-only experiment. It accepts GET and HEAD only, maps fixed paths to a single public tree, sends no browser credentials upstream and preserves content types and ranged responses. No dynamic promotion or writes are active. The prototype needs signed-out HTTP checks, true range support, browser and mobile verification, a bounded front-end build, and confirmed service compatibility. Current feedback and subscription endpoints did not allow the second origin in the isolated OPTIONS probe. Confirm exact origin approval, secure account control and existing data continuity before changing any live service. Preserve local settings and private access on the original origin. Never use wildcard write access.

Do not activate until historical URLs, new direct links, full-page social metadata, both audio versions, licensed and encrypted recordings, command and microphone behavior, all article choices, archive, watchlist, subscriptions and real feedback verification pass. Require demonstrated extra-cost-free operation, release rollback and recoverable new assets. Retain all current publication limits. Rehearse rollbacks using the same previous verified immutable snapshot, never a branch reset. If delivery cannot fit, hold the incomplete release and preserve the working site. Revert code changes only through the protected PR route.

References — [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), [Releases quotas](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases), [hosting terms](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites), [capacity review](STORAGE_REVIEW.md), [audio recovery](MEDIA_DELIVERY.md), [image recovery](PINNED_IMAGES.md).
