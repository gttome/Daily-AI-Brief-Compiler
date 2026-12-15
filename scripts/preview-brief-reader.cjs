// Use the Chromium installation already used by media verification. No external fetches.
const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const root=path.resolve(process.env.BRIEF_STAGE_DIR),base='https://gttome.github.io/Daily-AI-Brief-Compiler/';
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',route=>{
   const url=route.request().url().split('?')[0];
   if(!url.startsWith(base)||!['document','stylesheet','script'].includes(route.request().resourceType()))return route.abort();
   const file=path.resolve(root,url.slice(base.length));
   return file.startsWith(root+'/')&&fs.existsSync(file)&&fs.statSync(file).isFile()?route.fulfill({path:file}):route.abort();
  });
  await page.goto(base+'briefs/'+process.env.TARGET_DATE+'/index.html',{waitUntil:'domcontentloaded'});
  for(const width of [320,390,768,1440]){
   await page.setViewportSize({width,height:844});
   const result=await page.evaluate(()=>{
    const shell=document.getElementById('reader-shell');
    const choices=[...document.querySelectorAll('.track-preview button')];
    const ready=choices.filter(b=>{
     const note=document.getElementById(b.getAttribute('aria-describedby'));
     return note?.querySelector('strong')?.textContent.includes('at 1×') &&
       b.offsetHeight>=44 && b.getBoundingClientRect().right<=innerWidth+1;
    }).length;
    return {ready,leads:document.querySelectorAll('details.p1').length,
     tasks:[...document.querySelectorAll('.book-bridge strong')].filter(n=>n.textContent==='Your output').length,
     closing:!!document.getElementById('p1-close'),panel:!!shell,buttons:document.querySelectorAll('.article-listen .lab-story').length,
     overflow:document.documentElement.scrollWidth-innerWidth,panelOverflow:shell?shell.scrollWidth-shell.clientWidth:null,
     editions:document.querySelectorAll('[data-version-picker] option').length,
     voice:!!document.querySelector('#voice-answer'),readAlong:!!document.querySelector('#read-before'),
     articles:typeof readerEdition==='object' && readerEdition.versions.short.chapters.filter(c=>c.article && c.source?.podcast && c.source?.deepDive).length};
   });
   console.log('Reader preflight',width,result);
   if(process.env.TARGET_DATE>='2026-12-16'&&(result.ready!==12||result.leads!==2||result.tasks!==6||!result.closing))
    console.warn('::warning::Review Phase One preview coverage at '+width+'px');
   if(process.env.BRIEF_READER_REQUIRED==='1'&&(!result.panel||result.buttons!==6||result.editions!==2||!result.voice||!result.readAlong||result.articles!==6))
    throw Error('Required current-edition reader controls or source-bound tracks are missing at '+width+' pixels');
   if(!result.panel||result.buttons!==6||result.overflow>1||result.panelOverflow>1)
    console.warn('::warning::Check reader layout at '+width+'px. Keep publication moving.');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
