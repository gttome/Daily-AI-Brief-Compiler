import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const live=process.argv[2]==='live';
const base='https://gttome.github.io/Daily-AI-Brief-Compiler/';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required']});
try{
 for(const [width,height,route] of [[320,568,'briefs/2026-12-12/'],[390,844,''],[640,360,'latest.html'],[768,1024,'briefs/2026-12-12/'],[1440,1000,'']]){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block'});
  page.setDefaultTimeout(12000);
  page.on('pageerror',err=>console.log('page error',err.message));
  if(!live)await page.route('**/*',r=>{
   const url=r.request().url().split('?')[0];
   if(!url.startsWith(base))return r.abort();
   const relative=url.slice(base.length)+(url.endsWith('/')?'index.html':'');
   const file=path.resolve('build/patched',relative);
   if(!file.startsWith(path.resolve('build/patched')+'/')||!fs.existsSync(file))return r.abort();
   return r.fulfill({path:file});
  });
  await page.goto(base+route+'?compact='+process.env.GITHUB_SHA,{waitUntil:'domcontentloaded'});
  const groups=page.locator('main .article-listen').filter({has:page.locator('.lab-story')});
  await groups.nth(5).waitFor({state:'attached'});
  assert.equal(await groups.count(),6);
  async function check(i,mode){
   await page.waitForFunction(()=>document.querySelector('#lab-audio').currentTime>0);
   await page.evaluate(()=>document.fonts.ready);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const metrics=await groups.nth(i).evaluate(el=>{
    const panel=document.querySelector('#reader-shell'),box=panel.getBoundingClientRect();
    // The share script inserts a toolbar between each h2 and its playback group.
    let title=el.previousElementSibling;
    while(title&&!title.matches('h2'))title=title.previousElementSibling;
    if(!title||!title.textContent.trim().startsWith((Number(el.querySelector('.lab-story').dataset.labStart)+1)+'.'))throw Error('Wrong article heading');
    return {heading:title.tagName,gap:title.getBoundingClientRect().top-box.bottom,
     height:box.height,overflow:Math.max(panel.scrollWidth-panel.clientWidth,document.documentElement.scrollWidth-innerWidth),buttons:el.querySelectorAll('button').length};
   });
   console.log(live?'live':'staged',width,mode,i,metrics);
   assert.equal(metrics.heading,'H2');assert.equal(metrics.buttons,4);
   assert(metrics.gap>=0&&metrics.gap<25&&metrics.height<=height*.49&&metrics.overflow<=1);
  }
  await groups.first().getByRole('button',{name:'Podcast',exact:true}).click();
  await check(0,'podcast');
  const chapters=page.locator('#lab-chapters');
  await chapters.selectOption('4');await check(4,'summary');
  await page.locator('#read-details summary').click();
  await chapters.selectOption('1');await check(1,'read-along');
  await groups.nth(3).getByRole('button',{name:'In Practice',exact:true}).click();
  await check(3,'practice');
  await page.close();
 }
}finally{await browser.close()}
