import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {pinned,rewritePage,siteBase,packagePath} from './pinned-images.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));

export function plan(root,history,receipt,stage){
 const date=receipt.edition_date;
 assert.equal(receipt.result,'PREPARED_ONLY');
 assert.equal(stage.remote_git_readback,true);
 assert.equal(stage.package_head_sha,receipt.staged_package_head);
 assert.equal(stage.job_sha256,receipt.job_sha256);
 assert.equal(receipt.images.length,6);
 assert.equal(new Set(receipt.images.map(r=>r.story_id)).size,6);
 assert.equal(new Set(receipt.images.map(r=>r.route)).size,6);
 const images=receipt.images.map(row=>{
  const delivery_url=pinned(date,row.story_id,stage.package_head_sha);
  const match=stage.remote_assets.find(x=>x.story_id===row.story_id);
  assert.equal(match.source_url,delivery_url);
  for(const key of ['sha256','bytes','git_blob_sha'])assert.equal(match[key],row[key]);
  assert.equal(row.url,siteBase+row.route+'?v='+row.sha256.slice(0,12));
  assert.match(row.route,new RegExp('^briefs/images/'+date+'/dab-edition-'+date+'-m(01|02|10|11|12|14)[.]png$'));
  assert.ok(!fs.existsSync(path.join(history,row.route)));
  const file=path.join(root,row.route);
  assert.equal(fs.realpathSync(file),path.resolve(file));
  const bytes=fs.readFileSync(file);
  assert.equal(bytes.length,row.bytes);
  assert.equal(hash(bytes),row.sha256);
  assert.ok(bytes.equals(fs.readFileSync(packagePath(date,row.story_id))));
  return {...row,delivery_url};
 });
 const pages=new Map();
 for(const row of receipt.changed_paths.filter(r=>r.route.endsWith('.html'))){
  assert.ok(!row.route.includes('..')&&!row.route.startsWith('/'));
  const html=fs.readFileSync(path.join(root,row.route),'utf8');
  assert.equal(hash(html),row.sha256);
  pages.set(row.route,rewritePage(html,images,row.route.startsWith('stories/')));
 }
 assert.ok(pages.has('briefs/'+date+'/index.html'));
 assert.equal([...pages.keys()].filter(x=>x.startsWith('stories/')).length,6);
 return {pages,images,root};
}

export async function preview({pages,images,root},browser){
 const approved=new Map(images.map(r=>[r.delivery_url,r]));
 const seen=new Set();
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:width===390,hasTouch:width===390,serviceWorkers:'block'});
  await page.route('**/*',route=>{
   const req=route.request(),url=req.url();
   if(req.method()==='GET'&&req.resourceType()==='image'&&approved.has(url))return route.continue();
   if(url.startsWith(siteBase)&&pages.has(url.slice(siteBase.length)))
    return route.fulfill({contentType:'text/html',body:pages.get(url.slice(siteBase.length))});
   const relative=url.split('?')[0].slice(siteBase.length);
   if(url.startsWith(siteBase)&&req.resourceType()==='stylesheet'&&/^assets\/css\/[a-zA-Z0-9_-]+\.css$/.test(relative)&&fs.existsSync(path.join(root,relative)))
    return route.fulfill({path:path.join(root,relative)});
   return route.abort();
  });
  const route=[...pages.keys()].find(x=>x.startsWith('briefs/'));
  const responses=new Map();
  page.on('response',res=>{if(approved.has(res.url()))responses.set(res.url(),res)});
  await page.goto(siteBase+route,{waitUntil:'domcontentloaded',timeout:30000});
  await page.addStyleTag({content:'html,body {scroll-behavior:auto!important}'});
  const imgs=page.locator('main img[data-brief-image]');
  assert.equal(await imgs.count(),6);
  for(let i=0;i<6;i++){
   const img=imgs.nth(i);
   await img.scrollIntoViewIfNeeded({timeout:7000});
   const [url,w,h,alt]=await img.evaluate(async el=>{await el.decode();return [el.currentSrc,el.naturalWidth,el.naturalHeight,el.alt]});
   assert.ok(w===1200&&h===630&&alt&&approved.has(url));
   const response=responses.get(url);
   assert.equal(response.status(),200);
   assert.match(response.headers()['content-type'],/^image\/png\b/);
   assert.equal(hash(await response.body()),approved.get(url).sha256);
   seen.add(url);
   await page.locator('.premium-image-enlarge-button').nth(i).evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}));
   await page.locator('.premium-image-enlarge-button').nth(i).click({timeout:5000});
   const dialog=page.locator('dialog.premium-image-viewer[open]');
   assert.equal(await dialog.locator('a').getAttribute('href'),url);
   assert.deepEqual(await dialog.locator('img').evaluate(async el=>{await el.decode();return [el.currentSrc,el.naturalWidth,el.naturalHeight,el.alt]}),[url,w,h,alt]);
   await dialog.locator('button').click({timeout:5000});
  }
  assert.equal(responses.size,6);
  await page.close();
 }
 assert.equal(seen.size,6);
}

export function install(root,receiptPath,receipt,{pages,images}){
 // Only disposable candidate files are moved. Originals and history remain in place.
 const backup=path.join(path.dirname(root),'image-rollback-'+receipt.edition_date);
 fs.mkdirSync(backup);
 fs.copyFileSync(receiptPath,path.join(backup,'original.json'));
 for(const r of images)fs.renameSync(path.join(root,r.route),path.join(backup,path.basename(r.route)));
 for(const [route,body] of pages){
  const file=path.join(root,route),copy=path.join(backup,route);
  fs.mkdirSync(path.dirname(copy),{recursive:true});
  fs.copyFileSync(file,copy);
  fs.writeFileSync(file,body);
  Object.assign(receipt.changed_paths.find(r=>r.route===route),{bytes:Buffer.byteLength(body),sha256:hash(body)});
 }
 receipt.images=images.map(r=>({...r,url:r.delivery_url}));
 receipt.delivery='reviewed-git-png-v1';
 fs.writeFileSync(receiptPath,JSON.stringify(receipt,null,2)+'\n');
 console.log('Verified six original PNGs on desktop and mobile. PNG bytes outside Pages',images.reduce((s,r)=>s+r.bytes,0));
}
async function main(){
 const [root,history,receiptPath,stagePath]=process.argv.slice(2);
 const receipt=read(receiptPath);
 if(receipt.edition_date<'2026-12-16'||process.env.BRIEF_LOCAL_IMAGES==='1')return;
 assert.equal(receipt.staged_package_head,process.env.GITHUB_SHA);
 assert.equal(path.resolve(root),path.resolve('build/patched'));
 assert.equal(path.resolve(history),path.resolve('history/site'));
 const candidate=plan(root,history,receipt,read(stagePath));
 let browser;
 try{
  const {chromium}=createRequire(import.meta.url)('playwright-core');
  browser=await chromium.launch({executablePath:process.env.CHROME_BINARY,args:['--no-sandbox']});
  await preview(candidate,browser);
 }catch(error){
  console.warn('::warning::Image delivery rehearsal failed. Retaining all six local PNGs under the full site limit.',error.message.slice(0,240));
  return;
 }finally{await browser?.close()}
 install(root,receiptPath,receipt,candidate);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
