// Run with Node and an external playwright-core installation. No project data is read.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');

async function test() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'happy-farm-start-'));
  const server = fs.readFileSync('server.js', 'utf8')
    .replace("server.listen(PORT, '0.0.0.0'", "server.listen(0, '127.0.0.1'")
    .replace('const hasIndex =', 'process.send(server.address().port); const hasIndex =');
  fs.writeFileSync(path.join(tmp, 'server.js'), server);
  fs.copyFileSync('entitlements.js',path.join(tmp,'entitlements.js'));
  fs.copyFileSync('stars.js', path.join(tmp, 'stars.js'));
  fs.cpSync('public', path.join(tmp, 'public'), { recursive: true });
  const child = spawn(process.execPath, ['server.js'], {
    cwd: tmp, env: { ...process.env, BOT_TOKEN: '' }, stdio: ['ignore', 'ignore', 'inherit', 'ipc']
  });
  let browser;
  try {
    const port = await new Promise(resolve => child.once('message', resolve));
    const base = 'http://127.0.0.1:' + port;
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 360, height: 740 } });
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    await page.route('**/*', route => route.request().url().startsWith(base + '/') ? route.continue() : route.abort());
    async function load() {
      await page.goto(base);
      await page.waitForFunction(() => !checkingServer, null, { timeout: 5000 });
    }
    const click = selector => page.click(selector, { timeout: 2500 });
    const state = () => page.evaluate(() => S);
    await load();
    const fresh = await state();
    assert.equal(fresh.ownedPlots, 2);
    assert.equal(await page.locator('#plot-grid .locked').count(), 22);
    assert.equal(await page.locator('#plot-grid .locked:visible').count(),1);
    assert.match(await page.innerText('#pinned-goal'),/Первая курица/);
    assert.equal(await page.locator('.zones button:visible').count(),0);
    await click('#plot-2');
    assert.equal((await state()).ownedPlots, 2);
    await click('[data-tab=animals]');
    await click('.modal [data-action=track]');
    await click('#plot-0');
    assert.equal(await page.locator('.modal .shop-item').count(),3);
    await click('[data-key="crop:carrot"] button');
    await click('.modal [data-action=track]');
    assert.equal((await state()).trackedGoal, 'crop:carrot');
    await click('[data-tab=animals]');
    await click('.modal [data-action=track]');
    await page.evaluate(() => syncToServer());
    await load();
    assert.equal((await state()).trackedGoal, 'starter');
    await click('#pinned-goal button');
    assert.equal((await state()).trackedGoal, null);
    await click('[data-action=open-barn]');
    assert.match(await page.innerText('.modal'), /Пока пусто/);
    await click('.close-x');
    await page.evaluate(() => {
      plantSeed(0, 'wheat');
      plantSeed(1, 'wheat');
      S.plots[0].plantedAt -= 25000;
    });
    await click('#plot-0');
    await click('#plot-2');
    assert.equal((await state()).ownedPlots, 3);
    assert.equal((await state()).coins, 10);
    assert.equal((await state()).starterClaimed, false);
    await page.evaluate(() => {
      S.plots[1] = { crop: 'carrot', plantedAt: Date.now() - 60000 };
      tapPlot(1);
      S.coins = 209;
      S.ownedPlots = 5;
      tapPlot(5);
    });
    assert.equal((await state()).wheatCollected, 1);
    assert.equal((await state()).ownedPlots, 5);
    await page.evaluate(() => { S.coins++; tapPlot(5); });
    assert.equal((await state()).coins, 30);
    for (const delay of [600, 350, 950]) {
      // Simulated taps, whole batches, no watering, daily bonus or optional rewards.
      const result = await page.evaluate(delay => {
        S = freshState();
        S.muted = true;
        renderAll();
        const start = Date.now();
        const now = Date.now;
        let t = start;
        Date.now = () => t;
        const log = [];
        function tap(selector) {
          t += delay;
          document.querySelector(selector).click();
        }
        function sow() {
          for (let i = 0; i < S.ownedPlots; i++) {
            tap('#plot-' + i);
            tap('[data-crop=wheat]');
          }
        }
        for (let round = 0; round < 30 && S.ownedPlots < 6; round++) {
          sow();
          t += 20000;
          tick();
          for (let i = 0; i < S.ownedPlots; i++) {
            tap('#plot-' + i);
            if (S.counters.harvest === 1 && (S.starterClaimed || !S.barn.wheat)) throw Error('first harvest');
            if (S.starterClaimed !== (S.counters.harvest >= 4)) throw Error('starter');
          }
          tap('[data-action=open-barn]');
          if (!round) tap('[data-action=sell-one]');
          tap('[data-action=sell-all]');
          if (document.querySelector('[data-action=confirm-sell-all]')) tap('[data-action=confirm-sell-all]');
          tap('.close-x');
          const n = S.ownedPlots;
          if (n < 5) document.querySelector('#plot-' + (n + 1)).click();
          if (S.ownedPlots !== n) throw Error('skipped plot');
          if (!plotOffer(n).reason) {
            tap('#plot-' + n);
            log.push([S.ownedPlots, Math.round((t - start) / 1000), S.coins]);
          }
        }
        Date.now = now;
        sow();
        return { delay, log, harvest: S.counters.harvest, planted: S.plots.filter(Boolean).length, balance: S.coins };
      }, delay);
      console.log(result);
      assert.equal(result.planted, 6);
      if (delay === 600) {
        assert.ok(result.log[3][1] >= 360 && result.log[3][1] <= 420);
        assert.equal(result.log[3][2], 30);
      }
      assert.ok(result.balance >= 0);
    }
    await page.evaluate(() => { save(); return syncToServer(); });
    await page.evaluate(() => localStorage.clear());
    await load();
    assert.equal((await state()).ownedPlots, 6);
    assert.equal((await state()).animals.length, 1);
    await click('[data-tab=animals]');
    assert.equal(await page.locator('.animal-card').count(), 1);
    await page.evaluate(() => { S.plots[0].plantedAt -= 60000; tapPlot(0); });
    assert.equal((await state()).animals.length, 1);
    await click('[data-action=sell-animal]');
    await click('[data-action=sell-animal-yes]');
    await page.evaluate(() => syncToServer());
    await page.evaluate(() => localStorage.clear());
    await load();
    assert.equal((await state()).animals.length, 0);
    assert.equal((await state()).starterClaimed, true);
    const old = { ...fresh, coins: 777, level: 4, xp: 41, updatedAt: Date.now() + 100000 };
    for (const k of ['revision', 'ownedPlots', 'starterClaimed', 'wheatCollected', 'trackedGoal']) delete old[k];
    old.animals = [{ type: 'chicken', fedAt: Date.now() }];
    old.counters.animalsBought = 1;
    old.plots[9] = { crop: 'corn', plantedAt: Date.now(), wateredAt: null };
    old.plots[1] = { crop: 'wheat', plantedAt: Date.now() - 30000, wateredAt: null };
    old.barn.wheat = 4;
    await page.evaluate(old => localStorage.setItem('happyfarm_v1', JSON.stringify(old)), old);
    await load();
    assert.equal((await state()).animals.length, 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('happyfarm_v1')), JSON.stringify(old));
    // Проверяем перенос старого формата на черновике уже подтверждённого демо-игрока.
    await page.evaluate(old => localStorage.setItem('happyfarm_v1:demo:dev-demo',
      JSON.stringify({ ...old, revision, pendingSync: true })), old);
    await load();
    await page.evaluate(() => syncToServer());
    const migrated = await state();
    assert.deepEqual(migrated.plots, old.plots);
    assert.deepEqual(migrated.animals, old.animals);
    for (const key of ['coins', 'xp', 'level', 'counters', 'barn']) assert.deepEqual(migrated[key], old[key]);
    assert.equal(migrated.ownedPlots, 12);
    await click('#plot-1');
    await click('[data-tab=animals]');
    assert.equal(await page.locator('.animal-card').count(), 1);
    await page.evaluate(() => syncToServer());
    await page.evaluate(() => localStorage.clear());
    await load();
    const restored = await state();
    assert.equal(restored.ownedPlots, 12);
    assert.equal(restored.plots[1], null);
    assert.deepEqual(restored.plots[9], old.plots[9]);
    assert.equal(restored.animals.length, 1);
    assert.equal(restored.coins, old.coins);
    assert.equal(await page.evaluate(() => restoreState({ v: 1, level: 1 }).ownedPlots), 6);
    await testExpansion(page, load, state);
    await testBonusPlots(page, load, state, click);
    assert.deepEqual(errors, []);
    console.log('OK');
  } finally {
    child.kill();
    if (browser) await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
async function testBonusPlots(page, load, state, click) {
  const badge = page.locator('#achievement-badge');
  const old = await page.evaluate(() => {
    const raw = freshState();
    delete raw.counters.feed;
    raw.counters.harvest = 100;
    raw.counters.egg = 62;
    raw.animals = [{ type: 'chicken', fedAt: null }];
    raw.starterClaimed = true;
    raw.muted = true;
    raw.plots[1] = { crop: 'wheat', plantedAt: Date.now(), wateredAt: null };
    S = restoreState(raw);
    renderAll();
    return S;
  });
  assert.equal(old.counters.feed, 0);
  assert.equal(old.counters.harvest, 100);
  await click('[data-action=open-achievements]');
  await click('[data-id=plot_harvest]');
  assert.equal((await state()).plots.length, 25);
  assert.ok(await badge.isVisible()); // Остались монетные награды.
  await click('.close-x');
  await page.evaluate(() => {
    S = freshState();
    S.muted = true;
    S.starterClaimed = true;
    S.animals = [{ type: 'chicken', fedAt: null }];
    S.counters.harvest = 99;
    S.counters.feed = 49;
    S.achievementsClaimed = { first_harvest: 1, harvest_10: 1, harvest_50: 1 };
    S.plots[0] = { crop: 'wheat', plantedAt: Date.now() - 60000, wateredAt: null };
    S.plots[1] = { crop: 'wheat', plantedAt: Date.now(), wateredAt: null };
    S.coins = 0;
    S.barn.carrot = barnCap();
    renderAll();
    tapPlot(0);
    feedAnimal(0);
  });
  assert.equal((await state()).counters.feed, 49);
  assert.equal((await state()).counters.harvest, 99);
  assert.ok(!await badge.isVisible());
  await page.evaluate(() => {
    S.barn = {wheat:1};
    S.coins = 100;
    feedAnimal(0);
    feedAnimal(0);
  });
  assert.ok(await badge.isVisible());
  await click('#plot-0');
  const ready = await state();
  assert.equal(ready.level, 1);
  assert.equal(ready.barn.wheat, 1);
  assert.equal(ready.coins,100);
  assert.equal(ready.counters.feed, 50);
  assert.equal(ready.counters.harvest, 100);
  await click('[data-action=open-achievements]');
  assert.equal(await page.locator('[data-action=claim-achievement]').count(), 2);
  await page.evaluate(() => {
    const button = document.querySelector('[data-id=plot_feed]');
    button.click();
    claimAchievement('plot_feed');
  });
  assert.equal((await state()).plots.length, 25);
  assert.ok(await badge.isVisible());
  await click('[data-id=plot_harvest]');
  assert.ok(!await badge.isVisible());
  assert.equal((await state()).coins, ready.coins);
  await click('.close-x');
  for (const i of [24, 25]) {
    await click('#plot-' + i);
    await click('[data-crop=wheat]');
  }
  const planted = await state();
  assert.deepEqual(planted.plots[1], ready.plots[1]);
  assert.equal(planted.plots.length, 26);
  assert.ok(planted.plots[24] && planted.plots[25]);
  await page.evaluate(() => syncToServer());
  await page.evaluate(() => localStorage.clear());
  await load();
  await page.evaluate(() => {
    claimAchievement('plot_harvest');
    claimAchievement('plot_feed');
  });
  const restored = await state();
  assert.deepEqual(restored.plots, planted.plots);
  assert.equal(restored.ownedPlots, 2);
  assert.equal(restored.counters.feed, 50);
  assert.ok(!await badge.isVisible());
  await click('#plot-2');
  assert.equal((await state()).ownedPlots, 3);
  assert.deepEqual((await state()).plots, planted.plots);
  await page.evaluate(() => { S.plots[25].plantedAt -= 60000; tick(); });
  await click('#plot-25.ready');
  assert.equal((await state()).counters.harvest, 101);
  console.log('Бонусные грядки OK');
}

async function testExpansion(page, load, state) {
  const migrated = await page.evaluate(() => {
    const old = { level: 30, plots: Array(16).fill(null) };
    const occupied = { crop: 'corn', plantedAt: Date.now(), wateredAt: null };
    old.plots[15] = occupied;
    const early = restoreState({ ...old, level: 1, ownedPlots: 3 });
    return [
      restoreState({ level: 30 }).ownedPlots,
      restoreState({ ...old, plots: [], ownedPlots: 6 }).ownedPlots,
      early.ownedPlots, early.plots.length, early.plots[15].crop, early.plots[16]
    ];
  });
  assert.deepEqual(migrated, [16, 6, 16, 24, 'corn', null]);

  for (const [width, height] of [[320, 568], [360, 740], [390, 844]]) {
    await page.setViewportSize({ width, height });
    for (const fraction of [0, 0.5, 1]) {
      const visible = await page.evaluate(fraction => {
        const main = document.querySelector('main');
        main.scrollTop = (main.scrollHeight - main.clientHeight) * fraction;
        const barn = document.querySelector('[data-action=open-barn]');
        const b = barn.getBoundingClientRect();
        const last = document.querySelector('#plot-23').getBoundingClientRect();
        return main.scrollWidth <= main.clientWidth && b.bottom <= document.querySelector('nav').getBoundingClientRect().top &&
          barn.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)) &&
          (fraction !== 1 || last.bottom <= b.top);
      }, fraction);
      assert.ok(visible, 'Амбар ' + width + ' scroll=' + fraction);
      await page.tap('[data-action=open-barn]', { timeout: 2000 });
      assert.match(await page.innerText('.modal'), /Амбар/);
      await page.tap('.close-x');
    }
    console.log('Амбар OK', width, height);
  }

  await page.evaluate(() => {
    S = freshState();
    S.muted = true;
    S.ownedPlots = 6;
    S.counters.harvest = 1;
    S.coins = 100000;
    renderAll();
  });
  let coins = 100000;
  const prices = [300,400,600,800,1400,1800,2200,2600,3000,3400,3800,4200,4800,5400,6100,6800,7600,8500];
  let owned = 6;
  for (const level of [4, 6, 8, 10, 12, 15, 18, 21, 25]) {
    const locked = await page.evaluate(level => {
      S.level = level - 1;
      renderAll();
      tapPlot(S.ownedPlots);
      return document.getElementById('plot-' + S.ownedPlots).innerText;
    }, level);
    assert.ok(locked.includes('Ур. ' + level));
    assert.equal((await state()).coins, coins);
    await page.evaluate(() => {
      gainXp(xpToNext(S.level) - S.xp);
      tapPlot(S.ownedPlots + 1);
    });
    coins += 25;
    assert.equal((await state()).ownedPlots, owned);
    assert.equal((await state()).coins, coins);
    for (let j = 0; j < 2; j++) {
      const price = prices[owned - 6];
      assert.ok((await page.innerText('#plot-' + owned)).includes(price + ' 🪙'));
      const result = await page.evaluate(({ owned, price }) => {
        const full = S.coins;
        S.coins = price - 1;
        tapPlot(owned);
        if (S.coins !== price - 1 || S.ownedPlots !== owned) throw Error('Недостаточно монет');
        S.coins = full;
        const cell = document.getElementById('plot-' + owned);
        cell.click();
        cell.click();
        closeModal();
        return [S.ownedPlots, S.coins, JSON.parse(localStorage.getItem('happyfarm_v1:demo:dev-demo')).ownedPlots];
      }, { owned, price });
      coins -= price;
      owned++;
      assert.deepEqual(result, [owned, coins, owned]);
    }
  }
  await page.evaluate(() => {
    tapPlot(24);
    plantSeed(23, 'wheat');
    S.level = 100;
    save();
    return syncToServer();
  });
  const before = await state();
  assert.equal(before.plots[23].crop, 'wheat');
  assert.equal(before.coins, coins - 5);
  await page.evaluate(() => localStorage.clear());
  await load();
  const after = await state();
  assert.equal(after.level, 100);
  assert.equal(after.ownedPlots, 24);
  assert.equal(after.coins, before.coins);
  assert.deepEqual(after.plots, before.plots);
  assert.equal(await page.locator('#plot-grid .plot').count(), 24);
  assert.equal(await page.locator('#plot-grid .locked').count(), 0);
  console.log('Грядки 7–24 OK');
}

test().catch(error => { console.error(error); process.exitCode = 1; });
