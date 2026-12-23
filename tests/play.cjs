'use strict';
const fs = require('node:fs'), vm = require('node:vm');
const assert = require('node:assert/strict');
const source = ['premium','economy','game'].map(k=>fs.readFileSync('public/'+k+'.js','utf8')).join('\n').split("document.addEventListener('click'")[0];

function setup(seed) {
  let rand = seed;
  Math.random = () => ((rand = (Math.imul(rand,1664525)+1013904223)>>>0)/4294967296);
  const start = 1800000000000;
  let time = start;
  Date.now = () => time;
  S = freshState();
  S.muted = true;
  renderAll = updateHud = renderPlot = renderFarm = renderQuests = renderAnimals =
    toast = closeModal = openDaily = openShop = openBarn = openAchievements = openWorkshop = () => {};
  function advance(seconds) { time += seconds*1000; regenWater(); }
  function reload() {
    save();
    S = restoreState(JSON.parse(localStorage.getItem(saveKey())));
    regenWater();
  }
  return {advance, reload, start};
}

function run(fn, ...args) {
  const storage = new Map();
  return vm.runInNewContext(source+'\n'+setup+'\n('+fn+')(...args)', {
    localStorage:{ getItem:key=>storage.get(key) ?? null, setItem:(key,value)=>storage.set(key,value) },
    args, assert, console, Date:{now:()=>1}, setTimeout(){}, clearTimeout(){},
    document:{getElementById:()=>({classList:{add(){}}})}
  });
}
module.exports = run;
if (require.main === module) run(function checks(){
  const {advance,reload} = setup(17);
  for (let i=0;i<2;i++) {
    plantSeed(0,'wheat'); plantSeed(1,'wheat');
    advance(20); tapPlot(0); tapPlot(1); reload();
  }
  assert.equal(S.animals.length,1);
  assert.equal(S.barn.wheat,4);
  S.coins=0;
  feedAnimal(0); feedAnimal(0); reload();
  assert.equal(S.barn.wheat,3);
  assert.equal(S.coins,0);
  advance(60); collectAnimal(0); collectAnimal(0); sellItem('egg',true);
  assert.equal(S.coins,20);
  for (const a of Object.values(ANIMALS)) {
    const food = RECIPES[a.feed] || CROPS[a.feed];
    assert.ok(food.unlock<=a.unlock);
    for (const k in food.inputs) assert.ok(CROPS[k].unlock<=food.unlock);
  }
  S.level=4;
  assert.equal(craft('cowFeed'),false);
  assert.equal(S.barn.wheat,3);
  S.barn.carrot=S.barn.potato=1;
  assert.ok(craft('cowFeed'));
  reload(); advance(45); assert.ok(takeBatch('cowFeed'));
  assert.equal(S.barn.cowFeed,2);
  console.log('1. Starter, raw feed, mill OK');
  S.coins=200;
  assert.ok(treeAction('apple')); assert.ok(!treeAction('apple'));
  assert.ok(claimGarden(0)); assert.ok(!claimGarden(0));
  assert.ok(!treeAction('peach'));
  rights={peach:true,seed:123};
  treeAction('peach');
  const first=JSON.stringify(S.garden.peach);
  reload(); assert.equal(JSON.stringify(S.garden.peach),first);
  advance(300); assert.ok(treeAction('apple')); assert.ok(!treeAction('apple'));
  assert.equal(S.barn.apple,2);
  assert.ok(claimGarden(1));
  let doubles=0, minutes=0;
  for(let i=1;i<=100000;i++) {
    const t=fruitCycle('peach',i,0,123);
    assert.ok(t.end>=300000 && t.end<=1500000);
    minutes+=t.end/60000;
    doubles+=Number(t.qty===6);
  }
  assert.ok(doubles>2700 && doubles<3300);
  let cycle=1;
  while (fruitCycle('peach',cycle,Date.now(),123).qty===3) cycle++;
  S.garden.peach=fruitCycle('peach',cycle,Date.now(),123);
  advance(1500); reload(); S.barn={wheat:95};
  assert.ok(!treeAction('peach'));
  S.barn={}; const xp=S.xp;
  assert.ok(treeAction('peach')); assert.ok(!treeAction('peach'));
  assert.equal(S.xp-xp,TREES.peach.xp); assert.equal(S.barn.peach,6);
  console.log('2. Garden OK',doubles,minutes/100000);
  S.level=15; S.mill=1; S.sunStep=3; S.coins=1000;
  for (const [k,r] of Object.entries(RECIPES)) {
    S.barn={...r.inputs};
    const raw=Object.entries(r.inputs).reduce((s,[i,n])=>s+n*sellPrice(i),0);
    if (k==='kernels') assert.equal(raw,480);
    else if(k==='sowing') assert.ok(raw+r.fee<=CROPS.sunflower.seed);
    else assert.ok(raw < stockValue(batchItems(k)));
    assert.ok(craft(k)); assert.ok(!craft(k)); assert.ok(!takeBatch(k));
    reload(); advance(r.seconds); S.barn.wheat=barnCap();
    assert.ok(!takeBatch(k)); S.barn={}; reload();
    assert.ok(takeBatch(k)); assert.ok(!takeBatch(k));
    for(const [item,n] of Object.entries(batchItems(k))) assert.equal(S.barn[item],n);
    console.log(k,raw,'->',r.qty*sellPrice(k));
  }
  assert.ok(S.madeFruit);
  console.log('3. All batches OK');
  S.coins=6000; S.barn={};
  assert.ok(!castLine());
  for(const k of gearKeys) while(buyGear(k)) {}
  assert.equal(eligibleFish(S.gear).length,5);
  assert.ok(castLine()); reload(); assert.ok(!castLine());
  advance(FISHING.bite);
  assert.match(strike(),/Ушла/);
  assert.ok(!castLine());
  advance(FISHING.rest); castLine(); advance(FISHING.bite);
  while (!gauge(Date.now()).hit) advance(0.01);
  assert.match(strike(),/Улов/);
  reload(); strike(); assert.equal(barnUsed(),1);
  console.log('4. Hit, miss, reload OK');
  S=freshState(); S.muted=true; S.level=8; S.coins=10000;
  for (let i=0;i<3;i++) buyUpgrade('tank');
  assert.equal(waterMax(),35);
  rights={helper:true}; toggleHelper();
  S.water.n=1;
  plantSeed(0,'wheat'); plantSeed(1,'wheat');
  advance(3600); reload();
  assert.ok(S.plots[0].wateredAt && !S.plots[1].wateredAt);
  assert.equal(S.counters.water,1); assert.equal(S.water.n,4);
  tapPlot(0); tapPlot(1); S.water.n=0;
  advance(890); plantSeed(0,'sunflower'); advance(10);
  assert.ok(S.plots[0].wateredAt); assert.equal(S.water.n,0);
  rights={bundle:true}; plantSeed(1,'wheat'); advance(3); reload();
  assert.ok(S.plots[1].wateredAt); assert.equal(S.water.n,0);
  toggleHelper(); advance(43200); assert.equal(S.water.n,48); advance(1800); assert.equal(S.water.n,50);
  S=freshState(); S.muted=true;
  rights={}; S.coins=350; buyUpgrade('tank');
  assert.equal(S.upgrades.tank,0);
  S.water.n=0; plantSeed(0,'wheat'); tapPlot(0);
  assert.equal(S.plots[0].wateredAt,null);
  rights={bundle:true}; tapPlot(0); assert.ok(S.plots[0].wateredAt);
  assert.equal(S.water.n,0);
  console.log('5. Offline helper OK');
});
