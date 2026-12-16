import test from 'node:test';
import assert from 'node:assert/strict';
import {claim} from '../operations/edition-lease.mjs';
test('recovery requires idle evidence and binds takeover to the observed lease',()=>{
 const args={edition:'2026-12-17',lane:'production',owner:'primary-1234567',now:1,active:false};
 const first=claim(args);
 assert.equal(first.sha,null);
 const next={...args,owner:'recovery-12345',prior:JSON.parse(first.content),priorBlob:'1'.repeat(40)};
 assert.throws(()=>claim(next));
 assert.throws(()=>claim({...next,now:999999,active:true}));
 assert.throws(()=>claim({...next,now:999999,priorBlob:null}));
 assert.equal(claim({...next,now:999999}).sha,next.priorBlob);
 assert.notEqual(first.path,claim({...args,lane:'vault'}).path);
});
