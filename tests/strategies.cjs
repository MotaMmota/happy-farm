'use strict';
const run=require('./play.cjs');
const fs=require('node:fs');
// Historical runs are retained in initial.json and final.json.
const mode=process.argv.includes('--initial')?'initial':process.argv.includes('--before')?'before':
  process.argv.includes('--raw')?'raw':'after';
function play(style,seed,products,mode,schedule){
  const {start,reload,advance}=setup(seed);
  // Экономика 5a9815f для сравнения и воспроизведения архивных прогонов.
  if(schedule?.baseline || mode==='before' || mode==='initial') {
    CROPS.sunflower.grow=420;
    RECIPES.sowing.fee=ITEMS.sowing.fee=80;
    for (const [k,v] of Object.entries({down:35,wool:100,goatmilk:130,oil:510,
      friedPotato:615,mayo:610,salad:680,stew:695,friedFish:590,fishVeg:780,pies:650})) {
      ITEMS[k].sell=v;
      if (RECIPES[k]) RECIPES[k].sell=v;
    }
  }
  if(mode==='before'||mode==='initial') Object.assign(CROPS.sunflower,{sell:560,xp:70});
  if(mode==='initial') { TREES.peach.qty=4; TREES.peach.sell=200; FISHING.rest=8; WATER.step=1600;
    Object.values(FISH).forEach((d,i)=>ITEMS[Object.keys(FISH)[i]].sell=[12,17,27,48,90][i]); }
  rights={seed,...Object.fromEntries(products.map(k=>[k,true]))};
  const calm=style==='calm', chain=style==='chain', fish=style==='fish', rush=style==='rush';
  const industry=mode==='after' && (chain || style==='profit');
  const sun={spent:{}, delivered:{}, ownSeeds:0, steps:[], batches:0};
  const visits=schedule?.visits ?? (calm?3:rush?6:4), duration=schedule?720/visits:calm?180:360;
  const rows=[], buys=[], unlocks={}, sales={}, crops={}, outputs={}, failed={}, idle=[];
  let income=0,expense=0,actions=0,active=0,casts=0,hits=0,fruit=0,quests=0,wait=0,water=0,end;
  const elapsed=()=>Math.round((Date.now()-start)/1000);
  const spendTime=seconds=>advance(Math.max(0,Math.min(seconds,(end-Date.now())/1000)));
  const fail=k=>failed[k]=(failed[k]||0)+1;
  function act(fn,k,cost=1) {
    if (Date.now()+cost*1000>end) return false;
    const gold=S.coins;
    const ok=fn();
    actions++;
    if (ok===false) fail(k);
    const diff=S.coins-gold;
    income+=Math.max(0,diff); expense+=Math.max(0,-diff);
    if (diff<0 && k!=='seed') buys.push([elapsed(),k,-diff]);
    spendTime(cost);
    assert.ok(S.coins>=0 && S.water.n>=0 && Object.values(S.barn).every(n=>n>=0));
    return ok!==false;
  }
  function sale(k) {
    const n=S.barn[k]||0;
    if(!n || !ITEMS[k].sell) return;
    const value=n*sellPrice(k);
    if(act(()=>sellItem(k,true),'sell',1.8)) sales[k]=(sales[k]||0)+value;
  }
  const oldXp=gainXp;
  gainXp=n=>{
    const level=S.level;
    oldXp(n);
    for(let i=level+1;i<=S.level;i++) unlocks[i]=elapsed();
  };
  function harvest(){
    for(const [i,p] of S.plots.entries()) if(p && cropProgress(p,Date.now()).ready) {
      if(barnUsed()>=barnCap()){
        fail('full');
        const surplus=Object.keys(S.barn).filter(k=>S.barn[k]&&ITEMS[k].sell).sort((a,b)=>S.barn[b]-S.barn[a])[0];
        if(surplus) sale(surplus);
        if(barnUsed()>=barnCap()) continue;
      }
      if(act(()=>tapPlot(i),'harvest',0.65)) crops[p.crop]=(crops[p.crop]||0)+1;
    }
    for(const [i,a] of S.animals.entries()) if(animalProgress(a,Date.now()).ready) act(()=>collectAnimal(i),'collect');
    for(const [slot,job] of Object.entries(S.jobs)) if(job.end<=Date.now() && act(()=>takeBatch(job.key,slot),'batch')){
      for(const [item,n] of Object.entries(batchItems(job.key))) outputs[item]=(outputs[item]||0)+n;
      if(RECIPES[job.key].station===PRESS) sun.batches++;
    }
    for(const [k,t] of Object.entries(S.garden)) if(t.end<=Date.now() && act(()=>treeAction(k),'fruit')) fruit+=t.qty;
  }
  function rewards(){
    if (dailyReady() && !calm) act(claimDaily,'daily',2);
    if(calm) return;
    for(const a of ACHIEVEMENTS) if(a.check()&&!S.achievementsClaimed[a.id]) act(()=>claimAchievement(a.id),'badge');
    for(const q of QUEST_TRACKS) if(questProgressValue(q)>=questTarget(q,S.questTiers[q.key]) && act(()=>claimQuest(q.key),'quest')) quests++;
    if(challengeInfo().c.done && !S.challenge.claimed && act(claimChallenge,'challenge')) quests++;
    if(GARDEN_GOALS[S.gardenStep] && gardenProgress()>=GARDEN_GOALS[S.gardenStep].target && act(()=>claimGarden(S.gardenStep),'garden')) quests++;
  }
  function record(items,target=sun.spent) {
    for(const [k,n] of Object.entries(items)) target[k]=(target[k]||0)+n;
  }
  function produceSun(keep){
    if (!industry || S.level<8) return;
    // The specialist invests in upgrades and trophies. The economist buys one press
    // with spare cash and sends the oil to the kitchen when ingredients are ready.
    const reserve=Math.max(3000,200*S.ownedPlots);
    const upgrade=MILL_LEVELS[S.mill];
    const budget=upgrade && (chain||!S.mill) && S.coins>=reserve+upgrade.coins;
    if (budget && !millCostReason(S.mill) && act(()=>buyMill(S.mill),'press',2)) record(upgrade.inputs);
    const donation=sunDelivery(), step=S.sunStep;
    if (chain && S.coins>=reserve && Object.keys(donation).length &&
        act(()=>donateSun(step),'deliver',2)) {
      record(donation,sun.delivered);
      if(S.sunStep!==step) { quests++; sun.steps.push([elapsed(),S.sunStep]); }
    }
    const next=MILL_LEVELS[S.mill];
    if (next && (chain||!S.mill) && S.coins>=reserve+next.coins) {
      for (const [k,n] of Object.entries(next.inputs)) if((S.barn[k]||0)<n) keep.add(k);
    }
    if(!S.mill) return;
    function make(k,slot=RECIPES[k].station){
      if(craftReason(k,slot)) return false;
      if(!act(()=>craft(k,slot),'make-'+k,1.5)) return false;
      record(RECIPES[k].inputs); return true;
    }
    const wantOil=chain && (S.sunStep===1 || S.sunStep===2 || S.sunStep===5 ||
      (S.mill===2 && (S.barn.oil||0)<10));
    for(const slot of slotsFor(PRESS,S.mill)) {
      if(S.jobs[slot]) continue;
      if(chain && !outputs.sowing && !Object.values(S.jobs).some(j=>j.key==='sowing') && make('sowing',slot)) continue;
      if(chain && !outputs.roasted && make('roasted',slot)) continue;
      if(!make('oil',slot)) make('kernels',slot);
    }
    if(chain && S.sunStep>=4){
      if((S.barn.cowMix||0)<3) make('cowMix');
      if((S.barn.henMix||0)<2) make('henMix');
    }
    if(!wantOil) {
      const dishes=chain?['pies','mayo','friedPotato']:['salad','stew','friedPotato','mayo'];
      for (const k of dishes) if(make(k)) break;
    }
    if ((S.barn.kernels||0)<=12) keep.add('kernels');
    if (wantOil || (chain && S.barn.oil<=3)) keep.add('oil');
    if (chain) {
      if(S.barn.meal<=15) keep.add('meal');
      for(const k of ['cowMix','henMix','cabbage','corn']) if(S.barn[k]<=10) keep.add(k);
    }
  }
  function processBarn(){
    const keep=new Set();
    produceSun(keep);
    if (chain || S.counters.feed===0) {
      for(const [i,a] of S.animals.entries()) {
        const k=ANIMALS[a.type].feed;
        if(!a.fedAt && S.barn[ALT_FEED[a.type]]) act(()=>feedAnimal(i,true),'mixFeed');
        else if(!a.fedAt && S.barn[k]) act(()=>feedAnimal(i),'feed');
        else if(!a.fedAt) fail('noFeed');
        if(chain && k!=='wheat') keep.add(k);
      }
    }
    if(chain){
      for(const k of ['cowFeed','butter','curd','flour','croissant','pastry','jam','juice']){
        const r=RECIPES[k];
        if (r.unlock>S.level || S.jobs[r.station] || (S.barn[k]||0)>=3) continue;
        if (k==='curd' && S.level>=6) continue;
        if (Object.entries(r.inputs).every(([i,n])=>S.barn[i]>=n)) act(()=>craft(k),'make');
        else fail('missingIngredients');
      }
      for(const k of ['milk','flour','butter','egg','carrot','potato','wheat']) if(S.barn[k]<=5 && S.coins>80) keep.add(k);
    } else if(!fish&&!rush&&!calm) {
      for(const k of ['juice','jam','flour','bread']) {
        const r=RECIPES[k];
        if(S.level>=r.unlock&&!S.jobs[r.station]&&Object.entries(r.inputs).every(([i,n])=>S.barn[i]>=n))
          act(()=>craft(k),'make');
      }
    }
    for(const k of Object.keys(S.barn)) if(!keep.has(k)) sale(k);
  }
  function invest(){
    const spare=()=>S.coins-Math.max(30,S.ownedPlots*Math.min(200,5*S.level));
    if (chain&&S.level>=4&&!S.animals.some(a=>a.type==='cow')&&S.starterClaimed&&spare()>=300) act(()=>buyAnimal('cow'),'cow',2);
    if(fish&&S.level>=FISHING.unlock) for(const k of gearKeys) {
      const price=FISHING[k].prices[S.gear[k]];
      if (price && spare()>=price) act(()=>buyGear(k),k,2);
    }
    if (!fish&&!rush&&!calm) for(const [k,d] of Object.entries(TREES)) {
      if (S.level>=d.unlock && !S.garden[k] && (k!=='peach'||rights.peach) && (chain||k==='peach'||S.ownedPlots>=6) && spare()>=d.cost) act(()=>treeAction(k),k,2);
    }
    if (hasHelper()&&!S.helper.on) act(toggleHelper,'helper');
    const maxLand=fish?6:chain?12:24;
    while(S.ownedPlots<maxLand && Date.now()+1000<=end){
      const o=plotOffer(S.ownedPlots);
      if(o.reason||o.price>spare()) break;
      act(()=>tapPlot(S.ownedPlots),'land');
    }
    if (!calm && S.ownedPlots>=6) for(const k of rush?['fert','can','market']:['market','fert','can']) {
      const cost=upgradeCost(k,S.upgrades[k]);
      if(cost && spare()>=cost) act(()=>buyUpgrade(k),k,2);
    }
  }
  function sow(){
    for(let i=0;i<S.plots.length;i++){
      if(!ownsPlot(i)||S.plots[i]||Date.now()+1500>end) continue;
      const available=Object.keys(CROPS).filter(k=>CROPS[k].unlock<=S.level&&S.coins>=CROPS[k].seed);
      if(!available.length){fail('noSeed');break;}
      const score=k=>{
        const c=CROPS[k], speed=(rights.bundle||S.water.n)&&!calm?waterMult():1;
        const seconds=growMsFor(k)/1000/speed;
        const profit=sellPrice(k)-c.seed;
        if(calm || seconds>(end-Date.now())/1000 && !rush) return profit/500;
        return (rush?c.xp+1+(speed>1?1:0):profit)/(seconds+2.5);
      };
      let k=available.sort((a,b)=>score(b)-score(a))[0];
      if(S.wheatCollected<4||S.ownedPlots<4) k='wheat';
      if(chain && S.ownedPlots>=4) {
        const wanted=['wheat','wheat','carrot','potato'][i];
        if(available.includes(wanted) && !(S.barn[wanted]>=4)) k=wanted;
      }
      if(industry && chain && S.mill && S.sunStep>=4 && i===4 && available.includes('cabbage') && !S.barn.cabbage) k='cabbage';
      if(industry && chain && S.mill && S.sunStep>=4 && i===5 && available.includes('corn') && !S.barn.corn) k='corn';
      if(industry && S.barn.sowing) {
        k='sunflower';
        if(act(()=>plantSeed(i,k,true),'ownSeed',1.5)) sun.ownSeeds++;
      } else act(()=>plantSeed(i,k),'seed',1.5);
      if(!calm && !hasHelper() && S.water.n && Date.now()+700<=end) act(()=>tapPlot(i),'water',0.7);
    }
  }
  function fishing(){
    if(!fish || !eligibleFish(S.gear).length || Date.now()<S.castAfter || Date.now()+5000>end) return;
    if(!act(castLine,'cast')) return;
    casts++;
    const speed=FISH[S.cast.key].speed*(1-FISHING.rodSlow*(S.gear.rod-1));
    spendTime((S.cast.start-Date.now())/1000+S.cast.center/speed+(Math.random()-0.5)*0.46);
    act(()=>{ if(strike()?.startsWith('Улов')) hits++; else fail('miss'); },'strike');
  }
  for(let visit=0;visit<visits*7;visit++){
    const from=start+visit*86400000/visits;
    advance((from-Date.now())/1000); reload();
    end=from+duration*1000;
    while(Date.now()<end) {
      const prev=actions;
      harvest(); rewards(); processBarn(); invest(); sow(); fishing();
      if(actions===prev) {
        const sec=Math.min((end-Date.now())/1000,calm?20:4);
        wait+=sec;
        if(!idle.length||elapsed()>idle.at(-1)[0]+idle.at(-1)[1]+1) idle.push([elapsed(),sec]);
        else idle.at(-1)[1]+=sec;
        spendTime(sec);
      }
    }
    active+=duration;
    reload();
    if([1,visits,7*visits].includes(visit+1)) {
      const horizon=visit===0?'first':visit+1===visits?'24h':'7d';
      if(visit>0) {advance(((visit+1)*86400000/visits+start-Date.now())/1000); reload();}
      const net=S.coins-50;
      // The helper may cross a level boundary between user commands.
      const offlineBonus=net+expense-income;
      assert.ok(offlineBonus>=0 && offlineBonus%25===0);
      rows.push(JSON.parse(JSON.stringify({style,seed,products,horizon,active,elapsed:elapsed(),level:S.level,xp:S.xp,
        wallet:S.coins,income:income+offlineBonus,expense,net,actions,quests,harvest:S.counters.harvest,feed:S.counters.feed,
        water:S.water.n,watered:S.counters.water,fruit,casts,hits,wait:Math.round(wait),plots:S.ownedPlots,bonus:S.plots.length-24,
        ...(mode==='after'?{sun:{...sun,mill:S.mill,step:S.sunStep,partial:S.donated}}:{}),
        failed,crops,sales,outputs,buys,unlocks,stock:S.barn,gear:S.gear,idle:idle.filter(i=>i[1]>=10)})));
    }
  }
  return rows;
}
if (require.main!==module) { module.exports=play; return; }
const results=[];
for(const style of ['rush','calm','chain','fish','profit']) {
  for(const products of style==='profit'?[[],['peach'],['tank'],['helper'],['bundle'],['tank','helper'],['peach','bundle']]:[[]]){
    for(const seed of [17,49,103]) {
      const rows=run(play,style,seed,products,mode);
      results.push(...rows);
      const r=rows.at(-1);
      console.log(style,products.join('+'),seed,rows[0].wallet,rows[1].wallet,r.wallet,r.level,r.actions,r.harvest,r.fruit,r.hits,r.feed,r.outputs);
    }
  }
}
if(mode==='before' || mode==='initial') {
  const historical=mode==='before'?'final':'initial';
  require('node:assert/strict').equal(JSON.stringify(results)===fs.readFileSync('tests/'+historical+'.json','utf8'),true,'Historical replay');
  console.log('Historical replay identical:',historical);
} else fs.writeFileSync('tests/sun-'+mode+'.json',JSON.stringify(results));
