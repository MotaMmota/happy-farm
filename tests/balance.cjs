// Модель без сети и записи отчётов. Запуск из изолированной копии.
'use strict';
require('./play.cjs')(function(){
  const {advance,reload}=setup(17);
  for(const [k,cycles] of Object.entries({chicken:13,rabbit:14,cow:12,pig:7,sheep:15,goat:22})){
    const a=ANIMALS[k];
    assert.equal(Math.ceil(a.cost/(sellPrice(a.item)-sellPrice(a.feed))),cycles);
  }
  for(let m=0;m<=UPGRADES.market.max;m++){
    S.upgrades.market=m;
    const cost=MILL_LEVELS[0].coins+stockValue(MILL_LEVELS[0].inputs);
    const margin=stockValue(batchItems('oil'))-sellPrice('sunflower');
    assert.ok(Math.ceil(cost/margin)<=60);
    assert.ok(sellPrice('sunflower')+4*RECIPES.sowing.fee<4*CROPS.sunflower.seed);
    for(const [k,r] of Object.entries(RECIPES)) if(r.inputs.oil)
      assert.ok(stockValue(batchItems(k))>stockValue(r.inputs),k);
  }
  S.level=8; S.coins=10000;
  assert.match(nextUnlock(),/Слива/);
  assert.match(levelNews(10),/Майонез/);
  assert.match(levelNews(15),/поставки №3/);
  for(const {level} of FIELD_EXPANSIONS) assert.match(levelNews(level),/грядки/);
  S.level=25; S.ownedPlots=24;
  assert.match(nextUnlock(),/Поставка/);
  S.sunStep=7; assert.equal(nextUnlock(),'');
  S.barn.sunflower=11;
  assert.ok(buyMill(0)); assert.ok(craft('kernels'));
  advance(120); reload(); assert.ok(takeBatch('kernels'));
  const cash=S.coins;
  for(let i=0;i<4;i++){
    assert.ok(craft('sowing')); advance(180); reload();
    assert.ok(takeBatch('sowing')); plantSeed(i,'sunflower',true);
  }
  assert.equal(S.coins,cash-40); assert.equal(S.barn.sowing,0);
  assert.equal(S.plots.filter(Boolean).length,4);
  console.log('OK: 6 animals, markets 0-5, oil, seeds, unlocks and deliveries');
});
