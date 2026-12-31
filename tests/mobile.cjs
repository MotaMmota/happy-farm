const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const demo=require('./demo.cjs');
async function test(){
  const {base,child,dir}=await demo(true);
  let browser;
  try {
    browser=await chromium.launch({channel:'chrome',headless:true});
    const errors=[];
    async function device(){
      const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:320,height:568}});
      page.on('pageerror',err=>errors.push(err.message));
      page.setDefaultTimeout(4500);
      await page.goto(base);
      await page.waitForFunction(()=>!checkingServer);
      return page;
    }
    const a=await device();
    const tap=(action,key)=>a.tap('[data-action="'+action+'"]:visible'+(key?'[data-key="'+key+'"]':''));
    const enter=name=>tap('enter-shop',name);
    const farm=()=>a.tap('nav [data-tab="farm"]');
    const close=()=>a.tap('.close-x');
    const sync=()=>a.evaluate(()=>syncToServer());
    console.log(dir);
    for(const [width,height] of [[320,568],[360,740],[390,844]]){
      await a.setViewportSize({width,height});
      await tap('garden');
      assert.ok(await a.locator('#tab-garden.active').isVisible());
      assert.equal(await a.locator('.garden-spot').count(),6);
      if(width===360)await a.screenshot({path:dir+'/garden.png'});
      await tap('garden-back');
      await tap('lake');
      assert.ok(await a.isVisible('#tab-lake.active'));
      assert.ok(await a.isHidden('#modal-root'));
      if(width===360)await a.screenshot({path:dir+'/lake.png'});
      await tap('lake-back');
      for(const zone of ['workshop','open-barn']){
        await tap(zone);
        assert.ok(await a.evaluate(zone=>{
          const el=document.querySelector(zone==='workshop'?'#clearing':'.modal');
          return el.scrollWidth<=el.clientWidth+1;
        },zone),zone+width);
        if(width===360) await a.waitForTimeout(250);
        if(width===360)await a.screenshot({path:dir+'/'+zone+'.png'});
        if(zone==='workshop') await tap('workshop-back'); else await close();
      }
    }
    await a.tap('.zones [data-action=water]'); await tap('toggle-helper'); await close();
    await a.tap('#plot-0'); await a.tap('[data-crop=potato]');
    await tap('garden');
    await a.tap('.garden-spot[data-slot="4"]'); await tap('tree','peach');
    await a.tap('.garden-spot[data-slot="1"]'); await tap('tree','apple');
    const first=await a.evaluate(()=>S.garden.peach);
    await tap('garden-back');
    await tap('workshop'); await enter('Мельница'); await tap('craft','flour');
    await tap('workshop'); await enter('Кормоцех'); await tap('craft','cowFeed'); await farm();
    await a.waitForFunction(()=>S.plots[0].wateredAt);
    assert.ok(await a.locator('#helper').isVisible());
    await a.screenshot({path:dir+'/field.png'});
    await sync();
    const b=await device();
    assert.deepEqual(await b.evaluate(()=>S.garden.peach),first);
    assert.deepEqual(await b.evaluate(()=>S.gardenSlots),[null,'apple',null,null,'peach',null]);
    assert.equal(await b.evaluate(()=>Object.keys(S.jobs).length),2);
    assert.ok(await b.evaluate(()=>rights.bundle && rights.peach && S.helper.on));
    await a.evaluate(()=>{ for(const j of Object.values(S.jobs))j.end=Date.now()-1; S.garden.apple.end=Date.now()-1; });
    await tap('workshop'); await enter('Мельница'); await tap('batch','flour');
    await tap('workshop'); await enter('Кормоцех'); await tap('batch','cowFeed'); await farm();
    await tap('garden'); await tap('garden-spot','apple'); await tap('garden-back');
    await sync();
    await b.evaluate(()=>{sellAll();return syncToServer();});
    assert.equal(await b.evaluate(()=>S.barn.flour),1);
    assert.ok(await b.evaluate(()=>localStorage.getItem('happyfarm_conflict:demo:tg-17')));
    await tap('lake');
    await tap('tackle');
    for(const k of ['rod','line','reel'])await tap('gear',k);
    await close();
    await tap('cast');
    await a.waitForFunction(()=>!document.querySelector('#strike').disabled);
    await a.screenshot({path:dir+'/pond.png'});
    await a.waitForFunction(()=>{
      if (!gauge($('strike').frameAt).hit) return false;
      $('strike').click();
      return true;
    });
    assert.match(await a.innerText('#lake-panel'),/Улов/);
    await tap('lake-back'); await sync();
    await a.setViewportSize({width:320,height:568});
    await tap('workshop'); await enter('Маслобойня');
    const finishPress=()=>a.evaluate(()=>{
      // Advance the clock for the active countdown, then retain its readiness at real time.
      const job=S.jobs[PRESS], now=Date.now;
      Date.now=()=>job.end+1;
      try { tick(); } finally { Date.now=now; job.end=now()-1; }
    });
    await tap('mill-buy','0'); await enter('Маслобойня'); await tap('sun-give','0');
    await tap('craft','kernels');
    await finishPress();
    await tap('batch','kernels'); await tap('craft','oil');
    await sync();
    const c=await device();
    assert.deepEqual(await c.evaluate(()=>[S.mill,S.sunStep,S.jobs[PRESS].key,S.barn.sunflower]),[1,1,'oil',9]);
    await finishPress();
    await tap('batch','oil');
    assert.ok(await a.evaluate(()=>S.barn.oil===1 && S.barn.meal===1));
    await tap('sun-give','1');
    assert.ok(await a.evaluate(()=>S.donated.oil===1 && S.barn.oil===0));
    await tap('craft','kernels');
    await finishPress();
    await tap('batch','kernels'); await tap('craft','sowing');
    await finishPress();
    await tap('batch','sowing');
    await a.evaluate(()=>document.querySelector('main').scrollTop=0);
    assert.ok(await a.evaluate(()=>{const el=document.querySelector('main');return el.scrollWidth<=el.clientWidth+1;}));
    await a.screenshot({path:dir+'/press.png'});
    await farm();
    await a.tap('#plot-1');
    const beforeSeed=await a.evaluate(()=>S.coins);
    await tap('own-seed','1');
    assert.deepEqual(await a.evaluate(()=>[S.barn.sowing,S.coins,S.plots[1].crop]),[0,beforeSeed,'sunflower']);
    await sync();
    const data=await (await fetch(base+'/api/state')).json();
    assert.equal(data.state.donated.oil,1);
    const post=()=>fetch(base+'/api/sync',{method:'POST',body:JSON.stringify(data)});
    const codes=await Promise.all([post(),post()].map(async r=>(await r).status));
    assert.deepEqual(codes.sort(),[200,409]);
    const forged=await fetch(base+'/api/sync?uid=free',{method:'POST',body:JSON.stringify({revision:0,state:{...data.state,rights:{bundle:true},water:{n:50}}})});
    assert.equal(forged.status,200);
    const free=await (await fetch(base+'/api/state?uid=free')).json();
    assert.deepEqual(free.rights,{}); assert.ok(!free.state.garden.peach && !free.state.helper.on);
    assert.equal(free.state.water.n,20);
    await a.evaluate(()=>loadFromServer(0)); // POST race above advanced the accepted revision.
    await a.evaluate(()=>{
      if(S.helper.on) toggleHelper();
      S.level=16; S.barn={sunflower:80,oil:10,kernels:8}; S.coins=25000;
      renderAll();
    });
    await tap('workshop'); await enter('Маслобойня');
    await tap('mill-buy','1'); await a.waitForTimeout(420); await tap('mill-buy','2');
    await tap('craft','oil'); await tap('shop-line','Маслобойня 2'); await tap('craft','oil|2'); await sync();
    const d=await device();
    assert.equal(await d.evaluate(()=>Object.keys(S.jobs).filter(k=>k.startsWith(PRESS)).length),2);
    await a.evaluate(()=>{for(const slot of slotsFor(PRESS,S.mill))S.jobs[slot].end=Date.now()-1;Workshops.refresh();});
    await tap('batch','oil|2'); await tap('shop-line','Маслобойня'); await tap('batch','oil');
    assert.deepEqual(await a.evaluate(()=>[S.barn.oil,S.barn.meal]),[2,2]);
    await tap('sun-give','1'); await farm();
    await a.evaluate(()=>{ S.barn={oil:5,flour:10}; donateSun(2);
      S.barn={meal:15};donateSun(3); S.barn={sunflower:50};donateSun(4);
      S.barn={oil:50};donateSun(5);
      S.barn={sunflower:100};donateSun(6);
      S.barn={sunflower:100};donateSun(6);renderAll();
    });
    await sync();
    const completed=await device();
    assert.equal(await completed.locator('#sun-trophies canvas').count(),3);
    assert.ok(await completed.evaluate(()=>S.sunStep===7 && $('plot-grid').classList.contains('sun-gold')));
    await completed.waitForTimeout(500);
    await completed.screenshot({path:dir+'/completed.png'});
    await completed.evaluate(()=>{ const main=document.querySelector('main'); main.scrollTop=main.scrollHeight; });
    assert.ok(await completed.evaluate(()=>$('sun-trophies').getBoundingClientRect().bottom<=document.querySelector('.row-btns').getBoundingClientRect().top+1));
    await completed.screenshot({path:dir+'/trophies.png'});
    assert.deepEqual(errors,[]);
    console.log('Mobile: 3 sizes, all zones, helper, fish, 2 devices, 409 replay, fake rights OK');
  } finally {await browser?.close();child.kill();}
}
test().catch(error=>{console.error(error);process.exitCode=1;});
