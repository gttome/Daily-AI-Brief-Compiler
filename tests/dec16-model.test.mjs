import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const code=execFileSync('python3',['-c','import pages_model as p;print(p.worker().decode())'],{cwd:'edition-audio'}).toString();
test('Dec 16 publication uses a hash-checked model without re-encoding archived audio',()=>{
 assert.match(code,/await verifiedHeartModel\(\)/);
 assert.match(code,/crypto.subtle.digest/);
 assert.match(readFileSync('edition-audio/stage.py','utf8'),/date == '2026-12-15' and existing/);
});
test('Verify real pinned speech and cached playback on the capacity PR',{skip:process.env.GITHUB_HEAD_REF!=='capacity/dec16-heart'},async()=>{
 const {chromium}=await import('playwright-core');
 const server=createServer(async(req,res)=>{
  try{
   if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<title>Speech check</title>');return}
   if(req.url==='/worker.mjs'){res.setHeader('Content-Type','text/javascript');res.end(code);return}
   if(!/^\/[a-zA-Z0-9._-]+$/.test(req.url)||req.url==='/model.onnx'){res.writeHead(404);res.end();return}
   const r=await fetch('https://gttome.github.io/Daily-AI-Brief-Compiler/reader-assets/heart-v1'+req.url);
   res.writeHead(r.status,{'Content-Type':r.headers.get('content-type')||'application/octet-stream'});
   res.end(Buffer.from(await r.arrayBuffer()));
  }catch(e){console.error(e);res.writeHead(500);res.end()}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({channel:'chrome',headless:true});
  const page=await browser.newPage();
  page.on('console',m=>console.log(m.text()));
  page.on('requestfailed',r=>console.log(r.url(),r.failure()));
  await page.goto('http://127.0.0.1:'+server.address().port);
  const speak=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
   const w=new Worker('/worker.mjs',{type:'module'});
   const timer=setTimeout(()=>reject(Error('speech timeout')),170000);
   w.onerror=e=>reject(Error(e.message));
   w.onmessage=({data})=>{
    clearTimeout(timer);w.terminate();
    if(data.error)return reject(Error(data.error));
    const h=new DataView(data.buffer);
    resolve([h.getUint32(24,true),data.duration,new Int16Array(data.buffer,44).some(n=>Math.abs(n)>100)]);
   };
   w.postMessage({id:1,text:'Welcome to the Daily AI Brief.'});
  }));
  const cold=await speak();
  console.log('Verified cold voice',cold);
  assert.equal(cold[0],24000);assert.ok(cold[1]>0.5&&cold[2]);
  await page.context().route('https://raw.githubusercontent.com/**',r=>r.abort());
  assert.deepEqual(await speak(),cold);
  console.log('Verified cached voice with remote model blocked');
 }finally{await browser?.close();server.closeAllConnections();server.close()}
});
