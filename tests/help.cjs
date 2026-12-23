// node tests/help.cjs (Node 18+, внешний playwright-core и Chrome).
// Только вымышленные профили в отдельном каталоге и запросы на loopback.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '..');
const code = fs.readFileSync(path.join(root, 'server.js'), 'utf8').split('server.listen(')[0];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'farm-help-'));
const dir = path.join(tmp, 'data');
const disk = () => JSON.parse(fs.readFileSync(path.join(dir, 'players.json'), 'utf8'));
const id = () => randomBytes(16).toString('hex');
let server, port = 0, base, browser;
let now = 1800000000000; // период задания «Полей 8 грядок»
async function start() {
  server = vm.runInNewContext(code + '\nserver', {
    __dirname:tmp, require:require('node:module').createRequire(path.join(root,'server.js')),
    process:{env:{}}, Date:{now:()=>now}, URL, console
  });
  server.listen(port, '127.0.0.1');
  await once(server, 'listening');
  port = server.address().port;
  base = 'http://127.0.0.1:' + port;
  assert.equal((await read('owner')).id, 'dev-owner');
}
async function stop() {
  if (!server?.listening) return;
  await new Promise(resolve => { server.close(resolve); server.closeAllConnections?.(); });
}
async function api(uid, route, body, status = 200) {
  const res = await fetch(base + '/api/' + route + '?uid=' + uid, {
    method:body ? 'POST' : 'GET', body:JSON.stringify(body), headers:{Connection:'close'}
  });
  assert.equal(res.status, status, uid + ' ' + route);
  return res.json();
}
const read = uid => api(uid, 'state');
const plant = (crop = 'wheat', plantedAt = now) => ({ crop, plantedAt });
const create = (uid, extra = {}) => api(uid, 'sync', {
  revision:0, saveId:id(), owner:'demo:dev-' + uid,
  state:{v:1, ownedPlots:6, coins:50, water:{n:2,t:now}, counters:{water:7},
    challenge:{period:Math.floor(now/43200000),type:'water',done:false,claimed:false}, challengeCount:7, ...extra}
});
const action = (uid, plotIndex, extra = {}) => ({
  owner:'demo:dev-' + uid, revision:1, saveId:id(), targetId:'dev-owner', plotIndex, ...plant(), ...extra
});
const resources = s => [s.coins, s.water.n, s.counters.water, s.challengeCount, s.challenge.done];
const before = [50,2,7,7,false], after = [55,1,8,8,true];

