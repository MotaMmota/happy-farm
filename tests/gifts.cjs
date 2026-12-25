// Из корня временной копии: node build.js && node tests/gifts.cjs
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const demo = require('./demo.cjs');

// Готовый бонус непрерывно пульсирует. Нажимаем по центру без ожидания конца анимации.
async function claimDaily(page) {
  const { x, y, width, height } = await page.locator('#daily-btn').boundingBox();
  await page.touchscreen.tap(x + width / 2, y + height / 2);
  await page.tap('[data-action="claim-daily"]');
}

async function checkButtons(page) {
  assert.equal(await page.locator('[data-action="open-gifts"],[data-action="send-gift"]').count(), 0);
  assert.doesNotMatch(await page.innerText('body'), /Подарки друзьям|Подари другу/);
  const result = await page.evaluate(() => {
    // Устаревшие кнопки должны быть безопасны даже без disabled при 9 монетах.
    const before = JSON.stringify([S.coins, S.giftsSent, S.updatedAt]);
    const messages = document.getElementById('toast-root').innerHTML;
    for (const action of ['open-gifts', 'send-gift']) {
      const button = document.createElement('button');
      button.dataset.action = action;
      button.dataset.id = 'dev-friend';
      document.body.append(button);
      button.click();
      button.remove();
    }
    return {
      unchanged: before === JSON.stringify([S.coins, S.giftsSent, S.updatedAt]),
      silent: messages === document.getElementById('toast-root').innerHTML,
      modal: !!document.querySelector('.modal'),
      callable: typeof openGifts === 'function' || typeof sendGift === 'function'
    };
  });
  assert.deepEqual(result, { unchanged: true, silent: true, modal: false, callable: false });
}

async function test() {
  const { base, child } = await demo();
  let browser;
  try {
    const state = async uid => (await fetch(base + '/api/state?uid=' + uid)).json();
    const ready = await state('friend');
    assert.ok(ready.demo && ready.id === 'dev-friend' && ready.state === null);
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const errors = [];
    async function device(uid) {
      const page = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 320, height: 568 } });
      page.setDefaultTimeout(6000);
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (!uid) return url.protocol === 'file:' ? route.continue() : route.abort();
        if (url.origin !== base) return route.abort();
        if (url.pathname.startsWith('/api/')) url.searchParams.set('uid', uid);
        return route.continue({ url: url.href });
      });
      if (uid) {
        await page.goto(base);
        await loaded(page);
      }
      return page;
    }
    const loaded = page => page.waitForFunction(() => !checkingServer && !syncing && !dirty);
    const reload = async page => { await page.reload(); await loaded(page); };
    const values = page => page.evaluate(() => [S.coins, S.giftsSent, S.level, S.xp, S.barn.wheat || 0]);
    const friend = await device('friend');
    await friend.evaluate(() => { S.name = 'Сосед'; S.coins = 77; save(); return syncToServer(); });
    const recipient = await state('friend');
    const history = { 'dev-friend': Date.now() - 3600000, 'dev-other': Date.now() - 1000 };
    for (const uid of ['new', 'old']) {
      const old = uid === 'old';
      const page = await device(uid);
      assert.deepEqual(await values(page), [50, {}, 1, 0, 0]);
      if (old) {
        await page.evaluate(giftsSent => {
          Object.assign(S, { giftsSent, level: 4, xp: 17, barn: { wheat: 3 } });
          save();
          return syncToServer();
        }, history);
        await reload(page);
      }
      for (const coins of [9, 10, 45]) {
        await page.evaluate(n => { S.coins = n; updateHud(); save(); return syncToServer(); }, coins);
        const expected = old ? [coins, history, 4, 17, 3] : [coins, {}, 1, 0, 0];
        assert.deepEqual(await values(page), expected);
        const sender = await state(uid);
        await page.tap('[data-tab="friends"]');
        await page.waitForSelector('[data-action="visit"][data-id="dev-friend"]');
        await checkButtons(page);
        await page.evaluate(() => syncToServer());
        await Promise.all([reload(page), reload(friend)]);
        assert.deepEqual(await state(uid), sender);
        assert.deepEqual(await state('friend'), recipient);
        assert.deepEqual(await values(page), expected);
        assert.deepEqual(await values(friend), [77, {}, 1, 0, 0]);
        console.log(uid, coins, 'OK, friend 77');
      }
      assert.ok(await page.evaluate(() => {
        const header = document.querySelector('header');
        const daily = header.querySelector('#daily-btn');
        const achievements = header.querySelector('[data-action="open-achievements"]');
        const a = daily.getBoundingClientRect(), b = achievements.getBoundingClientRect();
        // Значок награды выступает за край кнопки, но должен помещаться в шапке.
        const badge = header.querySelector('#achievement-badge').getBoundingClientRect();
        return header.scrollWidth <= header.clientWidth && a.left >= 0 && a.right < b.left &&
          Math.max(b.right, badge.right) <= innerWidth && a.top < b.bottom && b.top < a.bottom;
      }));
      await page.tap('[data-action="open-achievements"]');
      await page.tap('.close-x');
      await claimDaily(page);
      await page.evaluate(() => syncToServer());
      await reload(page);
      assert.deepEqual(await values(page), old ? [135, history, 4, 35, 3] : [105, {}, 1, 12, 0]);
      await page.tap('#daily-btn');
      assert.match(await page.innerText('.modal'), /Следующий бонус через/);
      await page.close();
    }
    const offline = await device();
    await offline.context().setOffline(true);
    await offline.goto(pathToFileURL('dist/farm-standalone.html').href);
    await checkButtons(offline);
    await claimDaily(offline);
    await offline.reload();
    assert.deepEqual(await values(offline), [110, {}, 1, 12, 0]);
    assert.deepEqual(errors, []);
    console.log('320px header, achievements, daily bonus, standalone offline OK');
  } finally {
    child.kill();
    await browser?.close();
  }
}

test().catch(error => { console.error(error); process.exitCode = 1; });
