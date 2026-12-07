// Exercise production markup at the GitHub Pages repository path with genuine decoded MP3s.
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {chromium} = require('playwright-core');

async function verifySourceTransport(){
  const audio=document.querySelector('#lab-audio');
  const question=document.querySelector('#choice-question');
  const chapters=document.querySelector('#lab-chapters');
  const say=command=>window.testTranscript(command);
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function until(predicate,description,timeout=12000){
    const deadline=performance.now()+timeout;
    while(!predicate()){
      if(performance.now()>deadline)throw Error(description+' at '+audio.currentTime+' of '+audio.duration+', '+question.textContent);
      await wait(15);
    }
  }
  async function finish(){
    const next=()=>question.textContent.includes('next article?');
    const count=Math.ceil(audio.duration/15);
    for(let i=0;i<count&&!next();i++){
      const from=audio.currentTime,target=Math.min(from+15,audio.duration-.1);
      if(!say('jump forward'))throw Error('Forward command was rejected');
      await until(()=>next()||Math.abs(audio.currentTime-target)<.5,'Forward seek to '+target);
    }
    await until(next,'Missing next-article prompt');
    await until(()=>document.querySelector('#answer-clock').textContent.includes('6'),'Missing six-second response window');
  }
  await until(()=>audio.currentTime>1,'Source did not start');
  if(!say('stop')||!audio.paused)throw Error('Stop did not pause external playback');
  const stopped=audio.currentTime;
  await wait(200);
  if(audio.currentTime!==stopped)throw Error('Paused source moved');
  const resumedAt=new Promise(resolve=>audio.addEventListener('playing',()=>resolve(audio.currentTime),{once:true}));
  if(!say('continue'))throw Error('Continue was rejected');
  const resumed=await resumedAt;
  if(Math.abs(resumed-stopped)>.12)throw Error('Expected resume at '+stopped+', observed '+resumed);
  say('jump back');await until(()=>audio.currentTime<.5,'Backward seek to start');
  const forward=Math.min(audio.currentTime+15,audio.duration-.1);
  say('jump forward');await until(()=>Math.abs(audio.currentTime-forward)<.5,'Forward seek to '+forward);
  await finish();
  document.querySelector('#answer-yes').click();
  if(chapters.value!=='1')throw Error('Yes did not start the next article');
  document.querySelector('[data-direct-source="0"]').click();
  await until(()=>audio.currentTime>.2,'Second source playback did not start');
  await finish();
  await until(()=>question.textContent==='Reading paused.','Silence did not hold the next article');
  if(chapters.value!=='0'||!say('continue')||chapters.value!=='1')throw Error('Continue did not advance after silence');
}

async function check() {
  const server = spawn('python3.12', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1'],
    {cwd:process.argv[2],stdio:['ignore','pipe','ignore']});
  let browser;
  try {
    const [line] = await once(server.stdout,'data');
    const port = String(line).match(/port (\d+)/)[1];
    const origin = 'http://127.0.0.1:'+port;
    browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    await page.goto(origin+'/Daily-AI-Brief-Compiler/');
    const el=id=>page.locator('#'+id);
    assert.equal(await el('lab-chapters').locator('option').count(),19);
    assert.equal(await el('lab-speed').isVisible(),true);
    assert.equal(await page.locator('.star-feedback').count(),10);
    // The browser adapter below delivers recognized transcripts to the real player state machine.
    await page.evaluate(()=>{LocalCommands.start=async opts=>{window.testTranscript=opts.onText}});
    await el('voice-answer').click();
    await page.waitForFunction(()=>typeof window.testTranscript==='function');
    await el('lab-speed').selectOption('2');
    await page.locator('.listen-setup [data-lab-start]').click();
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>0);
    assert.equal(await el('lab-audio').evaluate(a=>a.playbackRate),1);
    assert.equal(await page.evaluate(()=>window.testTranscript('article three')),true);
    assert.equal(await el('lab-chapters').inputValue(),'2');
    await page.locator('[data-direct-source="0"]').click();
    await page.waitForFunction(()=>document.querySelector('#article-time').textContent.includes('total'));
    assert.equal(await page.evaluate(()=>window.testTranscript('how much time is left')),true);
    assert.equal(await page.evaluate(()=>window.testTranscript('stop')),true);
    assert.equal(await el('lab-audio').evaluate(a=>a.paused),true);
    assert.equal(await page.evaluate(()=>window.testTranscript('continue')),true);
    await page.waitForFunction(()=>!document.querySelector('audio').paused);
    assert.equal(await page.locator('audio').count(),1);
    await page.evaluate(verifySourceTransport);
    assert.deepEqual(errors,[]);
    console.log('Production-path Chrome rehearsal passed, including interruption during the spoken time report.');
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1});
