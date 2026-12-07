import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required']});
try{
 const page=await browser.newPage();
 await page.goto('https://gttome.github.io/Daily-AI-Brief-Compiler/briefs/2026-12-07/',{waitUntil:'domcontentloaded'});
 await page.locator('.listen-setup [data-lab-start]').click();
 const results=[];
 for(let i=0;i<6;i++){
  await page.locator('#lab-chapters').selectOption(String(i));
  await page.waitForFunction(()=>{const a=document.querySelector('#lab-audio');return !a.paused&&a.currentTime>.02});
  await page.locator('#lab-audio').evaluate(a=>a.playbackRate=16);
  await page.waitForFunction(()=>document.querySelector('#choice-question').textContent==='Read the full article?'&&!document.querySelector('#choice').hidden,null,{timeout:45000});
  await page.locator('#answer-yes').click();
  await page.waitForFunction(()=>!!document.querySelector('#choice textarea'),null,{timeout:36000});
  const field=page.locator('#choice textarea');
  const size=await field.evaluate(el=>el.value.length);
  if(size){
   assert(size>=240);assert(await field.evaluate(el=>el.readOnly));
   await page.getByText('View article text',{exact:true}).click();
   assert(await field.isVisible());
   await page.waitForFunction(()=>{const a=document.querySelector('#lab-audio');return a.currentSrc.startsWith('blob:')&&!a.paused&&a.currentTime>.05},null,{timeout:180000});
  }else{
   assert(await field.isEditable());
  }
  results.push({article:i+1,autoFilled:size>0,characters:size});
  console.log('READER_PREFILL '+JSON.stringify(results.at(-1)));
 }
 for(const i of [2,3,4])assert(results[i].autoFilled,'Article '+(i+1)+' must load from its publisher');
}finally{await browser.close()}
