# 2026-12-29 premium image after-action report

**Status: PUBLISHED_COMPLETE**. This is image-lane status, not unattended certification of the editorial producer.

| Metric | Observed result |
|---|---|
| Native generations | 6 |
| Accepted images | 6 |
| Rejected candidates | 0 |
| Accepted-image regeneration | 0 |
| First accepted binary commit | 531cf25e6c90689ee4aa53d230a09ed61be0197d |
| Executor observed run start | 2026-12-29T04:50:47.731Z (self-attested, not scheduler telemetry) |
| First native generation clock | 2026-12-29T04:51:19.223Z (observed before tool call) |
| Public release | RELEASED_VERIFIED |
| Public verified time | 2026-12-29T05:10:02.014Z |
| Final saved-context review | PASS; 24 targets |
| Weekly usage | UNKNOWN |

## First export and native effort

First-native accepts: 6/6 (target ≥4). Native calls: 6 (target ≤8). Rejections: 0. Export-only re-exports: 6. Work usage: Unknown.
First-export margins measured: 6/6. Margin failures: 6.

| Story | First-export inset L/T/R/B px | 320 px check | Export-only re-exports | Evidence |
|---|---|---|---:|---|
| dec29-two-entrances | 32/11/38/16 | PASS | 1 | 4af062640e21 · external-image-packages/2026-12-29/reviews/dec29-two-entrances-export.json |
| dec29-meeting-memory | 60/65/67/15 | PASS | 1 | e9ad72acf9f9 · external-image-packages/2026-12-29/reviews/dec29-meeting-memory-export.json |
| dec29-second-conversation | 59/21/49/42 | PASS | 1 | 6362f40c6ec8 · external-image-packages/2026-12-29/reviews/dec29-second-conversation-export.json |
| dec29-clip-context | 17/75/27/36 | PASS | 1 | 109f329dc618 · external-image-packages/2026-12-29/reviews/dec29-clip-context-export.json |
| dec29-stock-age | 1/8/22/14 | PASS | 1 | e9358967da90 · external-image-packages/2026-12-29/reviews/dec29-stock-age-export.json |
| dec29-teach-a-recap | 45/77/40/11 | PASS | 1 | f242d4f5ba64 · external-image-packages/2026-12-29/reviews/dec29-teach-a-recap-export.json |

## Per-story effort

| Story | Attempts | Accepted SHA-256 |
|---|---:|---|
| dec29-two-entrances | 1 | d0fe23608a24a65dde72afe28f77025c3ee1b21935540c8ceefc761e97cfb1f5 |
| dec29-meeting-memory | 1 | 864ee08ee58c6107a0ec62bb0e734fa8365c6ca048a93ea51b3a2764554fb26c |
| dec29-second-conversation | 1 | 12c7f2a7004e2033420b74e94a90c992a22c26b2465c5e524a9fa9090a106bd8 |
| dec29-clip-context | 1 | 8729327785cd3bf017d550218ae7109d03a4a8f21e5856befe3ad843ba9e8e65 |
| dec29-stock-age | 1 | 0c4c16fbd7e671db776dcdf1c7bd1761f1f838cde20cf1f527cc5153a1690189 |
| dec29-teach-a-recap | 1 | bc6fcee92688f0f4fc0307ce798ea5f1cc7bf3c3f2f1b735aa8fcfee4d44ec90 |

## Six-image visual diversity review

**Status: DIVERSITY_EVIDENCE_RECORDED_NOT_OWNER_ART_APPROVAL**. This is a reviewer-observed, hash-bound saved-pixel comparison, not owner acceptance or proof of visually different pixels by code alone.

Six-up contact sheet: external-image-packages/2026-12-29/reviews/six-up-contact-sheet.png · SHA-256: ead7091ed471803b9af3bf7e89d00b531ab7e8e39a20b53523cdde9ba1601d40.

Distinct format families: 6. Pairwise actual-image observations: 15/15.