async function checkServer() {
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir,'entitlements.json'), JSON.stringify([{id:'dev-unlimited',key:'bundle'}]));
  fs.writeFileSync(path.join(dir,'players.json'), JSON.stringify({
    'dev-incomplete':{revision:1,state:{v:1,starPlots:1,plots:[plant()]}}
  }));
  await start();
  await create('owner', {plots:[plant(),plant(),plant(),plant(),plant('wheat',now-20000),plant()]});
  for (const uid of ['guest','a','b']) await create(uid);
  for (const uid of ['dry','unlimited']) await create(uid,{water:{n:0,t:now}});
  const tab = await read('owner'), guest = await read('guest'), initial = disk();
  const body = action('guest',0);
  await api('guest','help',{...body,owner:'demo:dev-owner'},403);
  await api('guest','help',{...body,saveId:''},400);
  await api('guest','help',{...body,revision:0},409);
  await api('incomplete','help',action('incomplete',0),409);
  for (const [uid,request] of [
    ['owner',action('owner',0)], ['dry',action('dry',0)],
    ['guest',action('guest',4,plant('wheat',now-20000))], ['guest',action('guest',8)],
    ['guest',action('guest',0,{targetId:'dev-incomplete'})]
  ]) assert.equal((await api(uid,'help',request)).ok,false);
  assert.deepEqual(disk(),initial);

  const block = path.join(dir,'players.json.tmp');
  fs.mkdirSync(block);
  try { await api('guest','help',body,500); } finally { fs.rmdirSync(block); }
  assert.deepEqual(await read('owner'),tab);
  assert.deepEqual(await read('guest'),guest);
  assert.deepEqual(disk(),initial);
  await create('unrelated');
  for (const key of ['dev-guest','dev-owner']) assert.deepEqual(disk()[key],initial[key]);
  await stop(); await start();
  assert.deepEqual(await read('owner'),tab);
  assert.deepEqual(await read('guest'),guest);
  console.log('OK: refusal, purchase guard, failed write, memory, disk, next save and restart');

  const ack = await api('guest','help',body);
  assert.equal(ack.reward,5);
  assert.deepEqual(resources(ack.state),after);
  const save = {revision:tab.revision, owner:'demo:dev-owner', saveId:id(), state:{...tab.state,music:false}};
  await api('owner','sync',save);
  await stop(); await start();
  const confirmed = disk();
  assert.equal(confirmed['dev-owner'].state.music,false);
  assert.equal(confirmed['dev-owner'].state.plots[0].wateredAt,now);
  assert.deepEqual(resources(confirmed['dev-owner'].state),before);
  assert.equal((await api('owner','sync',save)).watered[0].wateredAt,now);
  assert.deepEqual(await api('guest','help',body),ack);
  await api('guest','help',{...body,plotIndex:1},409);
  await api('guest','sync',{...guest,saveId:body.saveId},409);
  await api('guest','sync',guest,409);
  assert.equal((await api('guest','help',action('guest',0,{revision:2}))).ok,false);
  assert.deepEqual(disk(),confirmed);
  console.log('OK: owner music, lost reply, restart, exact repeat, different payload, stale sync');

  const both = await Promise.all(['a','b'].map(uid => api(uid,'help',action(uid,1))));
  assert.equal(both.filter(r => r.ok).length,1);
  for (const [i,uid] of ['a','b'].entries()) {
    assert.deepEqual(resources((await read(uid)).state),both[i].ok ? after : before);
  }
  const free = await api('unlimited','help',action('unlimited',2));
  assert.deepEqual(resources(free.state),[55,0,8,8,true]);
  const old = action('guest',0,{revision:2}), other = action('guest',1,{revision:2});
  now++;
  const owner = await read('owner');
  owner.state.plots[0] = plant();
  owner.state.plots[1] = plant('carrot',other.plantedAt);
  await api('owner','sync',owner);
  for (const req of [old,other]) {
    assert.equal((await api('guest','help',req)).ok,false);
    assert.equal((await read('owner')).state.plots[req.plotIndex].wateredAt,null);
  }
  await api('guest','help',body);
  assert.equal((await read('owner')).state.plots[0].wateredAt,null);
  const second = await api('guest','help',action('guest',0,{revision:2}));
  assert.deepEqual(resources(second.state),[60,0,9,8,true]);
  await api('guest','help',body,409);
  await create('refill',{water:{n:0,t:now-900000}});
  const refilled = await api('refill','help',action('refill',1,plant('carrot',other.plantedAt)));
  assert.deepEqual(refilled.state.water,{n:0,t:now});
  console.log('OK: concurrent visitors, unlimited and refilled water, replant, crop change, new help');
}

