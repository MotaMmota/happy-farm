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
    const tap=(action,key)=>a.tap('[data-action="'+action+'"]'+(key?'[data-key="'+key+'"]':''));
    const close=()=>a.tap('.close-x');
    const sync=()=>a.evaluate(()=>syncToServer());
    console.log(dir);
    for(const [width,height] of [[320,568],[360,740],[390,844]]){
      await a.setViewportSize({width,height});
      for(const zone of ['garden','workshop','lake','open-barn']){
        await tap(zone);
        assert.ok(await a.evaluate(()=>{const el=document.querySelector('.modal');return el.scrollWidth<=el.clientWidth+1;}),zone+width);
        if(width===360) await a.waitForTimeout(250);
        if(width===360)await a.screenshot({path:dir+'/'+zone+'.png'});
        await close();
      }
    }
    await a.tap('.zones [data-action=water]'); await tap('toggle-helper'); await close();
    await a.tap('#plot-0'); await a.tap('[data-crop=potato]');
    await tap('garden'); await tap('tree','peach'); await tap('tree','apple');
    const first=await a.evaluate(()=>S.garden.peach);
    await close();
    await tap('workshop'); await tap('craft','flour'); await tap('craft','cowFeed'); await close();
    await a.waitForFunction(()=>S.plots[0].wateredAt);
    assert.ok(await a.locator('#helper').isVisible());
    await a.screenshot({path:dir+'/field.png'});
    await sync();
    const b=await device();
    assert.deepEqual(await b.evaluate(()=>S.garden.peach),first);
    assert.equal(await b.evaluate(()=>Object.keys(S.jobs).length),2);
    assert.ok(await b.evaluate(()=>rights.bundle && rights.peach && S.helper.on));
    await a.evaluate(()=>{ for(const j of Object.values(S.jobs))j.end=Date.now()-1; S.garden.apple.end=Date.now()-1; });
    await tap('workshop'); await tap('batch','flour'); await tap('batch','cowFeed'); await close();
    await tap('garden'); await tap('tree','apple'); await close();
    await sync();
    await b.evaluate(()=>{sellAll();return syncToServer();});
    assert.equal(await b.evaluate(()=>S.barn.flour),1);
    assert.ok(await b.evaluate(()=>localStorage.getItem('happyfarm_conflict:demo:tg-17')));
    await tap('lake');
    for(const k of ['rod','line','reel'])await tap('gear',k);
    await tap('cast');
    await a.waitForFunction(()=>!document.querySelector('#strike').disabled);
    await a.screenshot({path:dir+'/pond.png'});
    await a.waitForFunction(()=>gauge(Date.now()).hit);
    await a.evaluate(()=>document.querySelector('#strike').click());
    assert.match(await a.innerText('.modal'),/Улов/);
    await close(); await sync();
    await a.setViewportSize({width:320,height:568});
    await tap('workshop'); await a.tap('.modal [data-action=press]');
    const finishPress=()=>a.evaluate(()=>{
      // Advance the clock for the active countdown, then retain its readiness at real time.
      const job=S.jobs[PRESS], now=Date.now;
      Date.now=()=>job.end+1;
      try { tick(); } finally { Date.now=now; job.end=now()-1; }
    });
    await tap('mill-buy','0'); await tap('sun-give','0');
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
    await a.evaluate(()=>document.querySelector('.modal').scrollTop=0);
    assert.ok(await a.evaluate(()=>{const el=document.querySelector('.modal');return el.scrollWidth<=el.clientWidth+1;}));
    await a.screenshot({path:dir+'/press.png'});
    await close();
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
    await tap('workshop'); await a.tap('.modal [data-action=press]');
    await tap('mill-buy','1'); await tap('mill-buy','2');
    await tap('craft','oil'); await tap('craft','oil|2'); await sync();
    const d=await device();
    assert.equal(await d.evaluate(()=>Object.keys(S.jobs).filter(k=>k.startsWith(PRESS)).length),2);
    await a.evaluate(()=>{for(const slot of slotsFor(PRESS,S.mill))S.jobs[slot].end=Date.now()-1;openPress();});
    await tap('batch','oil|2'); await tap('batch','oil');
    assert.deepEqual(await a.evaluate(()=>[S.barn.oil,S.barn.meal]),[2,2]);
    await tap('sun-give','1'); await close();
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
