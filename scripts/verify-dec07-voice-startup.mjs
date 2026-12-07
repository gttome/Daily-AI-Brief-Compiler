import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',
 args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try{
 const page=await browser.newPage();
 await page.goto('https://gttome.github.io/Daily-AI-Brief-Compiler/briefs/2026-12-07/',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const status=document.querySelector('#mic-status');
  window.voiceStartupStates=[];
  new MutationObserver(()=>window.voiceStartupStates.push(status.textContent))
   .observe(status,{childList:true,subtree:true});
 });
 const started=Date.now();
 await page.locator('#voice-answer').click();
 await page.waitForFunction(()=>document.querySelector('#mic-status').textContent.startsWith('Listening for commands'),null,{timeout:210000});
 const states=await page.evaluate(()=>window.voiceStartupStates);
 assert(states.some(s=>/Loading English voice files \(14 of 14\)/.test(s)));
 assert(states.some(s=>s.includes('Starting on-device voice recognition')));
 await page.locator('.listen-setup [data-lab-start]').click();
 await page.waitForFunction(()=>!document.querySelector('audio').paused && document.querySelector('audio').currentTime>0.5);
 console.log(JSON.stringify({public_voice_startup:'PASS',audio_advanced:true,elapsed_seconds:(Date.now()-started)/1000,states}));
}finally{await browser.close()}
