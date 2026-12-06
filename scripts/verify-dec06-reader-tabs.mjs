import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright-core';

const base = 'https://gttome.github.io/Daily-AI-Brief-Compiler/';
const dated = 'briefs/2026-12-06/';
const ranking = new URL(dated+'trending-topics/',base);
const receipt = JSON.parse(fs.readFileSync('build/reading-copy-receipt.json'));
const origins = [...(receipt.current ? ['', 'latest.html', 'sources/'] : []), dated];
const browser = await chromium.launch({executablePath:'/usr/bin/google-chrome'});
try {
  for (const mobile of [false,true]) {
    const context = await browser.newContext({viewport:{width:mobile?320:1440,height:900},isMobile:mobile,hasTouch:mobile});
    const page = await context.newPage();
    for (const route of origins) {
      await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded'});
      const links = page.locator('a[href="'+ranking.pathname+'"]');
      const count = route==='sources/' ? 1 : 2;
      assert.equal(await links.count(),count);
      for (let i=0;i<count;i++) {
        const link = links.nth(i);
        await link.scrollIntoViewIfNeeded();
        await link.focus();
        const previous = [page.url(),await page.evaluate(()=>scrollY)];
        const [opened] = await Promise.all([context.waitForEvent('page'),mobile?link.tap():link.press('Enter')]);
        await opened.waitForURL(ranking.href);
        assert.equal(await opened.locator('ol#topic-ranking > li').count(),10);
        assert.deepEqual([page.url(),await page.evaluate(()=>scrollY)],previous);
        assert.equal(await opened.evaluate(()=>window.opener===null),true);
        await opened.close();
      }
    }
    await page.goto(ranking.href,{waitUntil:'domcontentloaded'});
    const source = page.locator('#topic-ranking a[href^="https://"]').first();
    const url = await source.getAttribute('href');
    // Check navigation to the exact external destination without loading publisher media.
    await context.route(url,r=>r.fulfill({status:200,contentType:'text/plain',body:'Destination check'}));
    const [opened] = await Promise.all([context.waitForEvent('page'),mobile?source.tap():source.click()]);
    await opened.waitForURL(url);
    assert.equal(page.url(),ranking.href);
    console.log((mobile?'Mobile':'Desktop')+' reader entrances, source link and tab isolation passed');
    await context.close();
  }
} finally { await browser.close(); }
