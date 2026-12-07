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
 const paths=[];let controls=null;
 for(let i=0;i<6;i++){
  await page.locator('[data-direct-source="'+i+'"]').click();
  await page.waitForFunction(()=>document.querySelector('textarea[aria-label^="Article text"]')||document.querySelector('#choice-msg').textContent.includes('First use downloads'),null,{timeout:30000});
  const paste=page.getByRole('textbox',{name:'Article text to read on this device'});const manual=await paste.count()>0;
  const exercise=manual&&!controls&&i<5;
  if(manual){await paste.fill(exercise?('The reader checks each word in the pre-training passage and keeps the same voice throughout the article as it moves to the next line ').repeat(2).trim()+'.':'The reader is ready.');await page.getByRole('button',{name:'Read in Kokoro Heart'}).click()}
  await page.waitForFunction(()=>{const a=document.querySelector('#lab-audio');return a.currentSrc.startsWith('blob:')&&!a.paused&&a.currentTime>.05},null,{timeout:180000});
  const pcm=await page.locator('#lab-audio').evaluate(async a=>{
   const buf=await(await fetch(a.currentSrc)).arrayBuffer(),s=new Int16Array(buf,44);
   let energy=0;for(const x of s)energy+=x*x;
   return {rate:new DataView(buf).getUint32(24,true),duration:a.duration,rms:Math.round(Math.sqrt(energy/s.length))};
  });
  assert.equal(pcm.rate,24000);assert(pcm.rms>100);paths.push({article:i+1,mode:manual?'manual sample':'direct publisher',...pcm});
  if(exercise){
   const a=page.locator('#lab-audio'),t=()=>a.evaluate(el=>el.currentTime);
   await page.locator('#play-toggle').click();const stopped=await t();
   await page.waitForTimeout(400);assert(Math.abs(await t()-stopped)<.05);
   await page.locator('#play-toggle').click();
   await page.waitForFunction(old=>{const a=document.querySelector('#lab-audio');return !a.paused&&a.currentTime>old+.1},stopped);
   const resumed=await t();assert(resumed<stopped+2);
   await page.locator('#more-toggle').click();
   const jump=async label=>{await page.locator('#command-open').click();await page.getByRole('button',{name:label,exact:true}).click();await page.waitForFunction(()=>!document.querySelector('#lab-audio').paused)};
   const before=await t();await jump('Forward 15 seconds');const forward=await t();
   assert(forward-before>14&&forward-before<17);
   await jump('Back 15 seconds');const back=await t();assert(forward-back>13&&forward-back<16);
   await a.evaluate(el=>el.playbackRate=16);
   await page.waitForFunction(()=>document.querySelector('#choice-question').textContent.includes('read the next article?'));
   await page.waitForFunction(()=>document.querySelector('#lab-audio').ended);
   const start=await page.evaluate(()=>performance.now());
   await page.waitForFunction(()=>document.querySelector('#choice-question').textContent==='Reading paused.');
   const silenceMs=Math.round(await page.evaluate(()=>performance.now())-start);assert(silenceMs>5500&&silenceMs<7500);
   controls={sampleArticle:i+1,stopped,resumed,before,forward,back,nextQuestion:true,silenceMs};
  }else await page.locator('#answer-no').click();
 }
 console.log('DEC07_HEART_BROWSER '+JSON.stringify({offers:offers.length,paths,controls}));
}finally{await browser.close()}
