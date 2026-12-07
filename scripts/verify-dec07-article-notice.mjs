import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const base='https://gttome.github.io/Daily-AI-Brief-Compiler/briefs/2026-12-07/';
const names=['OpenAI','StepSecurity','arXiv','Cursor','Berkeley AI Research','Hatchery'];
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage();
 await page.goto(base,{waitUntil:'domcontentloaded'});
 const notices=new Set(),links=new Set(),failures=[];
 page.on('response',r=>{if(/bairblog|bair\.berkeley/.test(r.url()))console.log('Publisher HTTP',new URL(r.url()).hostname,r.status())});
 await page.locator('.listen-setup [data-lab-start]').click();
 for(const version of ['short','full']){
  await page.locator('[data-version-picker]').first().selectOption(version,{force:true});
  for(let i=0;i<6;i++){
   try{
   const card=page.locator('[data-article-access="'+i+'"]'),link=card.getByRole('link',{name:'Read at '+names[i],exact:true});
   const href=await link.getAttribute('href');
   assert.equal(href,await page.evaluate(idx=>readerEdition.versions.short.chapters[idx].source.url,i));
   assert.equal(await link.getAttribute('target'),'_blank');assert(await link.isVisible());links.add(href);
   await page.locator('#lab-chapters').selectOption(String(i));
   const a=page.locator('#lab-audio');
   await page.waitForFunction(()=>{const a=document.querySelector('#lab-audio');return !a.paused&&a.currentTime>.05&&a.currentSrc.includes('/audio/')});
   await a.evaluate(el=>el.playbackRate=16);
   if([0,1,5].includes(i)){
    await page.waitForFunction(()=>{const a=document.querySelector('#lab-audio');return a.currentSrc.endsWith('/article-unavailable.mp3')&&!a.paused&&a.currentTime>.05},null,{timeout:45000});
    assert((await page.locator('#choice-msg').innerText()).includes(names[i]));
    assert(await page.locator('#open-publisher').isVisible());
    assert.equal(await page.locator('#open-publisher').getAttribute('href'),href);
    assert.equal(await page.locator('#open-publisher').getAttribute('target'),'_blank');
    notices.add(await a.evaluate(el=>el.currentSrc));
    await a.evaluate(el=>el.playbackRate=16);
    await page.waitForFunction(()=>document.querySelector('#lab-audio').ended);
    assert(await page.locator('#open-publisher').isVisible());
    await page.getByRole('button',{name:'Continue the Brief',exact:true}).click();
    await page.waitForFunction(j=>document.querySelector('#lab-chapters').value===String(j),i+1);
   }else{
    await page.waitForFunction(()=>!document.querySelector('#choice').hidden&&document.querySelector('#choice-question').textContent==='Read the full article?',null,{timeout:45000});
    assert((await page.locator('#choice-subtitle').innerText()).includes(names[i]));
    await page.waitForFunction(()=>{const a=document.querySelector('#lab-audio');return a.currentSrc.endsWith('/ask-publisher-text.mp3')&&a.currentTime>.05&&!a.paused});
    if(version==='short'){
     await page.locator('#answer-yes').click();
     await page.waitForFunction(()=>{const a=document.querySelector('#lab-audio');return (a.currentSrc.startsWith('blob:')&&!a.paused&&a.currentTime>.05)||a.currentSrc.endsWith('/article-unavailable.mp3')},null,{timeout:200000});
     assert(!(await a.evaluate(el=>el.currentSrc.endsWith('/article-unavailable.mp3'))),'Unexpected fallback notice');
     assert((await page.locator('#choice textarea').inputValue()).length>=240);
    }else await page.locator('#answer-no').click();
   }
   console.log('ARTICLE_ACCESS '+JSON.stringify({version,publisher:names[i],route:[0,1,5].includes(i)?'notice and link':version==='short'?'Heart playback':'offer and skip'}));
   }catch(error){
    const status=await page.evaluate(()=>({message:document.querySelector('#choice-msg')?.textContent,
     characters:document.querySelector('#choice textarea')?.value.length||0,audio:document.querySelector('#lab-audio')?.currentSrc.split('/').at(-1)}));
    failures.push({version,publisher:names[i],error:error.message.split('\n')[0],...status});
    console.log('ARTICLE_FAILURE '+JSON.stringify(failures.at(-1)));
   }
  }
 }
 assert.deepEqual(failures,[]);
 assert.equal(notices.size,1);assert.equal(links.size,6);
 console.log('PASS twelve endings, six publisher links, three full-text playback starts and one shared recorded notice.');
}finally{await browser.close()}