| Story | Observed format | Medium | Perspective | Visual distinction |
|---|---|---|---|---|
| dec29-two-entrances | central-cutaway | A beautifully finished scale model in painted wood and brushed metal | Frontal miniature architectural cross section | Blue and yellow windows have separate badge readers on either side of a single rack of orange boxes. Both interfaces need an access check. |
| dec29-meeting-memory | diagonal-depth | Fine intaglio engraving with selective translucent watercolor washes | Oblique technical still life viewed from above | A purple reel labeled Whole file sits beside 459 MB. A short section of tape passes through a reading head to the cassette beside 176 MB. The numbers describe memory in one test. |
| dec29-second-conversation | vertical-stack | Bold screen printed editorial type and vintage spot illustrations | Flat elevation with offset receiver silhouettes | A red receiver repeats across the top row. Below it, an open parcel next to a green phone represents a new client problem for a reviewer to check. |
| dec29-clip-context | horizontal-strip | Hand cut photographic paper collage with crisp torn layers | Slightly overhead horizontal film editing table | A film strip pairs a morning clock with an orange delivery van. The cropped clip keeps the van and loses the before-noon condition in this example. |
| dec29-stock-age | asymmetric-inset | Clean field guide illustration in gouache and dry brush | Close-up perspective with a smaller circular earlier view | The bin labeled Stock now is empty. A pink carton in the morning inset reappears in the Sold later basket. Hold the order until someone checks current stock. |
| dec29-teach-a-recap | side-by-side | Crisp dimensional vector diagram of polished enamel and brass | Straight-on view with asymmetric occupied and vacant hooks | Only the hook under Agreed carries a tag with Lina’s name. The empty hook under Asked shows why a meeting recap should leave a task unassigned if nobody agreed. |

Retain the full 15 pairwise observations in the immutable manifest. Repeat the complete set review on any changed image; do not use color or renamed diagram tags alone as differentiation.

## Visible layout audit

Observed families: central-cutaway 1, diagonal-depth 1, vertical-stack 1, horizontal-strip 1, asymmetric-inset 1, side-by-side 1. Largest repeated layout: 1. Changed layout and treatment versus preceding edition: 3.

Prior verified editions compared: 2026-12-28, 2026-12-27, 2026-12-26.
D = dominant mass, S = supporting mass, period = open space. Read each triplet as a row.

| Story | Planned silhouette | Observed silhouette | Observed layout | Eye path |
|---|---|---|---|---|
| dec29-two-entrances | .S./DDD/SDS | .D./DDD/.S. | central-cutaway | At 320 px I can point to a black reader at each window. Same stock spans both, and Check both stays clear below. |
| dec29-meeting-memory | .DD/DSD/DD. | .SD/DDD/DS. | diagonal-depth | At 320 px I can point to 176 MB beneath Short pieces and 459 MB at the large reel. The qualification One test remains distinct. |
| dec29-second-conversation | DDD/.../DDD | SDS/.S./SDS | vertical-stack | At 320 px I can point to the parcel beside New case and read Check reply across the same row. The red receiver stays separate above. |
| dec29-clip-context | SSS/DDD/.SS | SSS/DDD/.SS | horizontal-strip | At 320 px I can point to the clock at the end of the Lost detail line. Only the van is inside the brackets on the right. |
| dec29-stock-age | DDS/DD./DSS | DDS/DDS/SSD | asymmetric-inset | At 320 px I can point to the pink carton in both earlier views and the empty bin on the left. Hold order and Check again remain legible. |
| dec29-teach-a-recap | S.S/DDD/D.S | SSS/DSD/D.S | side-by-side | At 320 px I can point to Lina on the left and read No owner below the empty hook on the right. Both headings are legible. |

