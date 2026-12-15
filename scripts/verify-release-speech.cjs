const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash}=require('node:crypto');
const samples=JSON.parse(fs.readFileSync(process.argv[2]));
const root=process.argv[3];
assert.match(root,/^https:\/\/github\.com\/gttome\/Daily-AI-Brief-Compiler\/releases\/download\/audio-[a-z0-9-]+\/$/);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage']});
 try{
  const p=await browser.newPage({acceptDownloads:true,serviceWorkers:'block'});
  p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')console.log(new URL(r.url()).hostname,r.failure())});
  const base='https://gttome.github.io/Daily-AI-Brief-Compiler/';
  await p.route(base,r=>r.fulfill({contentType:'text/html',body:'<audio controls></audio><a download>Download</a>'}));
  await p.goto(base,{waitUntil:'domcontentloaded'});
  for(const s of samples){
   assert.match(s.name,/^[A-Za-z0-9_-]+\.mp3$/);
   const url=root+s.name;
   const result=await p.evaluate(async src=>{
    const a=document.querySelector('audio');
    const wait=event=>new Promise((ok,bad)=>{
     const timer=setTimeout(()=>bad(Error(event+' timeout')),30000);
     a.addEventListener(event,()=>{clearTimeout(timer);ok()},{once:true});
     a.onerror=()=>{clearTimeout(timer);bad(Error(a.error?.message||'playback failed'))};
    });
    const loaded=wait('loadedmetadata');a.src=src;await loaded;
    const duration=a.duration;
    await a.play();await wait('timeupdate');a.pause();
    const target=duration*0.55;const seek=wait('seeked');a.currentTime=target;await seek;
    await a.play();await wait('timeupdate');a.pause();
    return [duration,a.currentTime,a.seekable.length,a.currentSrc===src];
   },url);
   console.log(s.name,result);
   assert.ok(result[0]>0&&result[1]>result[0]*.54&&result[2]&&result[3]);
   if(s.name==='short.mp3'||s.name==='full.mp3'||s.download){
    await p.locator('a').evaluate((el,href)=>el.href=href,url);
    const [dl]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.locator('a').click()]);
    assert.equal(createHash('sha256').update(fs.readFileSync(await dl.path())).digest('hex'),s.sha256);
    console.log('Download verified',s.name);
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
