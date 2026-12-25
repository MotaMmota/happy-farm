const run=require('./play.cjs');
run(function(){
  const {start,advance,reload}=setup(17);
  let seeds=0, sales=0,land=0,actions=0;
  const tap=fn=>{advance(0.6);fn();actions++;};
  while(S.ownedPlots<6) {
    for(let i=0;i<S.ownedPlots;i++) { tap(()=>plantSeed(i,'wheat'));seeds+=5; }
    advance(20);
    for(let i=0;i<S.ownedPlots;i++) {
      tap(()=>tapPlot(i));
      if(!S.counters.feed && S.starterClaimed) {
        assert.equal(S.wheatCollected,4);
        tap(()=>feedAnimal(0));
        assert.equal(S.barn.wheat,1);
      }
    }
    if(S.animals.length && animalProgress(S.animals[0],Date.now()).ready)tap(()=>collectAnimal(0));
    for (const k of ['wheat','egg']) if(S.barn[k]) {
      sales+=sellPrice(k)*S.barn[k];
      tap(()=>sellItem(k,true));
    }
    const offer=plotOffer(S.ownedPlots);
    if(!offer.reason){land+=offer.price;tap(()=>tapPlot(S.ownedPlots));}
    reload();
    assert.ok(actions<500);
  }
  assert.equal(S.animals.length,1); assert.equal(S.counters.egg,1);
  assert.equal(S.coins,50+sales+25*(S.level-1)-land-seeds);
  console.log({seconds:(Date.now()-start)/1000,actions,seeds,sales,land,coins:S.coins,level:S.level,wheat:S.wheatCollected});
  for(let i=0;i<6;i++)plantSeed(i,'wheat');
  assert.equal(S.plots.filter(Boolean).length,6);
  S.level=12; S.coins=5000; S.barn={}; S.plots.fill(null);
  for(const [i,k] of ['wheat','carrot','potato','wheat','wheat'].entries())plantSeed(i,k);
  treeAction('apple');treeAction('pear');buyAnimal('cow');
  advance(60);
  for(let i=0;i<5;i++)tapPlot(i);
  assert.ok(craft('cowFeed')); assert.ok(craft('flour'));
  reload(); advance(45);
  takeBatch('cowFeed');takeBatch('flour');
  for(let i=0;i<2;i++){
    feedAnimal(1);advance(120);collectAnimal(1);
  }
  assert.equal(S.barn.milk,2);
  assert.ok(craft('butter'));advance(120);takeBatch('butter');
  assert.ok(craft('croissant'));reload();advance(180);
  assert.ok(takeBatch('croissant'));
  treeAction('apple');treeAction('pear');
  for(let i=0;i<3;i++)assert.ok(claimGarden(i));
  assert.ok(craft('jam'));advance(110);takeBatch('jam');assert.ok(claimGarden(3));
  reload();assert.ok(!claimGarden(3));
  const balance=S.coins;
  sellItem('croissant',true);sellItem('jam',true);
  assert.equal(S.coins-balance,286);
  console.log('Farm to butter, croissant, jam and all garden quests OK');
});
