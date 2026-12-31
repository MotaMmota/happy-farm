// Только локальный HTTP, отдельная папка и вымышленный вход.
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {randomUUID,createHmac} = require('node:crypto');
const {once} = require('node:events');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(),'farm-actions-'));
const token = randomUUID();
let now = 1800000000000;
const src = fs.readFileSync(path.join(root,'server.js'),'utf8').split('server.listen(')[0];
let server, base;
async function start(){
  server = require('node:vm').runInNewContext(src+'\nserver', {
    __dirname:dir, require:require('node:module').createRequire(path.join(root,'server.js')),
    process:{env:{BOT_TOKEN:token}}, Date:{now:()=>now}, URL, URLSearchParams, Buffer, console
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  base = 'http://127.0.0.1:'+server.address().port+'/api/';
}
async function stop(){
  if(!server?.listening) return;
  await new Promise(resolve=>{server.close(resolve);server.closeAllConnections?.()});
}
async function request(route,body,status=200,demo=false){
  const user=JSON.stringify({id:15,first_name:'Test'});
  const auth_date=String(Math.floor(now/1000));
  const key=createHmac('sha256','WebAppData').update(token).digest();
  const hash=createHmac('sha256',key).update('auth_date='+auth_date+'\nuser='+user).digest('hex');
  const headers=demo?{}:{'X-Telegram-Init-Data':String(new URLSearchParams({user,auth_date,hash}))};
  const res=await fetch(base+route,{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});
  const data=await res.json();
  assert.equal(res.status,status,route+' '+JSON.stringify(data.error));
  return data;
}
const id=()=>randomUUID().replaceAll('-','');
const cmd=(revision,...actions)=>({revision,owner:'telegram:tg-15',saveId:id(),
  state:{v:1,actions,coins:777,level:33,xp:99,barn:{wheat:9},achievementsClaimed:{plot_feed:1}}});
async function check(){
  await start();
  assert.equal((await request('state')).state,null);
  await request('sync',{state:{coins:777},revision:0},409);
  const a=await request('sync',cmd(0));
  assert.deepEqual([a.confirmed.coins,a.confirmed.level,a.confirmed.barn.wheat,a.confirmed.plots.length],[50,1,0,24]);
  const seed=cmd(1,['seed',0,'wheat',false]);
  const planted=await request('sync',seed);
  assert.equal(planted.confirmed.coins,45);
  assert.equal(planted.confirmed.plots[0].plantedAt,now);
  await stop();await start();
  assert.deepEqual(await request('sync',seed),planted);
  for(const action of [['harvest',0],['sell','wheat',true],['seed',2,'wheat',false],
    ['achievement','plot_feed'],['land',2],['quest','harvest'],['seed',1,'tomato',false]]) {
    await request('sync',cmd(2,action),409);
  }
  assert.equal((await request('state')).revision,2);
  await request('sync',{revision:0,state:{v:1,coins:50,plots:[{crop:'wheat',plantedAt:now}]}},200,true);
  for(const demo of [true,false]){
    const targetId=demo?'tg-15':'dev-demo';
    await request('farm/'+targetId,null,404,demo);
    await request('pet',{targetId,animalIndex:0},404,demo);
    const own=await request('state',null,200,demo);
    const r=await request('help',{owner:(demo?'demo:':'telegram:')+own.id,revision:own.revision,
      plotIndex:0,saveId:id(),targetId,crop:'wheat',plantedAt:now},200,demo);
    assert.equal(r.ok,false);
    assert.deepEqual(await request('state',null,200,demo),own);
  }
  now+=20000;
  const sale=cmd(2,['harvest',0],['sell','wheat',true]);
  const sold=await request('sync',sale);
  assert.deepEqual([sold.confirmed.coins,sold.confirmed.xp,sold.confirmed.barn.wheat],[57,4,0]);
  assert.deepEqual(await request('sync',sale),sold);
  await request('sync',cmd(2),409);
  await request('sync',cmd(3,['sell','wheat',true]),409);
  await request('sync',cmd(3,['daily'],['daily']),409);
  assert.equal((await request('state')).state.coins,57);
  const got=await request('sync',cmd(3,['daily'],['achievement','first_harvest']));
  assert.equal(got.confirmed.coins,147);
  await request('sync',cmd(4,['achievement','first_harvest']),409);
  await request('sync',cmd(4,['seed',0,'wheat',false],['water',0],['seed',1,'wheat',false]));
  now+=20000;
  await request('sync',cmd(5,['harvest',0],['harvest',1],['seed',0,'wheat',false]));
  now+=20000;
  const chicken=await request('sync',cmd(6,['harvest',0],['feed',0,false]));
  assert.equal(chicken.confirmed.animals.length,1);
  await request('sync',cmd(7,['collect',0]),409);
  now+=60001;
  const egg=await request('sync',cmd(7,['collect',0]));
  assert.equal(egg.confirmed.barn.egg,1);
  console.log('OK: independent accounts, server harvest, rewards, sale, replay, restart, chicken, egg');
  // Вторая часть начинается с подготовленной фермы в той же временной папке.
  await stop();
  const file=path.join(dir,'data','players.json');
  const players=JSON.parse(fs.readFileSync(file,'utf8'));
  const farm=players['tg-15'].state;
  Object.assign(farm,{level:12,coins:30000,ownedPlots:6});
  farm.barn.sunflower=16;
  fs.writeFileSync(file,JSON.stringify(players));
  await start();
  const {PRESS,FISH}=require('../public/economy');
  await request('sync',cmd(8,['tree','pear',6]),409);
  await request('sync',cmd(8,['tree','apple',2],['tree','pear',2]),409);
  const built=await request('sync',cmd(8,['tree','apple'],['tree','pear',5],['garden',0],['mill',0],
    ['donate',0],['craft','kernels',PRESS],['gear','rod'],['gear','line'],['gear','reel'],['cast']));
  assert.equal(built.confirmed.barn.sunflower,0);
  assert.equal(built.confirmed.sunStep,1);
  assert.equal(built.confirmed.gardenStep,1);
  assert.deepEqual(built.confirmed.gardenSlots,['apple',null,null,null,null,'pear']);
  const {key,start:begin,center}=built.confirmed.cast;
  await request('sync',cmd(9,['strike']),409);
  const frame=begin+Math.round(center*1000/FISH[key].speed);
  now=frame+400;
  for(const time of [begin-1,now+1,frame+0.5,null,String(frame)]) {
    await request('sync',cmd(9,['strike',time]),409);
  }
  const strike=cmd(9,['strike',frame]);
  const caught=await request('sync',strike);
  assert.equal(caught.confirmed.barn[key],1);
  assert.equal(caught.confirmed.cast,null);
  assert.deepEqual(await request('sync',strike),caught);
  await request('sync',cmd(10,['strike',frame]),409);
  await request('sync',cmd(10,['take','kernels',PRESS]),409);
  now+=120000;
  await request('sync',cmd(10,['take','kernels',PRESS],['craft','oil',PRESS]));
  await stop();await start();
  now+=360000;
  const oil=await request('sync',cmd(11,['take','oil',PRESS],['tree','apple']));
  assert.equal(oil.confirmed.barn.oil,1);
  assert.equal(oil.confirmed.barn.meal,1);
  assert.ok(oil.confirmed.barn.apple>0);
  assert.deepEqual(oil.confirmed.gardenSlots,built.confirmed.gardenSlots);
  assert.deepEqual(oil.confirmed.garden.pear,built.confirmed.garden.pear);
  // На кадре первого движения промах, к получению запроса бегунок уже в центре.
  const next=await request('sync',cmd(12,['cast']));
  const f=next.confirmed.cast;
  now=f.start+Math.round(f.center*1000/FISH[f.key].speed);
  await request('sync',cmd(13,['strike',frame]),409);
  const missed=await request('sync',cmd(13,['strike',f.start]));
  assert.equal(missed.confirmed.cast,null);
  assert.deepEqual(missed.confirmed.barn,next.confirmed.barn);
  now+=16000;
  const oldClient=await request('sync',cmd(14,['cast']));
  const old=oldClient.confirmed.cast;
  now=old.start+Math.round(old.center*1000/FISH[old.key].speed);
  const legacy=await request('sync',cmd(15,['strike']));
  assert.equal(legacy.confirmed.barn[old.key],(oldClient.confirmed.barn[old.key]||0)+1);
  console.log('OK: server fishing and retry, orchard, deliveries, press and oil after restart');
}
check().finally(stop).catch(e=>{console.error(e);process.exitCode=1});
