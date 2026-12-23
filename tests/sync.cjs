// В изолированной копии: node tests/sync.cjs (Node 18+, внешний playwright-core).
// Демо-вход, отдельный каталог данных, запросы только на 127.0.0.1.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fork } = require('node:child_process');
const { once } = require('node:events');
const { chromium } = require('playwright-core');

function gate() {
  let open;
  const wait = new Promise(resolve => { open = resolve; });
  return { wait, open };
}
function resources(s) {
  return {
    seeds:s.barn.sowing, coins:s.coins, xp:s.xp, level:s.level,
    earned:s.counters.earned, lastDaily:s.lastDaily,
    plots:s.plots.slice(0, 2), rewards:s.achievementsClaimed, quests:s.questTiers
  };
}
async function test() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'farm-sync-'));
  let browser, child, base, port = 0;
  const errors = [], sent = [];
  const read = async () => (await fetch(base+'/api/state')).json();
  const post = body => fetch(base+'/api/sync', {method:'POST',body:JSON.stringify(body)});
  async function start() {
    child = fork('server.js',[],{cwd:dir,env:{PORT:String(port)},silent:true});
    child.stderr.pipe(process.stderr);
    [port] = await once(child,'message',{signal:AbortSignal.timeout(10000)});
    base = 'http://127.0.0.1:'+port;
    const ready = await read();
    assert.ok(ready.id === 'dev-demo' && ready.demo && Number.isInteger(ready.revision));
  }
  async function stop() {
    if (!child || child.exitCode !== null || child.signalCode) return;
    const stopped = once(child,'exit');
    child.kill();
    await stopped;
  }
  async function windowFor(context) {
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== base) return route.abort();
      if (url.pathname === '/api/state' && page.rejectLoad) return route.abort();
      if (url.pathname === '/api/state' && page.holdLoad) await page.holdLoad.wait;
      if (url.pathname === '/api/sync') {
        sent.push(route.request().postDataJSON());
        if (page.intercept) return page.intercept(route);
      }
      return route.continue();
    });
    return page;
  }
  const settled = p => p.waitForFunction(() => !checkingServer && !dirty && !syncing && !storageFailed);
  const local = p => p.evaluate(() => JSON.parse(localStorage.getItem(saveKey())));
  const state = p => p.evaluate(() => S);
  const sync = p => p.evaluate(() => syncToServer());
  const conflicts = p => p.evaluate(() => Object.keys(localStorage)
    .filter(k => k.startsWith(conflictKey()+':')).map(k => JSON.parse(localStorage.getItem(k))));
  async function verify(p, expected, revision) {
    await settled(p);
    const data = await read();
    assert.equal(data.revision,revision);
    for (const copy of [data.state, await state(p), await local(p)]) {
      assert.deepEqual(resources(copy),expected);
      assert.ok(!copy.pendingSync);
    }
    assert.equal(await p.evaluate(() => Object.keys(localStorage).filter(k=>k.startsWith(pendingPrefix())).length),0);
  }
  try {
    for (const file of ['public','entitlements.js','stars.js']) fs.cpSync(file,path.join(dir,file),{recursive:true});
    const code = fs.readFileSync('server.js','utf8')
      .replace("server.listen(PORT, '0.0.0.0'", "server.listen(Number(PORT), '127.0.0.1'")
      .replace('const hasIndex =','process.send(server.address().port); const hasIndex =');
    assert.ok(code.includes("server.listen(Number(PORT), '127.0.0.1'"));
    fs.writeFileSync(path.join(dir,'server.js'),code);
    // Восстановлены профили, но отсутствуют записи о покупках.
    const incomplete = [
      {starPlots:2,plots:Array(26).fill({crop:'wheat',plantedAt:1})},
      {garden:{peach:{cycle:1,start:1,end:2,qty:3}}},
      {helper:{on:true,next:1}},
      {water:{n:24,t:Date.now()},upgrades:{tank:0}}
    ];
    const profiles = Object.fromEntries(incomplete.map((extra,i) =>
      ['dev-test'+i,{revision:1,state:{v:1,plots:[],...extra}}]));
    fs.mkdirSync(path.join(dir,'data'));
    fs.writeFileSync(path.join(dir,'data','players.json'),JSON.stringify(profiles));
    await start();
    for (const [id,profile] of Object.entries(profiles)) {
      const query = '?uid='+id.slice(4);
      const response = await fetch(base+'/api/sync'+query,{
        method:'POST',body:JSON.stringify({revision:1,state:{v:1,plots:[],starPlots:0}})
      });
      assert.equal(response.status,409);
      const actual = await (await fetch(base+'/api/state'+query)).json();
      assert.deepEqual(actual.state,profile.state);
      assert.equal(actual.revision,1);
    }
    // Корректная ферма старого формата без ownedPlots и номера операции.
    const old = {v:1, level:8, coins:500, xp:11, barn:{sowing:2}, plots:[], updatedAt:Date.now()+86400000};
    assert.equal((await post({state:old,revision:0})).status,200);
    browser = await chromium.launch({channel:'chrome',headless:true});
    const ctx = await browser.newContext({viewport:{width:360,height:740}});
    const p = await windowFor(ctx);
    p.holdLoad = gate();
    await p.goto(base);
    assert.equal(await p.isVisible('#app'),false);
    assert.deepEqual(await p.evaluate(() => {
      const button = document.createElement('button');
      Object.assign(button.dataset,{action:'seed',crop:'wheat',idx:'0'});
      document.body.append(button);
      button.click();
      plantSeed(0,'wheat'); claimDaily(); save();
      return [S.coins,S.plots[0],S.xp,S.lastDaily,localStorage.length];
    }),[50,null,0,0,0]);
    assert.equal(sent.length,0);
    p.holdLoad.open();
    await settled(p);
    assert.equal((await state(p)).ownedPlots,16);
    assert.equal((await state(p)).coins,500);
    console.log('Delayed GET, click and direct plant blocked. Old profile loaded.');

    // Сервер ещё не получил запрос. Никаких новых трат до подтверждения.
    p.intercept = route => route.abort();
    await p.click('#plot-0');
    await p.click('[data-action=own-seed]');
    await sync(p);
    const planted = resources(await state(p));
    assert.deepEqual([planted.seeds,planted.coins,planted.xp,planted.plots[0].crop],[1,500,11,'sunflower']);
    assert.ok(planted.plots[0].plantedAt > 0);
    assert.equal((await read()).state.barn.sowing,2);
    assert.ok((await local(p)).pendingSync);
    assert.match(await p.innerText('#save-status'),/Повторить сохранение/);
    await p.evaluate(() => { $('daily-btn').click(); plantSeed(1,'wheat'); });
    assert.deepEqual(resources(await state(p)),planted);
    p.intercept = null;
    await p.click('#save-status button');
    await verify(p,planted,2);
    assert.deepEqual(sent[0],sent[1]);
    console.log('Before write: retry spent one seed, same plantedAt',planted.plots[0].plantedAt);

    // Запись уже на диске. Повторяем сразу и после перезапуска сервера.
    p.intercept = async route => { assert.equal((await route.fetch()).status(),200); await route.abort(); };
    await p.evaluate(() => { plantSeed(1,'wheat'); claimDaily(); return syncToServer(); });
    const paid = resources(await state(p));
    assert.deepEqual([paid.seeds,paid.coins,paid.xp,paid.earned],[1,625,37,130]);
    assert.ok(paid.lastDaily && paid.plots[1].plantedAt);
    assert.deepEqual(resources((await read()).state),paid);
    const body = sent.at(-1);
    await stop();
    await start();
    const ack = await (await post(body)).json();
    assert.equal(ack.revision,3);
    assert.equal(ack.saveId,body.saveId);
    assert.equal((await post({...body,state:{...body.state,coins:999}})).status,409);
    p.intercept = null;
    await sync(p);
    await verify(p,paid,3);
    assert.deepEqual(await conflicts(p),[]);
    console.log('Lost reply, server restart, duplicate POST: 625 coins, 37 XP, +130 reward once.');

    // Подставляем прежний ответ, затем теряем настоящий. После перезапуска
    // клиент узнаёт принятый снимок из GET без ещё одной отправки.
    p.intercept = async route => {
      assert.equal((await route.fetch()).status(),200);
      await route.fulfill({json:{...ack,revision:4}});
    };
    await p.evaluate(() => { tapPlot(0); return syncToServer(); });
    const watered = resources(await state(p));
    assert.ok((await local(p)).pendingSync);
    assert.equal(watered.xp,38);
    const count = sent.length;
    await p.reload();
    await verify(p,watered,4);
    assert.equal(sent.length,count);
    assert.deepEqual(await conflicts(p),[]);
    console.log('Wrong acknowledgement rejected. Reload recognized accepted watering.');

    const hold = gate(), started = gate();
    p.intercept = async route => { started.open(); await hold.wait; await route.abort(); };
    await p.evaluate(() => {
      tapPlot(1);
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('pagehide'));
    });
    await started.wait;
    const hidden = resources(await state(p));
    assert.equal(hidden.xp,39);
    await p.evaluate(() => { $('daily-btn').click(); window.dispatchEvent(new Event('pagehide')); });
    assert.equal(await p.isVisible('.modal'),false);
    assert.equal(sent.length,count+1);
    hold.open();
    await p.waitForFunction(() => retryNeeded && !syncing);
    assert.equal((await read()).revision,4);
    // Вплоть до закрытия страницы повторные попытки тоже не доходят до сервера.
    await p.close();
    const a = await windowFor(ctx);
    await a.goto(base);
    await verify(a,hidden,5);
    console.log('Background during POST, offline close and reopen: watering recovered once.');

    // Две вкладки с одним хранилищем. Ни одна ещё не получила ответ.
    const b = await windowFor(ctx);
    await b.goto(base);
    await settled(b);
    const pause = gate(), ready = gate();
    a.intercept = async route => { ready.open(); await pause.wait; await route.continue(); };
    const sending = a.evaluate(() => { S.barn.sowing++; save(); return syncToServer(); });
    await ready.wait;
    await b.evaluate(() => {
      const now = Date.now;
      Date.now = () => now()+86400000;
      try { S.coins -= 17; S.xp += 2; save(); } finally { Date.now = now; }
    });
    const disputed = resources(await state(b));
    assert.equal(await b.evaluate(() => Object.keys(localStorage).filter(k=>k.startsWith(pendingPrefix())).length),2);
    pause.open();
    await sending;
    assert.ok((await local(b)).pendingSync);
    const confirmed = resources((await read()).state);
    await sync(b);
    await verify(b,confirmed,6);
    const [pair] = await conflicts(b);
    assert.ok(pair.local.updatedAt > pair.server.state.updatedAt);
    assert.deepEqual(resources(pair.local),disputed);
    assert.deepEqual(resources(pair.server.state),confirmed);
    assert.match(await b.innerText('#save-status'),/Обе копии сохранены/);
    await b.reload();
    await verify(b,confirmed,6);
    assert.ok(await b.isVisible('#save-status button'));
    await b.click('#save-status button');
    assert.deepEqual(await conflicts(b),[pair]);
    console.log('Shared windows: two drafts isolated, both versions preserved, server balance unchanged.');

    // Конфликт с другим устройством. Пытаемся записать расход на базе отставшей версии.
    const other = await windowFor(await browser.newContext());
    await other.goto(base);
    await settled(other);
    await b.evaluate(() => { S.plots[0] = null; save(); return syncToServer(); });
    await other.evaluate(() => { S.coins += 20; save(); return syncToServer(); });
    const second = await conflicts(other);
    assert.equal(second.length,1);
    assert.equal(second[0].local.coins,confirmed.coins+20);
    assert.equal(second[0].server.state.coins,confirmed.coins);
    assert.equal(second[0].server.state.plots[0],null);
    await other.evaluate(() => { S.coins++; save(); return syncToServer(); });
    await b.evaluate(() => { plantSeed(0,'sunflower',true); return syncToServer(); });
    const history = await conflicts(b);
    assert.equal(history.length,2);
    assert.ok(history.some(item => item.local.saveId === pair.local.saveId));
    const last = history.find(item => item.local.saveId !== pair.local.saveId);
    assert.equal(last.local.barn.sowing,1);
    assert.equal(last.server.state.barn.sowing,2);
    assert.equal(last.server.state.coins,confirmed.coins+1);
    assert.equal((await read()).revision,8);

    // Устаревший выбор семян в соседней вкладке не должен приводить к расходу.
    await a.reload();
    await settled(a);
    await a.click('#plot-0');
    await b.evaluate(() => { plantSeed(0,'wheat'); return syncToServer(); });
    const before = resources(await state(a));
    await a.evaluate(() => document.querySelector('[data-action=own-seed]').click());
    assert.deepEqual(resources(await state(a)),before);
    assert.match(await a.innerText('#save-status'),/Действие не выполнено/);
    await a.click('#save-status button');
    await verify(a,resources((await read()).state),9);
    assert.equal((await state(a)).barn.sowing,2);
    assert.equal((await state(a)).plots[0].crop,'wheat');
    console.log('Two devices, repeated conflicts: history preserved. No wallet merge.');

    // Устройство отказало в записи: не выдаём память вкладки за надёжную копию.
    await a.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new DOMException('Full','QuotaExceededError'); };
      try { tapPlot(0); } finally { Storage.prototype.setItem = original; }
    });
    const unsaved = resources(await state(a));
    assert.ok(unsaved.plots[0].wateredAt);
    assert.match(await a.innerText('#save-status'),/Не закрывай игру/);
    assert.equal((await read()).revision,9);
    await a.click('#save-status button');
    await verify(a,unsaved,10);

    // Сервер заметил конфликт, но сеть пропала до чтения второй версии.
    other.rejectLoad = true;
    await other.evaluate(() => { plantSeed(0,'sunflower',true); return syncToServer(); });
    const interrupted = await local(other);
    assert.ok(interrupted.pendingSync && interrupted.plots[0].crop === 'sunflower');
    assert.equal(await other.isVisible('#app'),false);
    other.rejectLoad = false;
    await other.reload();
    await verify(other,unsaved,10);
    const recovered = (await conflicts(other)).find(item => item.local.saveId === interrupted.saveId);
    assert.deepEqual(recovered.local,interrupted);
    assert.deepEqual(resources(recovered.server.state),unsaved);
    assert.match(await other.innerText('#save-status'),/Обе копии сохранены/);
    assert.deepEqual(errors,[]);
    console.log('Storage retry and connection lost between 409 and GET: both copies recovered.');

    // Ответ на GET устарел за время доставки или сервер восстановлен из старой копии.
    const latest = await read(), cached = await local(a), writes = sent.length;
    await a.route('**/api/state', route => route.fulfill({ json:{
      ...latest, revision:9, state:{ ...latest.state, coins:1 }
    }}), {times:1});
    await a.reload();
    await a.waitForSelector('#save-status button');
    assert.equal(await a.isVisible('#app'),false);
    assert.deepEqual(await local(a),cached);
    assert.equal(sent.length,writes);
    await a.click('#save-status button');
    await verify(a,unsaved,10);
    console.log('Older server reply blocked, local copy intact, current version reopened.');
    // Нельзя открыть обрезанную ферму, если права не совпали с состоянием.
    const refreshed = await local(a);
    for (const extra of incomplete) {
      await a.route('**/api/state', route => route.fulfill({ json:{
        ...latest, state:{ ...latest.state, ...extra }
      }}), {times:1});
      await a.reload();
      await a.waitForSelector('#save-status button');
      assert.match(await a.innerText('#save-status'), /покуп/);
      assert.equal(await a.isVisible('#app'),false);
      assert.deepEqual(await local(a),refreshed);
      assert.equal(sent.length,writes);
    }
    await a.click('#save-status button');
    await verify(a,unsaved,10);
    assert.deepEqual(errors,[]);
    console.log('Incomplete purchase data blocked before replacing the local farm.');

    // Удалось записать новый черновик, но при обновлении общего кэша кончилось место.
    const archived = await conflicts(a);
    await a.evaluate(() => {
      S.music = false;
      save();
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function(key, value) {
        if (key === saveKey()) throw new DOMException('Full','QuotaExceededError');
        return original.call(this,key,value);
      };
      try { S.muted = true; save(); } finally { Storage.prototype.setItem = original; }
    });
    assert.match(await a.innerText('#save-status'), /Не закрывай игру/);
    await a.click('#save-status button');
    await verify(a,unsaved,11);
    await a.reload();
    await verify(a,unsaved,11);
    assert.deepEqual(await conflicts(a),archived);
    assert.deepEqual(await a.evaluate(() => [S.music,S.muted]),[false,true]);
    console.log('Retry after partial storage failure left no obsolete drafts.');
  } finally { await browser?.close(); await stop(); fs.rmSync(dir,{recursive:true,force:true}); }
}
test().catch(error => { console.error(error); process.exitCode = 1; });
