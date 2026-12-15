// Private offline rehearsal. Writes only into a dedicated store outside Pages.
// The immutable history snapshot supplies shared resources and local media.
// A store contains reader HTML and is never itself a public web root.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {baseline,build,editionPack,treeAt} from './catalog.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const encode=x=>Buffer.from(JSON.stringify(x)+'\n');
const hash=/^[a-f0-9]{64}$/;
function object(root,key){
 assert.match(key,hash);
 const file=path.join(root,key);
 assert.ok(fs.lstatSync(file).isFile());
 const data=fs.readFileSync(file);
 assert.equal(sha(data),key,'Stored object mismatch');
 return data;
}
function put(root,data){
 const key=sha(data);
 const file=path.join(root,key);
 if(!fs.existsSync(file))fs.writeFileSync(file,data,{flag:'wx',mode:0o600});
 object(root,key);
 return key;
}
function pointer(root){
 const f=path.join(root,'current');
 if(!fs.existsSync(f))return null;
 assert.ok(fs.lstatSync(f).isFile());
 const id=fs.readFileSync(f,'utf8').trim();
 assert.match(id,hash);
 return id;
}
export function openEdition(root,key=pointer(root)){
 const meta=JSON.parse(object(root,key));
 assert.equal(meta.schema,'brief-offline-v1');
 const bundle=JSON.parse(gunzipSync(object(root,meta.pack),{maxOutputLength:32*1024*1024}));
 const files=new Map();
 for(const [name,record] of Object.entries(bundle)){
  const data=Buffer.from(record.body,'base64');
  assert.equal(sha(data),record.digest);
  files.set(name,data);
 }
 assert.equal(sha(files.get('window.json')),meta.receipt.window_sha256);
 for(const [name,v] of Object.entries(meta.receipt.home))assert.equal(sha(files.get(name)),v.sha256);
 return {meta,key,files};
}
export function switchTo(root,key,expected){
 const {meta}=openEdition(root,key);
 assert.equal(meta.receipt.publication_authority,false);
 const lock=path.join(root,'.switch');
 const handle=fs.openSync(lock,'wx',0o600);
 const tmp=path.join(root,'.pointer-'+randomUUID());
 try{
  assert.equal(pointer(root),expected,'Stale predecessor');
  fs.writeFileSync(tmp,key+'\n',{flag:'wx',mode:0o600});
  fs.renameSync(tmp,path.join(root,'current'));
 }finally{fs.rmSync(tmp,{force:true});fs.closeSync(handle);fs.unlinkSync(lock)}
}
export function stage(root,catalog,archive,base,now,read){
 const {receipt,packed}=editionPack(catalog,archive,base,now,read);
 assert.equal(receipt.missing_paths,0,'Historical path missing');
 assert.ok(receipt.overlay_within_target&&receipt.reader_margin>=0&&receipt.final_margin>=0,'Capacity exceeded');
 fs.mkdirSync(root,{recursive:true,mode:0o700});
 assert.ok(fs.lstatSync(root).isDirectory());
 const pack=put(root,packed);
 const key=put(root,encode({schema:'brief-offline-v1',receipt,pack,
  release:catalog.released_audio,months:catalog.months,requires_history:catalog.history}));
 return openEdition(root,key);
}
export function rehearse(root,ref){
 const now=treeAt(ref);
 const read=p=>execFileSync('git',['show',ref+':site/'+p],{maxBuffer:32*1024*1024});
 const {catalog}=build(ref,new Set(now.keys()),read);
 const prior=pointer(root);
 const {meta,key}=stage(root,catalog,JSON.parse(read('data/archive-index.json')),treeAt(baseline),now,read);
 if(prior!==key){
  if(prior)assert.ok(openEdition(root,prior).meta.receipt.edition<=catalog.edition,'Use explicit rollback');
  switchTo(root,key,prior);
 }
 return {key,prior,bytes:object(root,meta.pack).length,receipt:meta.receipt};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [, ,folder,ref,expected]=process.argv;
 assert.ok(folder&&path.isAbsolute(folder),'Supply a dedicated private absolute directory');
 const root=path.resolve(folder);
 const checkout=fs.realpathSync(execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim());
 assert.ok(fs.existsSync(root)&&fs.lstatSync(root).isDirectory());
 const rel=path.relative(checkout,fs.realpathSync(root));
 assert.ok(rel.startsWith('..'+path.sep)||path.isAbsolute(rel),'Store must be outside checkout');
 if(expected){switchTo(root,ref,expected);console.log('Local pointer restored',ref)}
 else console.log(JSON.stringify(rehearse(root,ref),null,2));
}
