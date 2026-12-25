'use strict';
const run=require('./play.cjs'), assert=require('node:assert/strict');
function simulate(size,mode,seconds,online,continuous) {
  const {advance,reload}=setup(17);
  rights={helper:mode==='helper',bundle:mode==='bundle',tank:mode==='50'};
  S.coins=50000; S.level=25; S.ownedPlots=Math.min(size,24);
  if(size>24) {
    S.achievementsClaimed={plot_harvest:1,plot_feed:1};
    S.starPlots=size-26;
    reload();
  }
  S.upgrades.tank=mode==='35'?3:0;
  S.water.n=waterMax();
  if(hasHelper()) toggleHelper();
  const gold=S.coins;
  function tend(sow){
    for(let i=0;i<size;i++){
      const p=S.plots[i];
      if(p&&cropProgress(p,Date.now()).ready)tapPlot(i);
      if(!S.plots[i]&&sow) {
        plantSeed(i,'sunflower');
        if(!hasHelper()&&S.water.n)tapPlot(i);
      }
    }
    if(barnUsed())sellAll();
  }
  tend(true);
  if(online){
    for(let t=0;t<seconds;){
      const step=Math.min(seconds-t,t<440||continuous?1:900);
      advance(step); t+=step;
      if(continuous)tend(t<seconds);
    }
  } else advance(seconds);
  reload();
  const watered=S.plots.filter(p=>p?.wateredAt).length;
  tend(false);
  reload(); tend(false);
  if(!continuous) assert.equal(S.counters.harvest,size);
  return {size,mode,seconds,watered,left:S.water.n,uses:S.counters.water,harvest:S.counters.harvest,net:S.coins-gold};
}
const rows=[];
for(const size of [2,6,27,28])for(const mode of ['20','35','50','helper','bundle'])for(const seconds of [900,3600,43200]){
  const offline=run(simulate,size,mode,seconds,false,false);
  const online=run(simulate,size,mode,seconds,true,false);
  assert.equal(JSON.stringify(offline),JSON.stringify(online));
  const active=seconds<=3600?run(simulate,size,mode,seconds,true,true):null;
  rows.push({offline,online,active});
}
require('node:fs').writeFileSync('tests/sun-water.json',JSON.stringify(rows,null,2));
console.log('60 pairs plus 40 continuous runs OK');
console.table(rows.filter(r=>r.offline.size===28&&r.offline.seconds===3600).map(r=>r.active));
