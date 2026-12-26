// Только временная локальная база. Скрипт не использует DATABASE_URL из окружения.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {randomUUID,createHmac} = require('node:crypto');
const {fork} = require('node:child_process');
const {once} = require('node:events');
const {Client} = require('pg');
const {open} = require('../postgres');
const address = new URL(process.env.FARM_TEST_DATABASE_URL);
assert.equal(address.hostname,'127.0.0.1');
assert.equal(address.protocol,'postgresql:');
assert.equal(address.search,'');
const name='farm_test_'+randomUUID().replaceAll('-','');
const admin=new Client({connectionString:address.href});
const token=randomUUID();
const dir=fs.mkdtempSync(path.join(__dirname,'pg-test-'));
let base,child,client,store;
async function start(url, recovery=false) {
  const env={BOT_TOKEN:token,DATABASE_URL:url,RENDER:'true'};
  if(recovery) env.FARM_RECOVERY_UNTIL=new Date(Date.now()+3600000).toISOString();
  child=fork('server.js',[],{cwd:dir,env,silent:true});
  child.stderr.pipe(process.stderr);
  const event=await Promise.race([
    once(child,'message').then(([port])=>port),
    once(child,'exit').then(()=>null)
  ]);
  if(!event) throw Error('server failed');
  base='http://127.0.0.1:'+event+'/api/';
}
async function stop() {
  if(child && child.exitCode===null && !child.signalCode) {
    const done=once(child,'exit');
    child.kill(); await done;
  }
}
function login(id) {
  const user=JSON.stringify({id,first_name:'Test'+id});
  const auth_date=String(Math.floor(Date.now()/1000));
  const secret=createHmac('sha256','WebAppData').update(token).digest();
  const hash=createHmac('sha256',secret).update('auth_date='+auth_date+'\nuser='+user).digest('hex');
  return String(new URLSearchParams({user,auth_date,hash}));
}
async function request(id,route,body) {
  const r=await fetch(base+route,{method:body?'POST':'GET',headers:{'X-Telegram-Init-Data':login(id)},
    body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
  // Время ответа меняется при повторе, состояние фермы должно совпадать.
  const {serverTime,...payload}=await r.json();
  return {status:r.status,...payload};
}
const uid=()=>randomUUID().replaceAll('-','');
const cmd=(id,revision,...actions)=>({revision,owner:'telegram:tg-'+id,saveId:uid(),state:{v:1,actions}});
async function checkRecovery(state) {
  const sql=fs.readFileSync(path.join(__dirname,'restore-approved.sql'),'utf8');
  const copy={...state,revision:33,coins:127,level:3};
  const data={owner:'telegram:tg-7',state:copy};
  assert.equal((await request(7,'recovery',data)).status,403);
  await stop();await start(address.href,true);
  assert.equal((await request(7,'state')).recovery,true);
  assert.equal((await request(8,'recovery',data)).status,403);
  assert.equal((await request(1,'recovery',{...data,owner:'telegram:tg-1'})).status,403);
  const demo=await fetch(base+'recovery',{method:'POST',body:JSON.stringify(data)});
  assert.equal(demo.status,403);
  for(const change of [{starPlots:1},{pendingHelp:{}},{animals:[{type:'unknown'}]}])
    assert.equal((await request(7,'recovery',{...data,state:{...copy,...change}})).status,422);
  const staged=await request(7,'recovery',data);
  assert.match(staged.ticket,/^\d{10}$/);
  assert.equal((await request(7,'state')).state,null);
  assert.equal((await request(7,'recovery',data)).ticket,staged.ticket);
  assert.equal((await request(7,'recovery',{...data,state:{...copy,coins:12}})).status,409);
  assert.equal((await client.query(sql,['invalid'])).rowCount,0);
  assert.equal((await client.query(sql,[staged.ticket])).rowCount,1);
  assert.equal((await client.query(sql,[staged.ticket])).rowCount,0);
  assert.equal((await request(7,'recovery',data)).status,403);
  const other=await request(8,'recovery',{...data,owner:'telegram:tg-8'});
  assert.equal((await request(8,'sync',cmd(8,0))).status,200);
  assert.equal((await client.query(sql,[other.ticket])).rowCount,0);
  assert.equal((await request(8,'state')).state.coins,50);
  await stop();await start(address.href,true);
  const saved=await request(7,'state');
  assert.equal(saved.revision,34);
  assert.equal(saved.state.coins,127);
  assert.deepEqual(saved.state.plots,state.plots);
  assert.equal((await request(7,'sync',cmd(7,34,['daily']))).revision,35);
  console.log('OK: recovery approval once, no demo, no billing, existing farm protected, next save OK');
  if(!process.argv.includes('--browser')) return;
  const browser=await require('playwright-core').chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:375,height:812},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(6000);
    await page.route('**/*',r=>r.request().url().startsWith(base.slice(0,-4))?r.continue():r.abort());
    await page.addInitScript(({initData,copy})=>{
      window.Telegram={WebApp:{initData,initDataUnsafe:{user:{id:9,first_name:'Test9'}}}};
      localStorage.setItem('happyfarm_v1:telegram:tg-9',JSON.stringify(copy));
    },{initData:login(9),copy});
    await page.goto(base.slice(0,-4));
    await page.getByText('Передать копию').tap();
    await page.waitForFunction(()=>document.querySelector('#save-status').innerText.includes('Номер заявки'));
    const ticket=(await page.innerText('#save-status')).match(/\d{10}/)[0];
    assert.equal((await request(9,'state')).state,null);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('happyfarm_v1:telegram:tg-9')).revision),33);
    assert.equal((await client.query(sql,[ticket])).rowCount,1);
    await page.getByText('Проверить снова').tap();
    await page.waitForFunction(()=>!checkingServer && S.revision===34);
    assert.equal(await page.innerText('#hud-coins'),'127');
    await page.evaluate(()=>{plantSeed(1,'wheat');return syncToServer()});
    assert.equal((await request(9,'state')).state.coins,122);
    console.log('OK: mobile browser, copy retained, approval, re-entry and planting');
  } finally {await browser.close();}
}
async function test() {
  await admin.connect();
  let created=false;
  try {
    await admin.query('CREATE DATABASE '+name);
    created=true;
    address.pathname='/'+name;
    client=new Client({connectionString:address.href});
    await client.connect();
    const root=path.dirname(__dirname);
    for(const f of ['public','entitlements.js','stars.js','postgres.js']) fs.cpSync(path.join(root,f),path.join(dir,f),{recursive:true});
    const src=fs.readFileSync(path.join(root,'server.js'),'utf8')
      .replace("server.listen(PORT, '0.0.0.0'", "server.listen(0, '127.0.0.1'")
      .replace('const hasIndex =','process.send(server.address().port); const hasIndex =');
    fs.writeFileSync(path.join(dir,'server.js'),src);
    await start(address.href);
    const fresh=await request(1,'state');
    assert.equal(fresh.state,null);
    const writes=await Promise.all([0,1].map(i=>request(1,'sync',cmd(1,0,['seed',i,'wheat',false]))));
    assert.deepEqual(writes.map(r=>r.status).sort(),[200,409]);
    const one=await request(1,'state');
    assert.equal(one.state.coins,45);
    const index=one.state.plots.findIndex(Boolean);
    const plot=one.state.plots[index];
    const init=cmd(2,0);
    const two=await request(2,'sync',init);
    assert.equal(two.confirmed.coins,50);
    const help={targetId:'tg-1',crop:plot.crop,plotIndex:index,plantedAt:plot.plantedAt,
      owner:'telegram:tg-2',revision:1,saveId:uid()};
    // База отклоняет вторую запись. Первая тоже должна откатиться.
    await client.query(`ALTER TABLE happy_farm_accounts ADD CONSTRAINT forced_failure CHECK
      (account_id <> 'tg-2' OR (profile->>'revision')::int < 2)`);
    assert.equal((await request(2,'help',help)).status,503);
    assert.deepEqual(await request(1,'state'),one);
    assert.deepEqual(await request(2,'sync',init),two);
    await client.query('ALTER TABLE happy_farm_accounts DROP CONSTRAINT forced_failure');
    const result=await request(2,'help',help);
    assert.equal(result.ok,true);
    await stop();
    await start(address.href);
    assert.deepEqual(await request(2,'help',help),result);
    assert.equal((await request(2,'state')).state.coins,55);
    assert.ok((await request(1,'state')).state.plots[index].wateredAt);
    const ranks=await request(2,'leaderboard');
    assert.equal(ranks.leaderboard.length,7);
    assert.equal((await request(2,'farm/tg-1')).id,'tg-1');
    assert.equal((await request(1,'state')).state.coins,45);
    console.log('OK: concurrent saves, two-farm rollback, restart, retry, ranking');
    const id='tg-2', scope={ids:[id],write:true};
    store=open(address.href,{},(method,body)=>({method,...body}));
    await store.ready;
    const invoice=await store.run(scope,s=>s.stars.invoice(id,0));
    const payment={message:{from:{id:2},successful_payment:{invoice_payload:invoice.payload,
      telegram_payment_charge_id:'fake-charge',currency:'XTR',total_amount:25}}};
    await Promise.all([1,2].map(()=>store.run(scope,s=>s.stars.update(payment))));
    await client.query('UPDATE happy_farm_accounts SET grants=$2 WHERE account_id=$1',
      [id,JSON.stringify([{id,key:'peach',seed:123}])]);
    await stop();await start(address.href);
    const restored=await request(2,'state');
    assert.equal(restored.stars.count,1);
    assert.equal(restored.rights.peach,true);
    assert.equal(restored.rights.seed,123);
    const next=cmd(2,2);
    next.state.starPlots=1;
    assert.equal((await request(2,'sync',next)).status,200);
    assert.equal((await request(2,'state')).stars.count,1);
    assert.equal((await request(2,'state')).rights.seed,123);
    await client.query('ALTER TABLE happy_farm_accounts RENAME TO inaccessible');
    assert.equal((await request(2,'state')).status,503);
    assert.equal(fs.existsSync(path.join(dir,'data')),false);
    await client.query('ALTER TABLE inaccessible RENAME TO happy_farm_accounts');
    assert.equal((await request(2,'state')).state.coins,55);
    console.log('OK: isolated rights, duplicate receipt, database unavailable, no file fallback');
    await checkRecovery({...one.state,plots:[plot,...Array(23).fill(null)]});
  } finally {
    await stop();
    await store?.close();
    await client?.end();
    if(created) await admin.query('DROP DATABASE '+name);
    await admin.end();
    fs.rmSync(dir,{recursive:true,force:true});
  }
}
test().catch(err=>{console.error(err.message);process.exitCode=1;});
