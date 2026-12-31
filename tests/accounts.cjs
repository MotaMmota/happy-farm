// Из временной копии: node build.js && node tests/accounts.cjs
// Один чистый профиль Chrome, локальный сервер, только вымышленные входы.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { fork } = require('node:child_process');
const { once } = require('node:events');
const { createHmac, randomUUID } = require('node:crypto');
const { chromium } = require('playwright-core');

const token = 'local-test-' + randomUUID();
function login(id) {
  const user = { id, first_name: 'Test' + id };
  const params = new URLSearchParams({ auth_date: Math.floor(Date.now()/1000), user: JSON.stringify(user) });
  const fields = Array.from(params, ([name,value]) => name + '=' + value);
  const key = createHmac('sha256', 'WebAppData').update(token).digest();
  const hash = createHmac('sha256', key).update(fields.join('\n')).digest('hex');
  params.set('hash',hash);
  return { initData: String(params), initDataUnsafe: { user } };
}
const accounts = { A: login(101), B: login(202) };
const keyA = 'happyfarm_v1:telegram:tg-101', keyB = 'happyfarm_v1:telegram:tg-202';
const legacy = {
  happyfarm_v1: JSON.stringify({ v:1, level:8, coins:777, updatedAt:Date.now()+100000, pendingSync:true }),
  happyfarm_conflict: JSON.stringify({ v:1, level:9, coins:888 })
};
const marker = [8,777,8], fresh = [1,50,2];
const values = state => [state.level, state.coins, state.ownedPlots];

