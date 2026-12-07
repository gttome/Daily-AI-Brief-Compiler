const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const pageUrl=process.env.DIVE_TEST_URL||'https://gttome.github.io/Daily-AI-Brief-Compiler/briefs/2026-12-07/';
const publisher='https://openai.com/index/bringing-dots-to-more-people-in-chatgpt/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.DIVE_CHROME||'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required']});
 try{
  for(const version of ['short','full']){
   const page=await browser.newPage();
   await page.goto(pageUrl,{waitUntil:'domcontentloaded'});
   const card=page.locator('[data-article-access="0"]');
   assert.equal(await card.getByRole('link',{name:'Read original at OpenAI'}).getAttribute('href'),publisher);
   assert((await card.innerText()).includes('In Practice'));
   assert.equal(await card.locator('a').getAttribute('target'),'_blank');
   await page.locator('.listen-setup [data-lab-start]').click();
   await page.locator('[data-version-picker]').first().selectOption(version,{force:true});
   await page.locator('#lab-chapters').selectOption('0');
   const audio=page.locator('#lab-audio');
   await page.waitForFunction(()=>{const a=document.querySelector('#lab-audio');return !a.paused&&a.currentTime>.05});
   await audio.evaluate(a=>a.playbackRate=16);
   const playing=(name)=>page.waitForFunction(file=>{const a=document.querySelector('#lab-audio');return a.currentSrc.endsWith('/'+file)&&!a.paused&&a.currentTime>.05},name,{timeout:45000});
   await playing('invitation.mp3');
   assert((await page.locator('#choice-question').innerText()).includes('In Practice'));
   await page.locator('#answer-yes').click();
   await playing('in-practice.mp3');
   assert.equal(await page.locator('#open-publisher').getAttribute('href'),publisher);
   assert(await page.locator('#open-publisher').isVisible());
   const transcript=await page.locator('#choice textarea').inputValue();
   assert(transcript.includes('workshop'));
   assert(!/deep dive|read the original|link in the Brief/i.test(transcript));
   assert.equal(await page.locator('#choice-question').innerText(),'In Practice');
   assert(await page.getByText('Read the In Practice transcript',{exact:true}).isVisible());
   const track=await audio.evaluate(a=>({seconds:a.duration,src:a.currentSrc}));
   assert(track.seconds>=120 && track.seconds<=180);
   await audio.evaluate(a=>{a.playbackRate=16});
   await playing('ask-next.mp3');
   await page.locator('#answer-yes').click();
   await page.waitForFunction(()=>document.querySelector('#lab-chapters').value==='1');
   assert.equal(await page.evaluate(()=>Object.values(readerEdition.versions).flatMap(v=>v.chapters.filter(c=>c.source?.deepDive)).length),2);
   console.log('IN_PRACTICE_PASS',version,JSON.stringify(track));
   if(version==='full'){
    await page.locator('[data-direct-source="0"]').click();
    await playing('in-practice.mp3');
    await page.locator('#answer-no').click();
    await page.locator('[data-direct-source="1"]').click();
    await playing('article-unavailable.mp3');
    console.log('IN_PRACTICE_PASS direct play and next story shared notice');
   }
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
