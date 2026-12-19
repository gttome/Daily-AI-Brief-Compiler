const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');

async function check(url){
 const browser=await chromium.launch({executablePath:process.env.DIVE_CHROME||'/usr/bin/google-chrome',args:['--autoplay-policy=no-user-gesture-required']});
 const rows=[],files=new Set();
 try{
  for(const version of ['short','full']){
   const context=await browser.newContext({serviceWorkers:'block'});
   const origin=new URL(url);
   const edition=origin.pathname.split('/briefs/')[1]?.split('/')[0];
   const naturalAdvance=edition >= '2026-12-19';
   await context.route('**/*',route=>{
    const req=route.request(),u=new URL(req.url());
    const local=u.origin===origin.origin&&u.pathname.startsWith('/Daily-AI-Brief-Compiler/');
    const date=origin.pathname.split('/briefs/')[1]?.split('/')[0];
    const media=req.resourceType()==='media'&&u.origin==='https://github.com'&&
      u.pathname.startsWith('/gttome/Daily-AI-Brief-Compiler/releases/download/audio-'+date+'-')&&
      /^[a-f0-9]{20}\/[a-z0-9-]+\.mp3$/.test(u.pathname.split('audio-'+date+'-').at(-1))&&!u.search;
    return ['GET','HEAD'].includes(req.method())&&(local||media)?route.continue():route.abort();
   });
   await context.routeWebSocket('**/*',ws=>ws.close());
   const page=await context.newPage();
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const chapters=await page.evaluate(v=>readerEdition.versions[v].chapters.filter(c=>c.article),version);
   assert.equal(chapters.length,6);
   await page.locator('.listen-setup [data-lab-start]').click();
   await page.locator('[data-version-picker]').first().selectOption(version,{force:true});
   const audio=page.locator('#lab-audio');
   // Poll from Node so the page never needs dynamic code evaluation under CSP.
   const waitForPlaybackState=async(predicate,arg,{timeout=30000}={})=>{
    const deadline=Date.now()+timeout;
    do {
     if(await page.evaluate(predicate,arg))return;
     await new Promise(resolve=>setTimeout(resolve,60));
    } while(Date.now()<deadline);
    const state=await page.evaluate(()=>{
     const a=document.getElementById('lab-audio');
     return {chapter:document.getElementById('lab-chapters')?.value,
      paused:a?.paused,ended:a?.ended,time:a?.currentTime,error:a?.error?.code};
    });
    throw Error('Playback condition timed out '+JSON.stringify(state));
   };
   const playing=file=>waitForPlaybackState(href=>{
    const a=document.getElementById('lab-audio');
    return a.currentSrc===new URL(href,location.href).href&&!a.paused&&a.currentTime>.04;
   },file,{timeout:50000});
   const finish=()=>audio.evaluate(a=>{
    if(a.seekable.length&&a.seekable.end(a.seekable.length-1)>=a.duration-.3)a.currentTime=a.duration-.15;
    else a.playbackRate=16;
   });
   for(const [i,chapter] of chapters.entries()){
    const track=chapter.source.deepDive;
    assert(track,'Missing companion for '+chapter.id);
    const link=page.locator('[data-article-access="'+i+'"] a');
    assert(await link.isVisible());
    assert.equal(await link.getAttribute('href'),chapter.source.url);
    assert.equal(await link.getAttribute('target'),'_blank');
    await page.locator('#lab-chapters').selectOption(String(i));
    await playing(chapter.file);
    if(chapter.source.podcast){
     const episode=chapter.source.podcast;
     const menu=page.locator('#choice .article-listen');
     const panel=page.locator('.article-listen').filter({has:page.locator('[data-lab-start="'+i+'"]')});
     assert.equal(await panel.getByRole('button',{name:'Read article',exact:true}).isDisabled(),!chapter.source.file);
     await finish();await menu.waitFor();
     const sequence=version==='short'?[[episode,'Podcast'],[track,'In Practice']]:[[track,'In Practice'],[episode,'Podcast']];
     for(const [recording,label] of sequence){
      await menu.getByRole('button',{name:label,exact:true}).click();await playing(recording.file);
      const seconds=await audio.evaluate(a=>a.duration);
      assert(Math.abs(seconds-recording.duration)<.4);
      assert.equal(await page.locator('#choice textarea').inputValue(),recording.captions.map(c=>c.text).join('\n'));
      await finish();
      if(label===sequence[0][1]||chapter.source.file){await menu.waitFor({timeout:Math.ceil(recording.duration/16*1000)+30000});assert.equal(await menu.getByRole('button',{name:label,exact:true}).count(),0)}
     }
     if(chapter.source.file){await menu.getByRole('button',{name:'Read article',exact:true}).click();await playing(chapter.source.file);await finish()}
     const base=await page.evaluate(()=>readerEdition.choicePrompts);
     const transition=base+await page.evaluate(()=>readerEdition.releaseTransitions?'transition-':'transitions/');
     if(await page.locator('#finish-edition').count()){
      // Older published readers ask for confirmation. After the final available
      // choice the current reader must announce the move without another click.
      if(!naturalAdvance){
       await playing(transition+'offer-'+(i+1)+'.mp3');
       await finish();
       await waitForPlaybackState(()=>document.getElementById('lab-audio').ended);
       assert.equal(await page.locator('#lab-chapters').inputValue(),String(i));
       await page.locator('#answer-yes').click();
      }
      await playing(transition+'move-'+(i===5?'video':'article')+'.mp3');
      if(naturalAdvance){
       assert.equal(await page.locator('#lab-chapters').inputValue(),String(i));
       assert.equal(await menu.isVisible(),false);
       assert.equal(await page.locator('#answer-yes').isVisible(),false);
      }
     }else{
      await playing(base+(i===5?'videos':'next')+'.mp3');
     }
     await finish();
     await waitForPlaybackState(j=>document.getElementById('lab-chapters').value===String(j),i+1);
     if(naturalAdvance){
      const next=await page.evaluate(([v,j])=>readerEdition.versions[v].chapters[j].file,[version,i+1]);
      await playing(next);
     }
     rows.push({version,story:chapter.id,seconds:track.duration,podcast_seconds:episode.duration});files.add(track.file);
     console.log('ARTICLE_CHOICES_PASS',version,chapter.id);continue;
    }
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
    await waitForPlaybackState(j=>document.getElementById('lab-chapters').value===String(j),i+1);
    rows.push({version,story:chapter.id,seconds});files.add(track.file);
    console.log('IN_PRACTICE_PLAYBACK',JSON.stringify(rows.at(-1)));
   }
   await context.close();
  }
  assert.equal(files.size,6);
  return {url,recordings:files.size,completed:rows.length,rows};
 }finally{await browser.close()}
}
check(process.argv[2]).then(r=>{if(process.argv[3])require('node:fs').writeFileSync(process.argv[3],JSON.stringify(r,null,2)+'\n');console.log('PASSED',r.completed,'article endings')}).catch(e=>{console.error(e);process.exitCode=1});
