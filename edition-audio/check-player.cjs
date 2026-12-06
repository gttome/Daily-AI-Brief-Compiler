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
    assert.equal(await page.evaluate(()=>window.testTranscript('next')),true);
    assert.equal(await el('lab-chapters').inputValue(),'1');
    assert.deepEqual(errors,[]);
    console.log('Production-path Chrome rehearsal passed, including interruption during the spoken time report.');
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
}
check().catch(error=>{console.error(error);process.exitCode=1});