async function test() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'farm-accounts-'));
  let child, browser;
  try {
    for (const name of ['entitlements.js','stars.js','public']) fs.cpSync(name,path.join(dir,name),{recursive:true});
    const server = fs.readFileSync('server.js','utf8')
      .replace("server.listen(PORT, '0.0.0.0'", "server.listen(0, '127.0.0.1'")
      .replace('const hasIndex =','process.send(server.address().port); const hasIndex =');
    fs.writeFileSync(path.join(dir,'server.js'),server);
    // Маркер старой фермы существует до входа. Телефон больше не назначает баланс.
    fs.mkdirSync(path.join(dir,'data'));
    fs.writeFileSync(path.join(dir,'data','players.json'),JSON.stringify({
      'tg-101':{name:'Test101',revision:1,state:{v:1,level:8,coins:777,ownedPlots:8,plots:[]}}
    }));
    child = fork('server.js',[],{cwd:dir,env:{BOT_TOKEN:token},silent:true});
    child.stderr.pipe(process.stderr);
    const [port] = await once(child,'message',{signal:AbortSignal.timeout(10000)});
    const base = 'http://127.0.0.1:' + port;
    const headers = account => ({ 'X-Telegram-Init-Data': accounts[account].initData });
    const read = async account => (await fetch(base+'/api/state',{headers:headers(account)})).json();
    const write = (account,body) => fetch(base+'/api/sync',{
      method:'POST',headers:headers(account),body:JSON.stringify(body)
    });
    const ready = await read('A');
    assert.ok(ready.id === 'tg-101' && !ready.demo);
    assert.deepEqual(values(ready.state), marker);
    browser = await chromium.launch({ channel:'chrome',headless:true });
    const page = await browser.newPage({viewport:{width:360,height:740}});
    page.setDefaultTimeout(6000);
    const errors = [], sent = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(({accounts,legacy}) => {
      const account = new URL(location.href).searchParams.get('login');
      if (account) window.Telegram = { WebApp:accounts[account] };
      if (!localStorage.getItem('seeded')) {
        for (const [k,v] of Object.entries(legacy)) localStorage.setItem(k,v);
        localStorage.setItem('seeded','1');
      }
    }, {accounts,legacy});
    let interceptState;
    await page.route('**/*', route => {
      const request = route.request(), url = new URL(request.url());
      if (url.protocol === 'file:') return route.continue();
      if (url.origin !== base) return route.abort();
      if (url.pathname === '/api/state' && interceptState) return interceptState(route);
      if (url.pathname === '/api/sync') {
        sent.push({auth:request.headers()['x-telegram-init-data'], ...request.postDataJSON()});
      }
      return route.continue();
    });
    const settled = () => page.waitForFunction(() => !checkingServer && !dirty && !syncing);
    const local = key => page.evaluate(k => localStorage.getItem(k),key);
    const ui = () => page.evaluate(() => [
      Number($('hud-level').textContent.split(' ')[1]),Number($('hud-coins').textContent),
      document.querySelectorAll('#plot-grid .plot:not(.locked)').length
    ]);
    async function enter(account,expected) {
      await page.goto(base + (account ? '/?login='+account : '/'));
      await settled();
      assert.deepEqual(await ui(), expected);
    }
    const change = state => page.evaluate(state => {
      Object.assign(S,state); save(); renderAll(); return syncToServer();
    },state);
    const plant = idx => page.evaluate(i => { plantSeed(i,'wheat'); return syncToServer(); },idx);
    await enter('A',marker);
    const savedA = await read('A');
    assert.deepEqual(values(savedA.state),marker);
    assert.equal((await read('B')).state,null);

    // Задержка до подтверждения Б. Даже при нажатии и сохранении А не виден и не уходит.
    let release;
    interceptState = route => new Promise(resolve => { release = () => resolve(route.continue()); });
    const before = sent.length;
    await page.goto(base+'/?login=B');
    assert.equal(await page.isVisible('#app'),false);
    await page.evaluate(() => { $('daily-btn').click(); save(); return syncToServer(); });
    assert.equal(await local(keyB),null);
    assert.equal(sent.length,before);
    interceptState = null;
    release();
    await settled();
    assert.deepEqual(await ui(),fresh);
    assert.deepEqual(values((await read('B')).state),fresh);
    assert.equal(sent.length,before+1);
    assert.deepEqual(values(sent.at(-1).state),fresh);
    assert.equal(sent.at(-1).auth,accounts.B.initData);
    assert.equal(sent.at(-1).owner,'telegram:tg-202');
    await enter('A',marker);
    assert.deepEqual(await read('A'),savedA);
    console.log('A 8/777/8 -> new B 1/50/2 -> A 8/777/8, HUD and server OK');

    await enter('B',fresh);
    await page.evaluate(()=>{claimDaily(); return syncToServer();});
    await enter('A',marker);
    await enter('B',[1,110,2]);
    await enter(null,fresh);
    await change({coins:64});
    await enter('A',marker);
    await enter(null,[1,64,2]);
    assert.ok(await local('happyfarm_v1:demo:dev-demo'));
    console.log('Existing A, B and demo stay separate');

    // Потеря связи после входа. Принять черновик может только тот же игрок.
    await enter('A',marker);
    // Блокируем и keepalive при закрытии документа, пока он ещё принадлежит А.
    await page.evaluate(() => {
      const request = window.fetch;
      window.fetch = (url, opts) => url === '/api/sync'
        ? Promise.reject(new TypeError('offline')) : request(url, opts);
    });
    await plant(0);
    assert.ok(JSON.parse(await local(keyA)).pendingSync);
    await enter('B',[1,110,2]);
    assert.deepEqual(await read('A'),savedA);
    marker[1] = 772;
    await enter('A',marker);
    assert.equal((await read('A')).state.coins,772);
    assert.ok(!JSON.parse(await local(keyA)).pendingSync);

    // Другое окно опередило каждую из двух ферм. Сравниваем и обе копии конфликта.
    for (const [who,coins] of [['A',779],['B',124]]) {
      if (who === 'B') await enter('B',[1,110,2]);
      const current = await read(who);
      assert.equal((await write(who,{...current, owner:'telegram:'+current.id,
        saveId:randomUUID().replaceAll('-',''),state:{...current.state,actions:[]}})).status,200);
      await change({coins});
      await settled();
      assert.deepEqual(await ui(),values(current.state));
    }
    assert.equal(JSON.parse(await local('happyfarm_conflict:telegram:tg-101')).coins,779);
    assert.equal(JSON.parse(await local('happyfarm_conflict:telegram:tg-202')).coins,124);
    console.log('Pending draft, re-entry and two 409 conflicts OK');

    const savedB = await read('B');
    const oldReply = await read('A');
    const writes = sent.length;
    const snapshot = await local(keyB);
    for (const fail of [
      route => route.abort(),
      route => route.fulfill({status:401, json:{error:'bad initData'}}),
      route => route.fulfill({json:{...savedB,demo:true}}),
      route => route.fulfill({json:oldReply})
    ]) {
      interceptState = fail;
      await page.goto(base+'/?login=B');
      await page.waitForSelector('.modal:text("Не удалось подтвердить")');
      assert.equal(await page.isVisible('#app'),false);
      assert.equal(await page.evaluate(() => scope),null);
      assert.equal(await local(keyB),snapshot);
      assert.equal(sent.length,writes);
    }
    // Вторая попытка с правильным ответом. Затем приходит запоздалый ответ первого запроса.
    interceptState = route => new Promise(resolve => {
      release = () => resolve(route.fulfill({json:oldReply}));
    });
    await page.reload();
    interceptState = null;
    await page.evaluate(() => loadFromServer());
    await settled();
    const response = page.waitForResponse(r => r.url().endsWith('/api/state'));
    release();
    await (await response).finished();
    assert.deepEqual(await ui(),[1,110,2]);
    assert.deepEqual(await read('B'),savedB);
    assert.equal(sent.length,writes);
    // Новые реквизиты в уже открытом окне: отложенная отправка А не уйдёт под Б.
    await enter('A',marker);
    await page.evaluate(next => {
      plantSeed(1,'wheat'); window.Telegram.WebApp=next; return syncToServer();
    },accounts.B);
    assert.equal(await page.isVisible('#app'),false);
    assert.equal(sent.length,writes);
    assert.equal((await write('B',{...savedB,owner:'telegram:tg-101'})).status,403);
    assert.deepEqual(await read('B'),savedB);
    await enter('B',[1,110,2]);
    marker[1] = 767;
    await enter('A',marker);
    for (const [k,v] of Object.entries(legacy)) assert.equal(await local(k),v);
    console.log('No network, 401, wrong mode/owner, late reply, login switch and legacy keys OK');

    // Успех от другого аккаунта не подтверждает сохранение локального черновика.
    await page.route('**/api/sync', route => route.fulfill({
      json:{ok:true,owner:'telegram:tg-202',revision:route.request().postDataJSON().revision+1}
    }),{times:1});
    await plant(2);
    assert.ok(JSON.parse(await local(keyA)).pendingSync);
    assert.equal((await read('A')).state.coins,767);
    await page.evaluate(() => syncToServer());
    marker[1] = 762;
    assert.equal((await read('A')).state.coins,762);
    console.log('Wrong sync acknowledgement ignored, retry OK');

    const beforeFile = sent.length;
    await page.context().setOffline(true);
    await page.goto(pathToFileURL('dist/farm-standalone.html').href);
    assert.deepEqual(await ui(),fresh);
    await change({coins:91});
    await page.reload();
    assert.deepEqual(await ui(),[1,91,2]);
    assert.equal(JSON.parse(await local('happyfarm_v1:offline')).coins,91);
    // Сбой записи в автономной игре нельзя скрывать временной копией в памяти.
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new DOMException('Full','QuotaExceededError'); };
      try { plantSeed(0,'wheat'); } finally { Storage.prototype.setItem = original; }
    });
    assert.match(await page.innerText('#save-status'), /Не закрывай игру/);
    assert.equal(JSON.parse(await local('happyfarm_v1:offline')).coins,91);
    await page.evaluate(() => plantSeed(1,'wheat'));
    await page.click('#save-status button');
    await page.reload();
    assert.deepEqual(await ui(),[1,86,2]);
    assert.deepEqual(await page.evaluate(() => [S.plots[0].crop,S.plots[1]]),['wheat',null]);
    // Ошибка чтения не должна приводить к замене существующего профиля новым.
    await page.evaluate(() => localStorage.setItem(saveKey(),'{broken'));
    await page.reload();
    await page.evaluate(() => { plantSeed(0,'wheat'); save(); });
    assert.equal(await local('happyfarm_v1:offline'),'{broken');
    assert.equal(await page.isVisible('#app'),false);
    assert.match(await page.innerText('#save-status'), /прочитать/);
    for (const [k,v] of Object.entries(legacy)) assert.equal(await local(k),v);
    assert.equal(sent.length,beforeFile);
    await page.context().setOffline(false);
    await enter('A',marker);
    await enter('B',[1,110,2]);
    assert.deepEqual(errors,[]);
    console.log('Standalone offline, reload, return to A and B OK');
    await enter('A',marker);
    await page.evaluate(() => {
      for (const gear of ['rod','line','reel']) buyGear(gear);
      return syncToServer();
    });
    await page.click('[data-action=lake]');
    // У телефона спешат часы. После повторного входа заброс остаётся серверным.
    const skewClock=()=>{ const real=Date.now; Date.now=()=>real()+60000; };
    await page.evaluate(skewClock);
    await page.addInitScript(skewClock);
    await page.click('[data-action=cast]');
    await settled();
    const cast = (await read('A')).state.cast;
    assert.ok(cast);
    assert.deepEqual(await page.evaluate(()=>S.cast),cast);
    await page.reload();
    await settled();
    await page.click('[data-action=lake]');
    assert.deepEqual(await page.evaluate(()=>S.cast),cast);
    await page.waitForSelector('#float');
    await page.route('**/api/sync',async route=>{
      await new Promise(resolve=>setTimeout(resolve,450));
      await route.fallback();
    });
    await page.waitForFunction(()=>{
      const {hit,pos}=gauge($('strike').frameAt);
      if (!hit || pos<S.cast.center) return false;
      $('strike').click();
      return true;
    });
    await settled();
    const result = (await read('A')).state;
    assert.equal(result.cast,null);
    assert.equal(await page.evaluate(k=>S.barn[k],cast.key),result.barn[cast.key]);
    assert.equal(result.barn[cast.key],1);
    assert.match(await page.innerText('#lake-panel'),/Улов!/);
    assert.deepEqual(errors,[]);
    console.log('Chrome and server agree on fishing target and outcome');
  } finally {
    await browser?.close();
    if (child && child.exitCode === null) {
      const stopped = once(child,'exit');
      child.kill();
      await stopped;
    }
    fs.rmSync(dir,{recursive:true,force:true});
  }
}
test().catch(error => { console.error(error); process.exitCode = 1; });
