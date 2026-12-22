import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright-core';

const css=fs.readFileSync(new URL('../edition-audio/player/reader.css',import.meta.url),'utf8');
const chrome=['/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>fs.existsSync(p));

test('audited controls retain the explicit minimum target rule',()=>{
 const tail=css.slice(css.indexOf('/* Keep the compact reader\'s actionable controls'));
 assert.match(tail,/min-height:44px;\s*min-width:44px/);
 assert.match(tail,/#reader-shell #basic-controls select/);
 assert.match(tail,/#reader-shell #lab-panel summary\.read-switch/);
 assert.match(tail,/#reader-shell #choice button:not\(\[hidden\]\)/);
 assert.match(tail,/\.edition-overview li > a\[href\^="#"\]:not\(\[hidden\]\)/);
 assert.doesNotMatch(tail,/#open-publisher/);
});

test('compact reader has 44 CSS-pixel controls without horizontal overflow at representative widths',
  {skip:!chrome?'Chrome unavailable; rendered rehearsal not run':false},async()=>{
 const browser=await chromium.launch({executablePath:chrome});
 try{
  for(const [width,height] of [[320,568],[390,844],[768,1024],[1440,900]]){
   const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block'});
   try{
    await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style>
      <main class="main-content reader-release"><div id="reader-shell"><div id="basic-controls"><div class="lab-controls">
      <label>Chapter <select id="lab-chapters"><option>Give a video agent a shot list and a stop rule</option></select></label>
      <label>Speed <select id="lab-speed"><option>2×</option></select></label></div></div>
      <section id="lab-panel" aria-label="Edition audio player"><strong id="lab-now">Current article</strong>
      <a id="lab-media-source" href="#source">Read original article</a>
      <div class="reader-actions"><button class="lab-btn lab-main" id="play-toggle">Pause</button>
      <button class="lab-btn" id="more-toggle">More controls</button><button class="lab-btn" id="finish-edition">End edition</button></div>
      <div id="question-slot"><section id="choice"><div class="choice-actions"><button id="answer-yes">Podcast</button><button id="answer-no">Next</button><a id="open-publisher" href="#source">Original</a></div></section></div>
      <details id="read-details"><summary class="read-switch" id="read-caption">Read along</summary></details>
      <div id="more-tools"><label class="version-picker">Reading length <select data-version-picker><option>Short</option></select></label>
      <div class="tool-links"><button class="lab-btn" id="command-open">Commands</button><button class="lab-btn" id="player-mic">Enable voice</button><button class="lab-btn" id="player-help">Reader help</button><a id="lab-download" download>Download MP3</a></div>
      <div id="source-tools"><a href="#source">Read original publisher</a><a hidden href="#source">Hidden control</a></div></div>
      </section></div><button class="lab-btn">Play this section</button><button class="brief-share-button">Share</button><button class="premium-image-enlarge-button">Enlarge diagram</button>
      <div class="article-listen"><button class="lab-btn">Summary</button><button class="lab-btn" disabled>Read article</button><button class="lab-btn">Podcast</button><button class="lab-btn">In Practice</button></div>
      <section class="edition-overview"><ol>
        <li><a href="#story-1">One</a><span>Article · 5 min</span></li>
        <li><a href="#general">A longer video heading that wraps on a narrow screen without clipping the estimate</a><span>Video · 4:50</span></li>
      </ol></section></main>`);
    const result=await page.evaluate(()=>{
      const targets=[...document.querySelectorAll('.edition-overview li > a,#reader-shell button,#reader-shell select,#reader-shell summary,#reader-shell #lab-media-source,#reader-shell #lab-download,#source-tools a,.lab-btn,.brief-share-button,.premium-image-enlarge-button')].filter(el=>el.getBoundingClientRect().width&&el.getBoundingClientRect().height);
      const jumps=[...document.querySelectorAll('.edition-overview li > a')];
      return {jumps:jumps.filter(a=>a.getBoundingClientRect().bottom<=a.nextElementSibling.getBoundingClientRect().top).length,small:targets.filter(el=>{const r=el.getBoundingClientRect();return r.width<43.99||r.height<43.99}).map(el=>({label:el.textContent.trim(),width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height})),tested:targets.length,clip:document.documentElement.scrollWidth-innerWidth,hidden:document.querySelector('#source-tools a[hidden]').getBoundingClientRect().height,unoffered:document.querySelector('#open-publisher').getBoundingClientRect().height};
    });
    assert.equal(result.jumps,2,`${width}: overview links overlap reading estimates`);
    assert.ok(result.tested>=20,`${width}: too few usable fixture controls`);
    assert.deepEqual(result.small,[],`${width}: undersized touch controls`);
    assert.ok(result.clip<=1,`${width}: horizontal overflow ${result.clip}`);
    assert.equal(result.hidden,0,`${width}: hidden source control exposed`);
    assert.equal(result.unoffered,0,`${width}: suppressed publisher link exposed`);
    console.log('isolated touch-target fixture',width,result.tested,'controls');
   }finally{await page.close()}
  }
 }finally{await browser.close()}
});
