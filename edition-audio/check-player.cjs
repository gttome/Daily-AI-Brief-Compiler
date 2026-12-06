// Exercise production markup at the GitHub Pages repository path with genuine decoded MP3s.
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {chromium} = require('playwright-core');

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
    const media=el('lab-audio');
    const command=words=>page.evaluate(words=>window.testTranscript(words),words);
    const time=()=>media.evaluate(a=>a.currentTime);
    const finishSource=async()=>{
      const duration=await media.evaluate(a=>a.duration);
      const jumps=Math.ceil(duration/15);
      for(let i=0;i<jumps;i++){
        if((await el('choice-question').innerText()).includes('next article?'))break;
        const from=await time();
        assert.equal(await command('jump forward'),true);
        await page.waitForFunction(from=>document.querySelector('#choice-question').textContent.includes('next article?')
          || document.querySelector('audio').currentTime>=Math.min(from+14.5,document.querySelector('audio').duration-.15),from);
      }
      await page.waitForFunction(()=>document.querySelector('#choice-question').textContent.includes('next article?'));
    };
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>.6);
    assert.equal(await command('stop'),true);
    const stopped=await time();
    await command('continue');
    const resumed=await time();
    assert.ok(resumed>=stopped && resumed<stopped+.5);
    await command('jump back');
    assert.ok((await time())<.5);
    const duration=await media.evaluate(a=>a.duration);
    const expectedJump=Math.min(15,duration-.1);
    await command('jump forward');
    await page.waitForFunction(t=>Math.abs(document.querySelector('audio').currentTime-t)<.65,expectedJump);
    // A short recording may already be finishing after the forward jump.
    if(!(await el('choice-question').innerText()).includes('next article?'))await finishSource();
    await page.waitForFunction(()=>document.querySelector('#answer-clock').textContent.includes('6'));
    await el('answer-yes').click();
    assert.equal(await el('lab-chapters').inputValue(),'1');
    await page.locator('[data-direct-source="0"]').click();
    await page.waitForFunction(()=>document.querySelector('audio').currentTime>0);
    await finishSource();
    await page.waitForFunction(()=>document.querySelector('#choice-question').textContent==='Reading paused.',{},{timeout:15000});
    assert.equal(await el('lab-chapters').inputValue(),'0');
    await command('continue');
    assert.equal(await el('lab-chapters').inputValue(),'1');
    assert.deepEqual(errors,[]);
    console.log('Production-path Chrome rehearsal passed, including interruption during the spoken time report.');
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1});
