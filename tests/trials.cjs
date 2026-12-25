// После npm run build:playtest. Только файлы, отдельная память браузера.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

async function test() {
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:320,height:568},offline:true});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
    page.setDefaultTimeout(4000);
    async function open(id, coins) {
      const file = id ? 'playtest/farm-' + id + '.html' : 'farm-standalone.html';
      await page.goto(pathToFileURL(path.resolve(__dirname,'../dist',file)).href);
      await page.waitForSelector('#plot-0');
      assert.deepEqual(await page.evaluate(() => [saveKey(), S.coins, S.plots[0]?.crop || null]),
        ['happyfarm_v1:offline' + (id ? ':trial:' + id : ''), coins, coins === 45 ? 'wheat' : null]);
    }
    await open(null,50);
    for(let i=1;i<=10;i++) {
      const id = String(i).padStart(2,'0');
      await open(id,50);
      await page.click('#plot-0');
      await page.click('[data-crop=wheat]');
      await open(id,45);
    }
    await open(null,50);
    await open('01',45);
    assert.deepEqual(errors,[]);
    console.log('OK: 10 independent offline farms, sowing and return, ordinary farm unchanged, no network');
  } finally { await browser.close(); }
}
test().catch(e=>{console.error(e);process.exitCode=1;});