- dec29-two-entrances vs 2026-12-28 (0c9eaf84e874): Central housing with paired inputs. Compared with memory-cutaway (central-cutaway). Blue and yellow windows have separate badge readers on either side of a single rack of orange boxes. Both interfaces need an access check.
- dec29-two-entrances vs 2026-12-27 (fc4692907ac5): Compared with separate-job-stencil (central-cutaway). Blue and yellow windows have separate badge readers on either side of a single rack of orange boxes. Both interfaces need an access check.
- dec29-two-entrances vs 2026-12-26 (346cdae25434): Compared with transparent-routing-line (central-cutaway). Blue and yellow windows have separate badge readers on either side of a single rack of orange boxes. Both interfaces need an access check.
- dec29-meeting-memory vs 2026-12-28 (9a0274da2c5f): Diagonal objects with two benchmark values. Compared with robot-trial-depth (diagonal-depth). A purple reel labeled Whole file sits beside 459 MB. A short section of tape passes through a reading head to the cassette beside 176 MB. The numbers describe memory in one test.
- dec29-meeting-memory vs 2026-12-27 (b3281fac00b3): Compared with van-overlay-lift (diagonal-depth). A purple reel labeled Whole file sits beside 459 MB. A short section of tape passes through a reading head to the cassette beside 176 MB. The numbers describe memory in one test.
- dec29-meeting-memory vs 2026-12-26 (d73f3fb5711f): Compared with diagonal-matte-memory (diagonal-depth). A purple reel labeled Whole file sits beside 459 MB. A short section of tape passes through a reading head to the cassette beside 176 MB. The numbers describe memory in one test.
- dec29-second-conversation vs 2026-12-28 (09e383c2a2a8): Stacked rows contrasting practice and later behavior. Compared with weekly-use-types (vertical-stack). A red receiver repeats across the top row. Below it, an open parcel next to a green phone represents a new client problem for a reviewer to check.
- dec29-second-conversation vs 2026-12-27 (6082fde01947): Compared with paired-lag-rulers (vertical-stack). A red receiver repeats across the top row. Below it, an open parcel next to a green phone represents a new client problem for a reviewer to check.
- dec29-second-conversation vs 2026-12-26 (e2abc741a3b7): Compared with woven-source-ink (vertical-stack). A red receiver repeats across the top row. Below it, an open parcel next to a green phone represents a new client problem for a reviewer to check.
- dec29-clip-context vs 2026-12-28 (947f1e2fc1e0): Three linked physical stations across the width recall the chip production scene, now divided into individual film frames. Compared with exposure-workshop (continuous-scene). A film strip pairs a morning clock with an orange delivery van. The cropped clip keeps the van and loses the before-noon condition in this example.
- dec29-clip-context vs 2026-12-27 (9f1bb25fafad): Compared with site-build-stages (continuous-scene). A film strip pairs a morning clock with an orange delivery van. The cropped clip keeps the van and loses the before-noon condition in this example.
- dec29-clip-context vs 2026-12-26 (384b174c23c6): Compared with vellum-qualification-type (side-by-side). A film strip pairs a morning clock with an orange delivery van. The cropped clip keeps the van and loses the before-noon condition in this example.
- dec29-stock-age vs 2026-12-28 (4598f7077926): A package and a transaction decision also appeared in the refund example. Compared with task-branch (branching-tree). The bin labeled Stock now is empty. A pink carton in the morning inset reappears in the Sold later basket. Hold the order until someone checks current stock.
- dec29-stock-age vs 2026-12-27 (fc4692907ac5): Compared with separate-job-stencil (central-cutaway). The bin labeled Stock now is empty. A pink carton in the morning inset reappears in the Sold later basket. Hold the order until someone checks current stock.
- dec29-stock-age vs 2026-12-26 (8b82a2aa2b92): Compared with bench-copperplate (asymmetric-inset). The bin labeled Stock now is empty. A pink carton in the morning inset reappears in the Sold later basket. Hold the order until someone checks current stock.
- dec29-teach-a-recap vs 2026-12-28 (9a0274da2c5f): Two matching brass hooks resemble the two mechanical arms paired over empty sockets, now aligned on one rail. Compared with robot-trial-depth (diagonal-depth). Only the hook under Agreed carries a tag with Lina’s name. The empty hook under Asked shows why a meeting recap should leave a task unassigned if nobody agreed.
- dec29-teach-a-recap vs 2026-12-27 (b82e0945e7ed): Compared with parallel-edit-benches (side-by-side). Only the hook under Agreed carries a tag with Lina’s name. The empty hook under Asked shows why a meeting recap should leave a task unassigned if nobody agreed.
- dec29-teach-a-recap vs 2026-12-26 (384b174c23c6): Compared with vellum-qualification-type (side-by-side). Only the hook under Agreed carries a tag with Lina’s name. The empty hook under Asked shows why a meeting recap should leave a task unassigned if nobody agreed.

