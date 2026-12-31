// После node build.js. Чистый профиль, автономный файл, никаких сетевых запросов.
'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function check(){
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({isMobile:true,hasTouch:true,offline:true,viewport:{width:390,height:844}});
    page.setDefaultTimeout(4500);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('request',req=>{if(/^https?:/.test(req.url())) errors.push(req.url());});
    await page.goto(pathToFileURL(path.resolve('dist/farm-standalone.html')).href);
    const tap=(action,key)=>page.tap('[data-action="'+action+'"]:visible'+(key?'[data-key="'+key+'"]':''));
    const enter=k=>tap('enter-shop',k);
    const map=()=>tap('workshop');
    const shot=async n=>{
      if(process.env.WORKSHOP_SHOTS)await page.screenshot({path:path.join(process.env.WORKSHOP_SHOTS,n+'.png')});
    };
    const names=['Мельница','Пекарня','Маслобойня','Кухня','Молочная','Кормоцех'];
    const art=['mill','bakery','press','kitchen','dairy','feed'];
    const frames=()=>page.evaluate(()=>Array.from(document.querySelectorAll('.shop-room,.shop-site > canvas'),c=>c.toDataURL()));
    async function motion(moving){
      const samples=[await frames()];
      for(let i=0;i<4;i++){await page.waitForTimeout(145);samples.push(await frames());}
      for(let i=0;i<samples[0].length;i++)
        assert.equal(new Set(samples.map(s=>s[i])).size>1,moving,'animation '+i);
    }
    await page.evaluate(()=>{S.level=2;S.wheatCollected=WHEAT_GOAL;grantStarter(S);S.music=false;S.muted=true;S.barn={wheat:5};renderAll();});
    await map();
    assert.equal(await page.locator('.shop-lock').count(),5);
    assert.ok(await page.isHidden('#modal-root'));
    await shot('construction');
    await enter('Молочная');
    assert.match(await page.innerText('.site-plan'),/2 \/ 4/);
    assert.equal(await page.locator('.formula').count(),0);
    await map();
    await page.evaluate(()=>gainXp(xpToNext(S.level)));
    await page.evaluate(()=>Workshops.refresh());
    assert.equal(await page.locator('.finishing').count(),2);
    await page.waitForSelector('#levelup-root.show',{state:'hidden'});
    await enter('Кухня');
    assert.ok(await page.isVisible('[data-key=juice]'));
    await tap('shop-line','Кухня');
    assert.ok(await page.isDisabled('[data-key=soup]'));
    await map();
    await enter('Маслобойня');
    assert.ok(await page.isDisabled('[data-action=mill-buy]'));
    await page.evaluate(()=>{S.level=8;S.coins=3500;S.barn={sunflower:10};renderAll();});
    await shot('requirements');
    await tap('mill-buy','0');
    assert.equal(await page.locator('.finishing').count(),1);
    assert.deepEqual(await page.evaluate(()=>[S.coins,S.barn.sunflower,S.mill]),[500,0,1]);
    await enter('Маслобойня');
    assert.ok(await page.isDisabled('[data-key=roasted]'));
    await page.evaluate(()=>{S.barn={sunflower:80,oil:10};S.coins=25000;renderAll();});
    const upgrade=page.locator('[data-action=mill-buy]');
    await upgrade.scrollIntoViewIfNeeded();
    const pt=await upgrade.boundingBox();
    for(let i=0;i<2;i++)await page.touchscreen.tap(pt.x+30,pt.y+18);
    assert.deepEqual(await page.evaluate(()=>[S.mill,S.coins,S.barn.sunflower]),[2,17000,50]);
    await page.waitForTimeout(420);
    await tap('mill-buy','2');
    assert.deepEqual(await page.evaluate(()=>[S.mill,S.coins,S.barn.sunflower]),[3,2000,0]);
    await map();
    await page.evaluate(()=>{
      S.level=16;S.sunStep=3;S.coins=5210;
      S.barn={wheat:8,flour:3,kernels:9,potato:5,cabbage:3,onion:3,milk:4,carrot:3,apple:6,egg:3,oil:2,sunflower:4};
      renderAll();
    });
    await motion(false);
    await shot('clearing');
    const products=['flour','bread','oil','soup','cheese','cowFeed'];
    for(let i=0;i<6;i++){
      await enter(names[i]);
      assert.ok(await page.isVisible('.shop-room'));
      assert.ok(await page.isHidden('#modal-root'));
      await motion(false);
      if(i===1)await shot('recipes');
      await tap('craft',products[i]);
      if(i===2 || i===3){
        await tap('shop-line',i===2?'Маслобойня 2':'Садовая кухня');
        await tap('craft',i===2?'kernels|2':'juice');
        await tap('shop-line',names[i]);
      }
      await motion(true);
      await shot(art[i]);
      await map();
    }
    assert.equal(await page.locator('.shop-clock').count(),8);
    await motion(true);
    await shot('working');
    await page.emulateMedia({reducedMotion:'reduce'});
    // Дождаться смены media query и первого неподвижного кадра.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await motion(false);
    await enter('Мельница');await motion(false);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await motion(true);
    await map();await tap('workshop-back');
    assert.ok(await page.isVisible('#tab-farm.active'));
    const jobs=await page.evaluate(()=>S.jobs);
    await page.reload();
    assert.deepEqual(await page.evaluate(()=>S.jobs),jobs);
    await map();
    await page.evaluate(()=>{
      const now=Date.now();
      Date.now=()=>now+900000;
      tick();
    });
    await motion(false);
    assert.equal(await page.locator('.shop-done').count(),8);
    await shot('ready');
    await enter('Кухня');await motion(false);
    await shot('kitchen-ready');
    await tap('batch','soup');await tap('shop-line','Садовая кухня');await tap('batch','juice');
    assert.deepEqual(await page.evaluate(()=>[S.barn.soup,S.barn.juice,Object.keys(S.jobs).length]),[1,1,6]);
    console.log('Six buildings, both kitchen queues, two presses, locks, build, levels, motion, reload and offline OK');

    // Каждое действие проходит тот же обработчик клика. Повторный запуск в занятом месте закрыт.
    const count=await page.evaluate(()=>{
      let n=0;
      for(const [key,r] of Object.entries(RECIPES)){
        S.jobs={};S.barn={...r.inputs};S.coins=100;
        openWorkshop(r.station==='Садовая кухня'?'Кухня':r.station);
        if(r.station==='Садовая кухня')Workshops.select(r.station);
        const find=action=>document.querySelector('#tab-workshop [data-action="'+action+'"][data-key="'+key+'"]');
        if(!find('craft') || find('craft').disabled)throw Error(key);
        find('craft').click();
        if(!find('craft').disabled || S.jobs[r.station]?.key!==key)throw Error('start '+key);
        find('craft').click();
        if(S.coins!==100-(r.fee||0) || barnUsed())throw Error('fee '+key);
        const end=S.jobs[r.station].end;
        const top=()=>document.querySelector('.formula').getBoundingClientRect().top;
        const y=top();
        Date.now=()=>end;
        tick();
        if(Math.abs(y-top())>1)throw Error('jump '+key);
        if(!find('batch') || find('batch').disabled)throw Error('ready '+key);
        const button=find('batch');
        button.click();button.click();
        if(S.jobs[r.station] || S.barn[key]!==r.qty)throw Error('take '+key);
        n++;
      }
      return n;
    });
    console.log('Browser recipes OK:',count);
    for(let width=320;width<=430;width++){
      await page.setViewportSize({width,height:568+Math.round((width-320)*3.3)});
      await page.evaluate(names=>{
        S.jobs={};
        for(const k of ['flour','croissant','roasted','kernels','friedPotato','preserves','butter','pigMix']){
          S.jobs[k==='kernels'?PRESS+' 2':RECIPES[k].station]={key:k,end:1};
        }
        openWorkshop();
        const main=document.querySelector('main'),root=$('tab-workshop');
        const rect=el=>el.getBoundingClientRect();
        function fits(label){
          if(main.scrollWidth>main.clientWidth || document.documentElement.scrollWidth>innerWidth)throw Error(label+' overflow '+innerWidth);
          const parts=Array.from(root.querySelectorAll('button'),rect);
          for(const [i,p] of parts.entries()){
            if(p.left<0 || p.right>innerWidth || p.width<44 || p.height<38)throw Error(label+' size '+innerWidth);
            if(parts.slice(i+1).some(q=>Math.min(p.right,q.right)>Math.max(p.left,q.left)+.1 &&
              Math.min(p.bottom,q.bottom)>Math.max(p.top,q.top)+.1))throw Error(label+' overlap '+innerWidth);
          }
        }
        fits('map');
        const labels=Array.from(root.querySelectorAll('.shop-status > span,.shop-label'),rect);
        if(labels.some(p=>p.left<rect($('clearing')).left || p.right>rect($('clearing')).right ||
          p.bottom>rect(document.querySelector('nav')).top))throw Error('label bounds '+innerWidth);
        if(labels.some((p,i)=>labels.slice(i+1).some(q=>p.left<q.right && q.left<p.right && p.top<q.bottom && q.top<p.bottom)))
          throw Error('label overlap '+innerWidth);
        for(const name of [...names,'Садовая кухня',PRESS+' 2']){
          openWorkshop(name==='Садовая кухня'?'Кухня':name===PRESS+' 2'?PRESS:name);
          if(name==='Садовая кухня'||name===PRESS+' 2')Workshops.select(name);
          fits(name);
        }
        S.mill=0;openWorkshop(PRESS);fits('locked');S.mill=3;
        openWorkshop();
      },names);
      if([320,360,390,430].includes(width))await shot('ready-'+width);
    }
    assert.deepEqual(errors,[]);
    console.log('111 widths, map, labels, 8 production slots, building conditions and controls OK');
  } finally {await browser.close();}
}
check().catch(err=>{console.error(err);process.exitCode=1;});
