// node build.js && node tests/garden.cjs
// Отдельный профиль Chrome, автономный файл и временная копия на 127.0.0.1.
'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const demo=require('./demo.cjs');
const {restoreEconomy,fruitCycle,TREES}=require('../public/economy');

async function check(){
  const garden={pear:fruitCycle('pear',7,1800000000000), apple:fruitCycle('apple',12,1800000000000)};
  const repaired=restoreEconomy({garden,gardenSlots:['pear','pear','orange','bad']});
  assert.deepEqual(repaired.gardenSlots,['pear','apple',null,null,null,null]);
  assert.deepEqual(repaired.garden,garden);
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const errors=[];
  let local;
  try {
    const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:568}});
    page.on('pageerror',err=>errors.push(err.message));
    page.setDefaultTimeout(5000);
    const shot=async name=>{
      if(process.env.GARDEN_SHOTS)
        await page.screenshot({path:path.join(process.env.GARDEN_SHOTS,name+'.png')});
    };
    const tap=action=>page.tap('[data-action="'+action+'"]');
    const slot=i=>'.garden-spot[data-slot="'+i+'"]';
    const choice=k=>'#tree-picker [data-key="'+k+'"]';
    const state=()=>page.evaluate(()=>({trees:S.garden,slots:S.gardenSlots,coins:S.coins,barn:S.barn,step:S.gardenStep}));
    const sizes=[[320,568],[360,740],[375,667],[390,844],[412,915],[430,932]];
    await page.goto(pathToFileURL(path.resolve('dist/farm-standalone.html')).href);
    assert.ok(await page.isHidden('[data-action=garden]'));
    await page.evaluate(()=>{ S.level=3; S.coins=179; S.music=false; renderAll(); });
    await tap('garden');
    assert.ok(await page.isHidden('#modal-root'));
    assert.ok(await page.isVisible('nav [data-tab=farm].active'));
    await page.tap(slot(5));
    assert.equal(await page.locator('#tree-picker .shop-item').count(),6);
    for (const [k,text] of [['pear','Ур. 5'],['apple','Не хватает'],['peach','Нужна покупка']]) {
      assert.ok(await page.isDisabled(choice(k)));
      assert.ok((await page.innerText(choice(k))).includes(text));
    }
    await page.evaluate(()=>{
      document.querySelectorAll('#tree-picker button').forEach(button=>button.click());
      assertNoPurchase();
      function assertNoPurchase(){
        if (S.coins!==179 || Object.keys(S.garden).length) throw Error('Закрытая посадка');
      }
    });
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      assert.ok(await page.evaluate(()=>{
        const modal=document.querySelector('.modal');
        return modal.scrollWidth<=modal.clientWidth &&
          document.querySelector('.close-x').getBoundingClientRect().bottom<=
          document.querySelector('#tree-picker .hint').getBoundingClientRect().top;
      }),'picker '+width);
    }
    await page.tap('.close-x');
    await page.evaluate(()=>{ S.coins=600; updateHud(); });
    await page.setViewportSize({width:390,height:844});
    await page.tap(slot(5));
    await page.waitForTimeout(300);
    await shot('garden-picker');
    await page.tap(choice('apple'));
    const planted=await state();
    assert.equal(planted.coins,600-TREES.apple.cost);
    assert.equal(planted.slots[5],'apple');
    assert.equal(planted.trees.apple.end-planted.trees.apple.start,300000);
    await page.tap(slot(5));
    assert.deepEqual(await state(),planted);
    assert.equal(await page.locator('.fruit-burst').count(),0);
    await page.tap(slot(0));
    assert.ok(await page.isDisabled(choice('apple')));
    await page.tap('.close-x');
    await tap('garden-back');
    assert.ok(await page.isVisible('#tab-farm.active'));
    assert.ok(await page.isVisible('#panorama'));
    await page.reload();
    await tap('garden');
    assert.deepEqual(await state(),planted);
    // Время прошло, пока автономная страница была закрыта.
    await page.clock.setFixedTime(new Date(planted.trees.apple.end+1000));
    await page.reload();
    await tap('garden');
    assert.equal(await page.getAttribute(slot(5),'data-state'),'ripe');
    await page.evaluate(()=>{S.barn={wheat:100};});
    await page.tap(slot(5));
    assert.equal(await page.locator('.fruit-burst').count(),0);
    assert.deepEqual((await state()).trees,planted.trees);
    await page.evaluate(()=>{S.barn={};});
    await page.tap(slot(5)+' > canvas');
    await page.tap(slot(5)+' > canvas');
    assert.equal(await page.locator('.fruit-burst canvas').count(),5);
    const harvested=await state();
    assert.equal(harvested.barn.apple,2);
    assert.equal(harvested.trees.apple.cycle,2);
    assert.equal(harvested.trees.apple.end-harvested.trees.apple.start,300000);
    assert.deepEqual(harvested.slots,planted.slots);
    await page.waitForTimeout(850);
    assert.equal(await page.locator('.fruit-burst').count(),0);
    await page.tap('#tab-garden [data-action=open-barn]');
    assert.match(await page.innerText('.modal'),/Яблоко/);
    await page.tap('.close-x');
    await page.tap('nav [data-tab=quests]');
    assert.ok(await page.isVisible('#tab-quests.active'));
    await page.tap('nav [data-tab=farm]');
    assert.ok(await page.isVisible('#tab-farm.active'));
    // Старая ферма без номеров мест, с несколькими циклами и заданием.
    await page.evaluate(garden=>{
      const saved={...S,garden,level:12,gardenStep:2,coins:5300};
      delete saved.gardenSlots;
      localStorage.setItem(saveKey(),JSON.stringify(saved));
    },garden);
    await page.reload();
    await tap('garden');
    const legacy=await state();
    assert.deepEqual(legacy.trees,garden);
    assert.equal(legacy.step,2);
    assert.deepEqual(legacy.slots,['apple','pear',null,null,null,null]);
    await page.evaluate(()=>{
      rights={peach:true,seed:123};
      for (const k of ['cherry','plum','orange','peach']) treeAction(k);
      for (const k of ['apple','pear','orange','peach']) S.garden[k].end=Date.now()-1;
      updateHud(); renderGarden();
    });
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height});
      const fits=await page.evaluate(()=>{
        const main=document.querySelector('main');
        const nav=document.querySelector('nav').getBoundingClientRect();
        const buttons=[...document.querySelectorAll('.garden-spot')];
        const rects=buttons.map(b=>b.getBoundingClientRect());
        return document.documentElement.scrollWidth<=innerWidth && main.scrollWidth<=main.clientWidth &&
          rects.length===6 && rects.every((r,i)=>{
            const label=buttons[i].children[1].getBoundingClientRect();
            return r.width>=44 && r.height>=44 && label.left>=r.left && label.right<=r.right &&
              label.bottom<nav.top && buttons[i].contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) &&
              rects.every((s,j)=>i===j || s.right<=r.left || s.left>=r.right || s.top>=r.bottom || s.bottom<=r.top);
          });
      });
      assert.ok(fits,'grove '+width);
      if ([320,390,430].includes(width)) await shot('garden-'+width);
    }
    await page.tap(slot(1));
    await page.waitForTimeout(250);
    await shot('garden-burst');
    assert.equal((await state()).barn.pear,2);
    console.log('OK: offline reload, old saves, picker, double tap, full barn, fruit burst, layout and navigation');

    local=await demo(false);
    const online=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:740}});
    online.on('pageerror',err=>errors.push(err.message));
    online.setDefaultTimeout(5000);
    await online.goto(local.base);
    await online.waitForFunction(()=>canPlay());
    await online.evaluate(()=>{ S.music=false; S.coins=500; S.level=5; renderAll(); });
    await online.tap('[data-action=garden]');
    await online.tap(slot(3));
    await online.tap(choice('pear'));
    await online.evaluate(()=>syncToServer());
    const tree=await online.evaluate(()=>S.garden.pear);
    await online.reload();
    await online.waitForFunction(()=>canPlay());
    await online.tap('[data-action=garden]');
    assert.deepEqual(await online.evaluate(()=>S.garden.pear),tree);
    assert.equal(await online.getAttribute(slot(3),'data-state'),'growing');
    await online.clock.setFixedTime(new Date(tree.end));
    await online.waitForSelector(slot(3)+'[data-state=ripe]');
    await online.tap(slot(3));
    await online.evaluate(()=>syncToServer());
    const saved=(await (await fetch(local.base+'/api/state')).json()).state;
    assert.equal(saved.garden.pear.cycle,2);
    assert.equal(saved.gardenSlots[3],'pear');
    assert.equal(saved.barn.pear,2);
    assert.deepEqual(errors,[]);
    console.log('OK: loopback save, reload, live countdown, harvest and second cycle');
  } finally { await browser.close(); local?.child.kill(); }
}
check().catch(err=>{console.error(err);process.exitCode=1;});