## Visible treatment and label contrast

Treatment families: relief-object 1, engraved-section 1, editorial-type 1, documentary-collage 1, field-illustration 1, line-diagram 1.
Label architectures: on-surface 2, badges-or-plaques 1, typographic-hierarchy 1, leader-callouts 1, direct-type 1.
Actual color and grayscale pairs reviewed: 15. Unresolved same-grammar pairs: 0.
The validator checks evidence and counts, not the visual judgment or owner acceptance.

### Useful image detail and recent artwork comparisons

Review evidence: **NOT_RECORDED**. Stories reviewed: Not recorded; exact earlier-image comparisons: Not recorded. Owner feedback: **UNKNOWN**.

| Story | Useful internal detail | Text architecture | Closest earlier image | Recorded assessment |
|---|---|---|---|---|

These are source-bound reviewer observations, not computer-vision scores, an independent source audit or owner artwork approval. Missing evidence remains unknown. See the original image AAR for exact PNG hashes, source-claim references, mobile notes and prior-image links.


## Corrections

| Stage | Issue | Correction |
|---|---|---|
| Preseal video request | Drafts remained separate and an advancing public player returned HTTP 403 on the runner. | Consolidated prior evidence, retained successful slots, independently checked an agent program and verified the protected receipt. |
| Reader staging | Image workers at 21:15 and 22:15 Chicago had no eligible reader. | Kept Dec 28 live until activation and requested the existing worker directly on the staged reader. |

## Evidence and limitations

Job SHA-256: a1dbc98e7f55c32ec2baa6a9e21756e631e94e764aee685697749d912eb2f6a2. Original source: 5a8ab1d6e1156d3228cacb39ee4a3f8c0cb363cf. Original bundle: 587031471f323b81bedfbdc5b8ca923a962c26e5d3a89a06b4c04a2320b7ecb4.

The actual generation start is 2026-12-29T04:51:19.223Z; its provenance is executor_observed_before_first_native_call. No precise active native runtime is inferred.

Visual review path: external-image-packages/2026-12-29/reviews/live/semantic-pixel-review.json. Real pixel inspection is required; neither workflow success nor screenshot counts imply visual PASS.

Blue and yellow windows have separate badge readers on either side of a single rack of orange boxes. Both interfaces need an access check. At 320 px I can point to a black reader at each window. Same stock spans both, and Check both stays clear below.

A purple reel labeled Whole file sits beside 459 MB. A short section of tape passes through a reading head to the cassette beside 176 MB. The numbers describe memory in one test. At 320 px I can point to 176 MB beneath Short pieces and 459 MB at the large reel. The qualification One test remains distinct.

A red receiver repeats across the top row. Below it, an open parcel next to a green phone represents a new client problem for a reviewer to check. At 320 px I can point to the parcel beside New case and read Check reply across the same row. The red receiver stays separate above.

A film strip pairs a morning clock with an orange delivery van. The cropped clip keeps the van and loses the before-noon condition in this example. At 320 px I can point to the clock at the end of the Lost detail line. Only the van is inside the brackets on the right.

The bin labeled Stock now is empty. A pink carton in the morning inset reappears in the Sold later basket. Hold the order until someone checks current stock. At 320 px I can point to the pink carton in both earlier views and the empty bin on the left. Hold order and Check again remain legible.

Only the hook under Agreed carries a tag with Lina’s name. The empty hook under Asked shows why a meeting recap should leave a task unassigned if nobody agreed. At 320 px I can point to Lina on the left and read No owner below the empty hook on the right. Both headings are legible.

Owner personal artwork acceptance is not inferred. Preserve all accepted PNG bytes, prior receipts and existing recurrence. Unknown usage never blocks publication.
