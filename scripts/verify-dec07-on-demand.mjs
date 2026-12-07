import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage();
 await page.goto('https://gttome.github.io/Daily-AI-Brief-Compiler/briefs/2026-12-07/',{waitUntil:'domcontentloaded'});
 assert.equal(await page.locator('[data-direct-source]').count(),6);
 await page.locator('.listen-setup [data-lab-start]').click();
 const offers=[];
 for(const version of ['short','full']){
  await page.locator('[data-version-picker]').first().selectOption(version,{force:true});
  for(let i=0;i<6;i++){
   await page.locator('#lab-chapters').selectOption(String(i));
   await page.waitForFunction(()=>{const a=document.querySelector('#lab-audio');return !a.paused&&a.currentTime>0&&a.readyState>=2});
   await page.locator('#lab-audio').evaluate(a=>a.playbackRate=16);
   await page.waitForFunction(()=>!document.querySelector('#choice').hidden&&document.querySelector('#choice-question').textContent==='Read the full article?',null,{timeout:45000});
   offers.push([version,i+1]);await page.locator('#answer-no').click();
  }
 }
 const paths=[];
 for(let i=0;i<6;i++){
  await page.locator('[data-direct-source="'+i+'"]').click();
  await page.waitForFunction(()=>document.querySelector('textarea[aria-label^="Article text"]')||document.querySelector('#choice-msg').textContent.includes('First use downloads'),null,{timeout:30000});
  const paste=page.getByRole('textbox',{name:'Article text to read on this device'});const manual=await paste.count()>0;
  if(manual){await paste.fill('The reader is ready.');await page.getByRole('button',{name:'Read in Kokoro Heart'}).click()}
  await page.waitForFunction(()=>{const a=document.querySelector('#lab-audio');return a.currentSrc.startsWith('blob:')&&!a.paused&&a.currentTime>.05},null,{timeout:180000});
  const pcm=await page.locator('#lab-audio').evaluate(async a=>{
   const buf=await(await fetch(a.currentSrc)).arrayBuffer(),s=new Int16Array(buf,44);
   let energy=0;for(const x of s)energy+=x*x;
   return {rate:new DataView(buf).getUint32(24,true),duration:a.duration,rms:Math.round(Math.sqrt(energy/s.length))};
  });
  assert.equal(pcm.rate,24000);assert(pcm.rms>100);paths.push({article:i+1,mode:manual?'manual sample':'direct publisher',...pcm});
  await page.locator('#answer-no').click();
 }
 console.log('DEC07_HEART_BROWSER '+JSON.stringify({offers:offers.length,paths}));
}finally{await browser.close()}
