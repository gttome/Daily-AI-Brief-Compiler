import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright-core';

const receipt = JSON.parse(fs.readFileSync('build/reading-copy-receipt.json'));
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required']});
let count=0, hiddenChecks=0, articlePodcasts=0;
try{
 for(const [date,expected] of Object.entries(receipt.programs)){
  for(const width of [320,1440]){
   for(const version of ['short','full']){
    const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
    try{
     const page=await context.newPage();
     const url='https://gttome.github.io/Daily-AI-Brief-Compiler/briefs/'+date+'/?media-source-revision='+process.env.GITHUB_SHA;
     const publisherUrls=new Set(Object.values(expected));
     // Verify the browser opens the precise destination in a separate tab.
     // Do not download or play external publisher programs in this UI test.
     await context.route('**/*',route=>{
      const href=route.request().url();
      return publisherUrls.has(href)?route.fulfill({status:200,contentType:'text/plain',body:'Exact publisher destination'}):route.continue();
     });
     await page.goto(url,{waitUntil:'domcontentloaded'});
     const chapters=await page.evaluate(v=>readerEdition.versions[v].chapters.map(c=>({id:c.id,title:c.title,file:c.file,article:c.article,source:c.source?.url,podcast:c.source?.podcast?.file})),version);
     const link=page.locator('#lab-media-source');
     assert.equal(await link.count(),1);
     assert(!(await link.isVisible()));
     await page.locator('.listen-setup [data-lab-start]').click();
     await page.waitForFunction(()=>document.getElementById('lab-audio').currentSrc.includes('.mp3'));
     await page.locator('#more-toggle').click();
     await page.locator('[data-version-picker]').first().selectOption(version,{force:true});
     const audio=page.locator('#lab-audio');
     for(const [id,destination] of Object.entries(expected)){
      const index=chapters.findIndex(c=>c.id===id);
      assert(index>=0);
      await page.locator('#lab-chapters').selectOption(String(index));
      await link.waitFor({state:'visible'});
      assert.equal(await link.getAttribute('href'),destination);
      assert.equal(await link.getAttribute('target'),'_blank');
      assert((await link.getAttribute('rel')).includes('noopener'));
      assert.equal(await link.innerText(),id.includes('-video-')?'Watch original video':'Listen to original podcast');
      assert.equal(await page.locator('#read-details').evaluate(e=>e.open),false);
      await page.waitForFunction(file=>{const a=document.getElementById('lab-audio');return a.currentSrc===new URL(file,location.href).href},chapters[index].file);
      const [opened]=await Promise.all([context.waitForEvent('page'),link.click()]);
      await opened.waitForURL(destination);
      assert.equal(await opened.evaluate(()=>window.opener===null),true);
      assert.equal(page.url(),url);
      assert.equal(await page.locator('#lab-chapters').inputValue(),String(index));
      await opened.close();
      assert(await link.isVisible());
      count++;
     }
     for(const index of [0,chapters.findIndex(c=>c.id==='trending')]){
      assert(index>=0);
      await page.locator('#lab-chapters').selectOption(String(index));
      assert(!(await link.isVisible()));
      assert.equal(await link.getAttribute('href'),null);
      hiddenChecks++;
     }
     // Article-specific generated podcasts also expose their underlying source.
     // Close More controls: source access must not depend on opening them.
     const more=page.locator('#more-tools');
     if(await more.isVisible())await page.locator('#more-toggle').click();
     for(const [index,item] of chapters.entries()){
      if(!item.article||!item.podcast)continue;
      const group=page.locator('.article-listen').filter({has:page.locator('[data-lab-start="'+index+'"]')});
      await group.getByRole('button',{name:'Podcast',exact:true}).click();
      await link.waitFor({state:'visible'});
      assert.equal(await link.getAttribute('href'),item.source);
      assert.equal(await link.innerText(),'Read original article');
      assert.equal(await link.getAttribute('target'),'_blank');
      assert(!(await more.isVisible()));
      assert.equal(await page.locator('#read-details').evaluate(e=>e.open),false);
      await page.waitForFunction(file=>document.getElementById('lab-audio').currentSrc===new URL(file,location.href).href,item.podcast);
      articlePodcasts++;
     }
     console.log('MEDIA_LINKS_PASS',date,width,version);
    }finally{await context.close()}
   }
  }
 }
 assert.equal(count,32);assert.equal(hiddenChecks,16);assert.equal(articlePodcasts,48);
 console.log('MEDIA_SOURCE_LINK_TESTS_PASS',JSON.stringify({links:count,nonmedia_hidden:hiddenChecks,article_podcast_links:articlePodcasts}));
}finally{await browser.close()}
