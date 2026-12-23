// Из временной копии: node build.js && node tests/leaderboard.cjs
// Нужны Chrome и внешний playwright-core. Все профили и ключ входа вымышленные.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { once } = require('node:events');
const { createHmac, randomUUID } = require('node:crypto');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const token = 'local-' + randomUUID();
function login(id) {
  const user = { id, first_name: 'Игрок ' + id };
  const params = new URLSearchParams({ user: JSON.stringify(user) });
  const key = createHmac('sha256', 'WebAppData').update(token).digest();
  params.set('hash', createHmac('sha256', key).update('user=' + params.get('user')).digest('hex'));
  return { initData: String(params), initDataUnsafe: { user } };
}

function fixtures() {
  const players = {};
  function add(id, level, xp, coins = 50) {
    players[id] = { name: id, revision: 1, state: { v: 1, name: id, level, xp, coins } };
  }
  add('dev-demo', 20, 10); // Опережает всех, но только в демо.
  add('dev-other', 1, 0);
  // 35 игроков выше первого бота. На границе десятки одинаковый опыт,
  // меньший ID и больше монет у того, кто добавлен позже.
  for (let i = 1; i <= 35; i++) add('tg-' + (1000 - i), 11, i === 11 ? 90 : 100 - i, i);
  // У пяти штатных ботов 2500, 1280, 820, 410 и 140 суммарного опыта.
  add('tg-963', 9, 200);
  add('tg-958', 1, 0);
  return players;
}

async function test() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'farm-rank-'));
  let server, browser;
  try {
    fs.cpSync(path.join(root, 'public'), path.join(dir, 'public'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'data'));
    fs.writeFileSync(path.join(dir, 'data', 'players.json'), JSON.stringify(fixtures()));
    const file = path.join(root, 'server.js');
    const code = fs.readFileSync(file, 'utf8').split('server.listen(')[0];
    server = vm.runInNewContext(code + '\nserver', {
      __dirname: dir, require: require('node:module').createRequire(file),
      process: { env: { BOT_TOKEN: token } }, URL, URLSearchParams, Buffer, console
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const ready = await (await fetch(base + '/api/state')).json();
    assert.equal(ready.id, 'dev-demo');
    const api = base + '/api/leaderboard';
    const headers = app => ({ 'X-Telegram-Init-Data': app.initData });
    assert.equal((await fetch(api, { headers: headers({ initData: 'invalid' }) })).status, 401);
    const errors = [];
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const page = await browser.newPage({ viewport: { width: 320, height: 568 } });
    page.setDefaultTimeout(6000);
    page.on('pageerror', e => errors.push(e.message));
    let disconnected = false;
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.protocol === 'file:') return route.continue();
      if (url.origin !== base || (disconnected && url.href === api)) return route.abort();
      return route.continue();
    });
    const ranks = [1, 10, 11, 37, 42];
    const apps = Object.fromEntries(ranks.map(rank => [rank, login(1000 - rank)]));
    await page.addInitScript(accounts => {
      const account = accounts[new URL(location.href).searchParams.get('rank')];
      if (account) window.Telegram = { WebApp: account };
    }, apps);
    const me = page.locator('.friend-row.me');
    async function open(url) {
      await page.goto(url);
      await page.click('[data-tab="friends"]');
      await me.waitFor();
      assert.equal(await me.count(), 1);
      assert.equal(await me.locator('button').count(), 0);
    }
    for (const rank of ranks) {
      const data = await (await fetch(api, { headers: headers(apps[rank]) })).json();
      const rows = data.leaderboard;
      assert.equal(data.demo, false);
      assert.deepEqual(rows.slice(0, 10).map(f => f.id), Array.from({ length: 10 }, (_, i) => 'tg-' + (999 - i)));
      assert.deepEqual(rows.map(f => f.rank), [1,2,3,4,5,6,7,8,9,10].concat(rank > 10 ? [rank] : []));
      assert.deepEqual(rows.filter(f => f.me).map(f => f.id), ['tg-' + (1000 - rank)]);
      assert.equal(rows[9].xp, 2840);
      if (rank === 11) assert.equal(rows[10].xp, rows[9].xp);
      if (rank === 37) assert.equal(rows[10].xp, 2000);
      await open(base + '/?rank=' + rank);
      assert.equal(await page.locator('.friend-row').count(), rows.length);
      assert.equal(await me.locator('.rank').innerText(), rank === 1 ? '🥇' : String(rank));
      assert.equal(await me.locator('.rank').getAttribute('aria-label'), 'Место ' + rank);
      assert.doesNotMatch(await page.innerText('#tab-friends'), /демо|dev-/i);
      console.log('OK: API + Chrome', rank, 'of 42');
    }

    const demo = await (await fetch(api)).json();
    assert.equal(demo.demo, true);
    assert.equal(demo.leaderboard.length, 7);
    assert.deepEqual(demo.leaderboard.filter(f => !f.isBot).map(f => f.id), ['dev-demo', 'dev-other']);
    assert.equal(demo.leaderboard[1].xp, 2500);
    assert.equal(demo.leaderboard[6].rank, 7);
    await open(base);
    assert.match(await me.innerText(), /Вы · Демо/);
    assert.equal(await page.locator('.fname').filter({ hasText: 'Бот' }).count(), 5);
    assert.equal(await page.locator('.rank').count(), 7);
    console.log('OK: separate demo, short list, five labelled bots');

    async function checkExamples() {
      await page.locator('#friends-hint').filter({ hasText: 'недоступно' }).waitFor();
      assert.equal(await page.locator('.rank').count(), 0);
      assert.equal(await me.count(), 1);
      assert.equal(await page.locator('.fname').filter({ hasText: 'Пример' }).count(), 5);
    }
    await open(base + '/?rank=37');
    disconnected = true;
    await page.click('[data-action="refresh-friends"]');
    await checkExamples();
    disconnected = false;
    await page.click('[data-action="refresh-friends"]');
    assert.equal(await me.locator('.rank').innerText(), '37');
    await open(pathToFileURL(path.join(root, 'dist', 'farm-standalone.html')).href);
    await checkExamples();
    assert.deepEqual(errors, []);
    console.log('OK: outage, refresh to 37, standalone without ranks');
  } finally {
    await browser?.close();
    if (server?.listening) await new Promise(resolve => {
      server.close(resolve);
      server.closeAllConnections?.();
    });
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
test().catch(error => { console.error(error); process.exitCode = 1; });
