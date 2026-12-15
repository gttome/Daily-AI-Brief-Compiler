import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

test('All historical raw image paths remain available without modifying Pages',()=>{
 const digest=key=>crypto.createHash('sha256').update(fs.readFileSync(key)).digest('hex');
 const list=JSON.parse(fs.readFileSync('contracts/legacy-archive-aliases.json','utf8'));
 assert.equal(new Set(list.map(x=>x.path)).size,159);
 for(const item of list){
  assert.match(item.path,/^briefs\/images\/2026-0[89]-\d\d\/[a-zA-Z0-9_.-]+\.(png|svg)$/);
  assert.equal(digest(item.path),item.sha256,item.path);
  if(item.snapshot)assert.equal(digest(path.join('vendor/production-reader/snapshot',item.snapshot)),item.sha256);
 }
});
