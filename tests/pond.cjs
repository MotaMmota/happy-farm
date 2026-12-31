// node build.js && node tests/pond.cjs. Только автономная сборка и чистый профиль.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const run=require('./play.cjs');

run(function(){
  const {start}=setup(13);
  S.gear={rod:1,line:1,reel:1};
  S.cast={key:'crucian',start,center:.5};
  for (const [ms,pos] of [[0,0],[1250,.9],[1375,.99],[1400,.992],[1500,.92],
    [2750,.02],[2775,.002],[2800,.016],[3000,.16]]) assert.equal(gauge(start+ms).pos,pos);
  for (const edge of [-1,1]) {
    // Проверяем также расстояние в одну миллиардную шкалы от каждой границы.
    for (const delta of [-1e-9,0,1e-9]) {
      S.cast.center=.54+edge*(.1395+delta);
      assert.equal(gauge(start+750).hit,delta<=0);
    }
  }
  S.cast.center=.5;
  assert.equal(gauge(start+500).width,.279);
  S.gear.reel=3;
  assert.equal(gauge(start+500).width,.349);
  S.gear.rod=3;
  assert.equal(gauge(start+500).pos,.288);
  console.log('OK: turns, exact edges, rod and reel');
});

async function check(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const errors=[];
  try {
    const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
    page.on('pageerror',err=>errors.push(err.message));
    page.setDefaultTimeout(5000);
    const tap=a=>page.tap('[data-action="'+a+'"]');
    const shot=async name=>{
      if(process.env.POND_SHOTS) await page.screenshot({path:path.join(process.env.POND_SHOTS,name+'.png')});
    };
    const size=(width,height)=>page.setViewportSize({width,height});
    await page.goto(pathToFileURL(path.resolve('dist/farm-standalone.html')).href);
    await page.evaluate(()=>{ S.music=false; S.muted=true; S.level=4; renderAll(); });
    assert.ok(await page.isHidden('[data-action=lake]'));
    await page.evaluate(()=>{S.level=5; S.coins=1200; renderAll();});
    await tap('lake');
    assert.ok(await page.isVisible('#tab-lake.active'));
    assert.ok(await page.isVisible('nav [data-tab=farm].active'));
    assert.ok(await page.isHidden('#modal-root'));
    assert.ok(await page.isDisabled('#cast'));
    await tap('tackle');
    for (const key of ['rod','line','reel']) await page.tap('[data-action=gear][data-key='+key+']');
    assert.deepEqual(await page.evaluate(()=>[S.gear,S.coins]),[{rod:1,line:1,reel:1},940]);
    await shot('tackle');
    await page.tap('.close-x');
    await shot('pond');
    // Фиксируем время, чтобы проверить повторный вход и настоящее касание Chrome.
    // Меняем только часы игры. performance.now и время событий оставляем браузеру.
    const now=1800000000000;
    const setTime=value=>page.evaluate(value=>{Date.now=()=>value;},value);
    await setTime(now);
    await tap('cast');
    assert.ok(await page.isDisabled('#strike'));
    const cast=await page.evaluate(()=>S.cast);
    await tap('lake-back');
    assert.ok(await page.isVisible('#tab-farm.active'));
    assert.ok(await page.isVisible('#panorama'));
    await page.reload(); await setTime(now); await tap('lake');
    assert.deepEqual(await page.evaluate(()=>S.cast),cast);
    const frame=await page.evaluate(()=>S.cast.start+Math.round(1000*S.cast.center/FISH[S.cast.key].speed));
    await setTime(frame);
    await page.waitForFunction(()=>!$('strike').disabled && gauge($('strike').frameAt).hit);
    await shot('strike');
    const b=await page.locator('#strike').boundingBox();
    for(let i=0;i<2;i++) await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
    assert.match(await page.innerText('#lake-panel'),/Улов!/);
    assert.ok(await page.isDisabled('#cast'));
    await shot('catch');
    await tap('lake-back');
    await page.tap('#tab-farm [data-action=open-barn]');
    assert.match(await page.innerText('.modal'),/Карась|Плотва/);
    await page.tap('.close-x');
    await page.reload();
    assert.deepEqual(await page.evaluate(k=>[S.barn[k],S.xp,S.cast,S.gear.reel],cast.key),[1,3,null,1]);
    await tap('lake');
    await setTime(now+16000);
    await tap('cast');
    await setTime(now+18000);
    await page.waitForFunction(()=>!$('strike').disabled);
    await page.tap('#strike');
    assert.match(await page.innerText('#lake-panel'),/Ушла рыба/);
    await shot('miss');
    await page.tap('nav [data-tab=quests]');
    await page.tap('nav [data-tab=farm]');
    await tap('lake');
    await setTime(now+32000);
    await tap('cast');
    await setTime(now+44000);
    await page.waitForFunction(()=>!S.cast);
    assert.deepEqual(await page.evaluate(()=>[barnUsed(),S.xp]),[1,3]);
    await page.evaluate(()=>{ S.barn={wheat:100}; renderLake(); });
    assert.equal(await page.innerText('#cast'),'Амбар полон');
    console.log('OK: tackle, cast, reload, double tap, barn, cooldown, miss, navigation, timeout');

    // Нажатие уже в очереди. До его обработки успел отрисоваться кадр за полосой.
    assert.equal(await page.evaluate(async ()=>{
      S.barn={}; S.cast={key:'crucian',start:Date.now()-850,center:.5};
      renderLake();
      const down=new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,pointerType:'touch'});
      const clock=Date.now;
      try {
        Date.now=()=>clock()+200;
        await new Promise(resolve=>requestAnimationFrame(resolve));
        await new Promise(resolve=>requestAnimationFrame(resolve));
        if (gauge($('strike').frameAt).hit) throw Error('Expected the next frame outside the zone');
        $('strike').dispatchEvent(down);
        return S.barn.crucian;
      } finally { Date.now=clock; }
    }),1);

    // Физические размеры шкалы измеряем независимо от расчёта попадания.
    let count=0;
    for (const [width,height,scale] of [[320,568,.83],[375,667,1],[430,932,1.08]]) {
      await size(width,height);
      count+=await page.evaluate(scale=>{
        let total=0;
        const clock=Date.now;
        let time=clock();
        Date.now=()=>time;
        try {
          for(const [key,d] of Object.entries(FISH)) for(const upgraded of [false,true]) {
            S.gear=upgraded ? {rod:3,line:2,reel:3} : {rod:d.rod,line:d.line,reel:d.reel};
            const speed=d.speed*(1-.1*(S.gear.rod-1));
            const width=d.width*.9+.035*(S.gear.reel-1);
            for(const dir of [1,-1]) for(const lag of [16,100,200]) {
              const ms=Math.round((dir===1 ? .5 : 1.5)*1000/speed);
              const pos=dir===1?ms*speed/1000:2-ms*speed/1000;
              for (const fraction of [-.005,0,.005,.25,.5,.75,.995,1,1.005]) {
                const hit=fraction>=0 && fraction<=1;
                S.barn={}; S.xp=0;
                S.cast={key,start:time-ms,center:pos+width*(.5-fraction)};
                renderLake();
                const gaugeEl=document.querySelector('.gauge');
                gaugeEl.style.transform='scale('+scale+')';
                const zone=gaugeEl.firstChild.getBoundingClientRect();
                const marker=$('float').getBoundingClientRect();
                const center=marker.x+marker.width/2;
                if(Math.abs(center-zone.left-zone.width*fraction)>.05 ||
                   Math.abs(zone.width-gaugeEl.clientWidth*scale*width)>.05)
                  throw Error('geometry '+[key,dir,fraction,scale]);
                const button=$('strike');
                // Между кадрами проходит до 200 мс (5 кадров/с), отпускание ещё позже.
                time+=lag;
                const down=()=>button.dispatchEvent(new PointerEvent('pointerdown',
                  {bubbles:true,isPrimary:true,pointerType:'touch',button:0}));
                down(); down();
                time+=120;
                button.click();
                if(S.cast || (S.barn[key]||0)!==Number(hit) || S.xp!==(hit?3:0))
                  throw Error('strike '+[key,dir,fraction,scale,lag]);
                total++;
              }
            }
          }
        } finally { Date.now=clock; }
        return total;
      },scale);
    }
    console.log('OK:',count,'scaled touch cases, both directions, 5/10/60 FPS intervals');

    for(let width=320;width<=430;width++) {
      await size(width,568+Math.round((width-320)*3.3));
      const problem=await page.evaluate(()=>{
        const main=document.querySelector('main'),nav=document.querySelector('nav').getBoundingClientRect();
        const rect=el=>el.getBoundingClientRect();
        const fits=()=>{
          const parts=[...document.querySelectorAll('#tab-lake .garden-heading,#shore,#lake-panel > *')].map(rect);
          const buttons=[...document.querySelectorAll('#tab-lake button')].map(rect);
          return document.documentElement.scrollWidth<=innerWidth && main.scrollWidth<=main.clientWidth &&
            parts.every((r,i)=>r.left>=0 && r.right<=innerWidth && r.bottom<=nav.top &&
              (!i || parts[i-1].bottom<=r.top)) && buttons[0].right<=buttons[1].left &&
            buttons.every(r=>r.width>=44 && r.height>=42);
        };
        S.cast=null; S.castAfter=0; S.barn={}; S.gear={rod:1,line:1,reel:1}; lakeResult='';
        renderLake();
        if(!fits()) return 'idle';
        openTackle();
        const m=document.querySelector('.modal');
        if(m.scrollWidth>m.clientWidth || rect(m.querySelector('.close-x')).bottom>rect(m.querySelector('.shop-item')).top)
          return 'tackle';
        closeModal();
        S.cast={key:'roach',start:Date.now()-620,center:.5};
        renderLake();
        if(!fits() || rect($('float')).bottom>rect($('strike')).top) return 'casting';
        return null;
      });
      assert.equal(problem,null,problem+' '+width);
      if([320,390,430].includes(width)) await shot('pond-'+width);
    }
    assert.deepEqual(errors,[]);
    console.log('OK: 111 widths 320..430, pond, tackle and gauge');
  } finally { await browser.close(); }
}
check().catch(e=>{console.error(e);process.exitCode=1;});