async function checkBrowser() {
  const errors = [], sent = [];
  let outage;
  browser = await chromium.launch({channel:'chrome',headless:true});
  const settled = page => page.waitForFunction(() => canPlay() && !dirty);
  const local = page => page.evaluate(() => JSON.parse(localStorage.getItem(saveKey())));
  async function open(uid) {
    const page = await browser.newPage({viewport:{width:360,height:740}});
    page.setDefaultTimeout(6000);
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(time => { Date.now = () => time; }, now);
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.abort();
      if (!url.pathname.startsWith('/api/')) return route.continue();
      url.searchParams.set('uid',uid);
      if (url.pathname === '/api/help') {
        sent.push(route.request().postDataJSON());
        if (outage === 'after') {
          const response = await route.fetch({url:url.href});
          assert.equal((await response.json()).ok,true);
          return route.abort();
        }
        if (outage === 'before') return route.abort();
      }
      return route.continue({url:url.href});
    });
    await page.goto(base);
    await settled(page);
    return page;
  }
  await create('host',{plots:[plant(),plant(),plant(),plant()]});
  await create('visitor');
  const host = await open('host'), visitor = await open('visitor');
  const visit = () => visitor.evaluate(() => visitFarm('dev-host'));
  const click = i => visitor.click('[data-action=help][data-idx="' + i + '"]');
  const waitRetry = () => visitor.waitForFunction(() => retryNeeded && !syncing);
  await visit();
  // Черновики обеих ферм ещё не отправлены. У гостя сначала сохраняется
  // его трата, у хозяина позднее подтверждается старая копия без полива.
  await host.evaluate(() => { $('music-btn').click(); clearTimeout(syncTimer); clearTimeout(flushTimer); });
  outage = 'after';
  await visitor.evaluate(() => {
    S.coins -= 10;
    save();
    document.querySelector('[data-action=help][data-idx="0"]').click();
  });
  await waitRetry();
  assert.equal(sent[0].revision,2);
  assert.equal((await local(visitor)).pendingHelp.targetId,'dev-host');
  assert.deepEqual(resources((await read('visitor')).state),[45,1,8,8,true]);
  assert.equal((await local(host)).plots[0].wateredAt,null);
  await host.evaluate(() => syncToServer());
  assert.equal((await local(host)).plots[0].wateredAt,now);
  assert.equal(await host.evaluate(() => S.music),false);
  await stop(); await start();
  outage = null;
  await visitor.click('#save-status button');
  await settled(visitor);
  assert.deepEqual(sent[0],sent[1]);
  assert.deepEqual(resources(await local(visitor)),[45,1,8,8,true]);
  assert.equal((await local(visitor)).pendingHelp,undefined);
  await host.reload(); await settled(host);
  assert.deepEqual(await host.evaluate(() => [S.music,S.plots[0].wateredAt]),[false,now]);

  // Перезагрузка до доставки запроса должна повторить тот же полив.
  await visit();
  outage = 'before';
  await click(1); await waitRetry();
  assert.equal((await read('host')).state.plots[1].wateredAt,null);
  outage = null;
  await visitor.reload(); await settled(visitor);
  assert.deepEqual(sent[2],sent[3]);
  assert.equal((await read('host')).state.plots[1].wateredAt,now);
  assert.deepEqual(resources(await local(visitor)),[50,0,9,8,true]);
  await visit(); await click(2);
  assert.equal(sent.length,4);
  assert.equal((await read('host')).state.plots[2].wateredAt,null);
  console.log('OK: Chrome, two drafts, music, lost reply, retry after restart, offline reload, empty tank');

  // Хозяин полил свою грядку, пока гость видел её сухой.
  await create('late');
  const late = await open('late');
  await late.evaluate(() => visitFarm('dev-host'));
  await host.evaluate(() => { tapPlot(3); return syncToServer(); });
  assert.deepEqual(resources((await read('host')).state),[50,1,8,8,true]);
  await late.click('[data-action=help][data-idx="3"]');
  await settled(late);
  assert.deepEqual(resources(await local(late)),before);
  assert.equal((await local(late)).pendingHelp,undefined);
  // Успех без ответа, закрытие страницы и вход с тем же черновиком.
  await late.evaluate(() => visitFarm('dev-host'));
  outage = 'after';
  await late.click('[data-action=help][data-idx="2"]');
  await late.waitForFunction(() => retryNeeded && !syncing);
  const count = sent.length;
  outage = null;
  await late.reload(); await settled(late);
  assert.equal(sent.length,count);
  assert.deepEqual(resources(await local(late)),after);
  assert.equal((await local(late)).pendingHelp,undefined);
  console.log('OK: own watering, late visitor declined, accepted help recovered without replay');

  // Иное устройство уже сохранило кошелёк. Никаких переносов из старого окна.
  await create('nextHost',{plots:[plant()]});
  await create('other');
  const other = await open('other');
  await other.evaluate(() => visitFarm('dev-nextHost'));
  const newer = await read('other');
  newer.state.coins = 73;
  await api('other','sync',newer);
  await other.click('[data-action=help][data-idx="0"]');
  await other.waitForFunction(() => canPlay() && localStorage.getItem(reviewKey()));
  const pair = await other.evaluate(() => JSON.parse(localStorage.getItem(localStorage.getItem(reviewKey()))));
  assert.equal(pair.local.pendingHelp.plotIndex,0);
  assert.deepEqual([pair.local.coins,pair.server.state.coins,(await local(other)).coins],[50,73,73]);
  assert.equal((await read('nextHost')).state.plots[0].wateredAt,null);
  assert.deepEqual(errors,[]);
  console.log('OK: Chrome conflict, both copies preserved, no wallet merge');
}

(async () => {
  try {
    fs.cpSync(path.join(root,'public'),path.join(tmp,'public'),{recursive:true});
    await checkServer();
    await checkBrowser();
  } finally {
    await browser?.close();
    await stop();
    fs.rmSync(tmp,{recursive:true,force:true});
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
