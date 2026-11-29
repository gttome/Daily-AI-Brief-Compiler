import test from 'node:test';import assert from 'node:assert/strict';
import {reviewOriginalProtectedFailure} from '../operations/first-failure-diagnostics.mjs';
const x={edition_date:'2026-11-16',stage:'PRESEAL_VIDEO',run_url:'https://github.com/gttome/Daily-AI-Brief-Compiler/actions/runs/43662900216'};
test('classifies only actual original protected error, never broad stage',()=>{
 const classified=reviewOriginalProtectedFailure({...x,original_log_excerpt:'production_evidence:video_candidate_review_incomplete:3'});
 assert.equal(classified.root_cause_code,'PRESEAL_VIDEO_SUBSTANTIVE_REVIEW_INCOMPLETE');
 assert.equal(classified.evidence_ref,x.run_url);
 assert.equal(reviewOriginalProtectedFailure({...x,original_log_excerpt:'exit code 1'}).status,'UNCLASSIFIED');
 assert.equal(reviewOriginalProtectedFailure({...x,run_url:'https://example.org/fake',original_log_excerpt:'PRESEAL_ARCHIVE_REPEAT'}).status,'UNCLASSIFIED');
});

test('November 29 original YouTube channel identity failure is classified only with literal job evidence',()=>{
 const actual={edition_date:'2026-11-29',stage:'PRESEAL_VIDEO',
  run_url:'https://github.com/gttome/Daily-AI-Brief-Compiler/actions/runs/46211116732'};
 const r=reviewOriginalProtectedFailure({...actual,original_log_excerpt:
  'production_evidence:verified_youtube_channel_identity_required'});
 assert.equal(r.root_cause_code,'PRESEAL_VIDEO_CHANNEL_IDENTITY_UNVERIFIED');
 assert.equal(r.status,'CLASSIFIED_ORIGINAL_DIAGNOSTIC');
 assert.equal(reviewOriginalProtectedFailure({...actual,original_log_excerpt:
  'PRESEAL_VIDEO exited code 1 without specific cause'}).status,'UNCLASSIFIED');
});
