const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');

async function check(url){
 const browser=await chromium.launch({executablePath:process.env.DIVE_CHROME||'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required']});
 const rows=[],files=new Set();
 try{
  for(const version of ['short','full']){
   const page=await browser.newPage();
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const chapters=await page.evaluate(v=>readerEdition.versions[v].chapters.filter(c=>c.article),version);
   assert.equal(chapters.length,6);
   await page.locator('.listen-setup [data-lab-start]').click();
   await page.locator('[data-version-picker]').first().selectOption(version,{force:true});
   const audio=page.locator('#lab-audio');
   const playing=file=>page.waitForFunction(href=>{
    const a=document.getElementById('lab-audio');
    return a.currentSrc===new URL(href,location.href).href&&!a.paused&&a.currentTime>.04;
   },file,{timeout:50000});
   for(const [i,chapter] of chapters.entries()){
    const track=chapter.source.deepDive;
    assert(track,'Missing companion for '+chapter.id);
    const link=page.locator('[data-article-access="'+i+'"] a');
    assert(await link.isVisible());
    assert.equal(await link.getAttribute('href'),chapter.source.url);
    assert.equal(await link.getAttribute('target'),'_blank');
    await page.locator('#lab-chapters').selectOption(String(i));
    await playing(chapter.file);
    await audio.evaluate(el=>el.playbackRate=16);
    await playing(track.prompt);
    assert.equal(await page.locator('#choice-question').innerText(),'Would you like to hear In Practice?');
    await page.locator('#answer-yes').click();
    await playing(track.file);
    const seconds=await audio.evaluate(el=>el.duration);
    assert(seconds>=120&&seconds<=180&&Math.abs(track.duration-seconds)<.3);
    assert.equal(await page.locator('#choice textarea').inputValue(),track.captions.map(c=>c.text).join('\n'));
    assert.equal(await page.locator('#open-publisher').getAttribute('href'),chapter.source.url);
    await audio.evaluate(el=>el.playbackRate=16);
    const nextFile=await page.evaluate(i=>readerRuntime+'media/'+(i===5?'ask-section.mp3':'ask-next.mp3'),i);
    await playing(nextFile);
    await page.locator('#answer-yes').click();
    await page.waitForFunction(j=>document.getElementById('lab-chapters').value===String(j),i+1);
    rows.push({version,story:chapter.id,seconds});files.add(track.file);
    console.log('IN_PRACTICE_PLAYBACK',JSON.stringify(rows.at(-1)));
   }
   await page.close();
  }
  assert.equal(files.size,6);
  return {url,recordings:files.size,completed:rows.length,rows};
 }finally{await browser.close()}
}
check(process.argv[2]).then(r=>{if(process.argv[3])require('node:fs').writeFileSync(process.argv[3],JSON.stringify(r,null,2)+'\n');console.log('PASSED',r.completed,'article endings')}).catch(e=>{console.error(e);process.exitCode=1});
