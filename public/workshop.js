// Только представление. Ключи очередей и все проверки действий остаются в economy.js и game.js.
const Workshops = (() => {
  const kitchen='Кухня', fruit='Садовая кухня';
  const sites=[
    ['Мельница','mill',57,160], ['Пекарня','bakery',36,81],
    [PRESS,'press',80,2], [kitchen,'kitchen',160,2],
    ['Молочная','dairy',204,81], ['Кормоцех','feed',183,160]
  ].map(([name,art,x,y])=>{
    const lines=name===kitchen?[name,fruit]:[name];
    const level=Math.min(...Object.values(RECIPES).filter(r=>lines.includes(r.station)).map(r=>r.unlock));
    return {name,art,x,y,lines,level};
  });
  const pending=new Set();
  const accessible=s=>S.level>=s.level && (s.name!==PRESS || S.mill>0);
  const slots=s=>s.lines.flatMap(line=>slotsFor(line,S.mill));
  const root=()=>$('tab-workshop');
  const main=()=>document.querySelector('main');
  const active=()=>root().classList.contains('active');
  let site, line, nextEnd, stopArt=()=>{};

  // После покупки на том же месте появляется кнопка следующего уровня.
  // Игнорируем второе касание в той же точке, даже если интерфейс уже перерисован.
  let lastSpend;
  function repeatedTap(e){
    return e.detail>0 && lastSpend && e.timeStamp-lastSpend.time<400 &&
      Math.hypot(e.clientX-lastSpend.x,e.clientY-lastSpend.y)<24;
  }
  function spent(e){
    lastSpend=e.detail>0?{time:e.timeStamp,x:e.clientX,y:e.clientY}:null;
  }
  function open(first){
    if (S.level<2) return;
    closeModal();
    SFX.click();
    document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab==='farm'));
    document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t===root()));
    $('panorama').hidden=true;
    select(first);
  }
  function select(key){
    if (!active()) return;
    if (site && slots(site).includes(key)) line=key;
    else {
      site=sites.find(s=>s.name===key);
      if (site) {
        const keys=slots(site);
        line=keys.find(k=>S.jobs[k]?.end<=Date.now()) || keys.find(k=>S.jobs[k]) ||
          (key===kitchen && S.level<RECIPES.soup.unlock ? fruit:key);
      }
    }
    refresh(true);
  }
  function leave(){
    resize.disconnect();
    stopArt();
    stopArt=()=>{};
    $('panorama').hidden=false;
    root().replaceChildren();
    main().scrollTop=0;
    site=null;
  }
  const icon=k=>spriteHTML(ITEMS[k].sprite,'product');
  const outputLabel=items=>Object.entries(items).map(([k,n],i)=>
    (i?spriteHTML(ITEMS[k].sprite,"secondary-product"):"")+ITEMS[k].name+" ×"+n).join(" + ");
  const shortNames={
    kernels:'Семечки',sowing:'Семена',oil:'Масло',roasted:'Жареные',friedPotato:'Картофель',
    salad:'Салат',stew:'Рагу',friedFish:'Карась',fishVeg:'Рыба',pies:'Пирожки',soup:'Суп',
    juice:'Сок',jam:'Варенье',preserves:'Конфитюр',butter:'Масло',
    cowFeed:'Корове',sheepFeed:'Овце',goatFeed:'Козе',henMix:'Смесь кур',cowMix:'Смесь кор.',
    pigMix:'Смесь св.',goatMix:'Смесь коз'
  };
  function badge(slot,now){
    const j=S.jobs[slot];
    if (!j) return '';
    if (j.end>now) return '<span class="shop-clock">'+timer(j.end)+'</span>';
    const name=ITEMS[j.key].name;
    return '<span class="shop-done" aria-label="Готово: '+name+'">'+icon(j.key)+(shortNames[j.key]||name)+'</span>';
  }
  // На высоких экранах раздвигаем дворики, сохраняя квадратный пиксель.
  function fitClearing(){
    const map=$('clearing');
    if (!map || !active()) return;
    const ground=map.firstElementChild;
    const space=main().clientHeight-map.getBoundingClientRect().top+main().getBoundingClientRect().top-main().scrollTop-22;
    const extra=Math.max(0,Math.min(78,Math.floor(space*240/map.clientWidth)-256));
    if (ground.dataset.extra===String(extra)) return;
    ground.dataset.extra=extra;
    ground.height=256+extra;
    const layout=sites.map(s=>({...s,y:s.y+Math.round(extra*(.2+.67*s.y/160))}));
    map.querySelectorAll('.shop-site').forEach((el,i)=>{
      el.style.top=100*layout[i].y/ground.height+'%';
    });
    map.style.setProperty('--lift',Math.min(6,extra/6)/2.4+'cqw');
    WorkshopArt.land(ground,layout);
  }
  const resize=new ResizeObserver(fitClearing);
  function clearing(now){
    return '<div id="clearing"><canvas width="240" height="256" aria-hidden="true"></canvas>'+
      sites.map(s=>{
        const open=accessible(s);
        const status=open?slots(s).map(k=>badge(k,now)).join(''):
          '<span class="shop-lock">🔒 '+(S.level<s.level?'ур. '+s.level:'Строить')+'</span>';
        return '<button class="shop-site" data-action="enter-shop" data-key="'+s.name+'" style="left:'+
          (s.x-36)/2.4+'%"><canvas width="72" height="64" aria-hidden="true"></canvas>'+
          '<span class="shop-label">'+s.name+'</span><span class="shop-status">'+status+'</span></button>';
      }).join('')+'</div>';
  }
  function pressInfo(){
    const step=MILL_LEVELS[S.mill];
    let html='';
    if (step) {
      const reason=millCostReason(S.mill);
      const needs=Object.entries(step.inputs).map(([k,n])=>ITEMS[k].name+' '+(S.barn[k]||0)+'/'+n).join(' · ');
      html+=zoneRow(step.name,needs+'<br>Цена '+step.coins+' 🪙 · есть '+S.coins,
        zoneButton('mill-buy',S.mill,reason||(S.mill?'Улучшить':'Построить'),!!reason));
    }
    html+=sunGoalCard(true);
    if (!S.mill) html+='<p>На постройку и первую поставку вместе нужно 15 подсолнухов. Из одного подсолнуха получится 4 порции семечек.</p>';
    if (S.level>=site.level) html+='<details><summary>Награды за поставки</summary>'+
      SUN_GOALS.map((g,i)=>'<p>'+(i<S.sunStep?'✅ ': (i+1)+'. ')+stockList(g.inputs)+' → '+g.reward+'</p>').join('')+'</details>';
    return html;
  }
  function recipe(key,r,slot){
    const id=slot===r.station?key:key+'|2', output=batchItems(key);
    const reason=craftReason(key,slot);
    const info=Object.entries(r.inputs).map(([k,n])=>'<div class="'+((S.barn[k]||0)<n?'need':'')+'">'+
      (CROPS[k]?spriteHTML(ITEMS[k].sprite,'secondary-product'):'')+ITEMS[k].name+' ×'+n+' · есть '+(S.barn[k]||0)+' <small>('+sourceOf(k)+')</small></div>').join('');
    const margin=stockValue(output)-stockValue(r.inputs)-(r.fee||0);
    const result=key==='sowing'?'Продать нельзя. Экономия за 4 пакета '+(CROPS.sunflower.seed*4-sellPrice('sunflower')-r.fee*4)+' 🪙':
      'Сырьё '+stockValue(r.inputs)+' → партия '+stockValue(output)+' 🪙 ('+(margin>0?'+':'')+margin+')';
    const lock=[S.level<r.unlock?'Ур. '+r.unlock:'',
      !S.mill && (r.inputs.oil||r.inputs.meal)?'Нужна маслобойня':'',
      r.goal>S.sunStep?'Поставка №'+r.goal+' «'+SUN_GOALS[r.goal-1].name+'»':''].filter(Boolean).join(' · ');
    return '<article class="formula"><div class="formula-title">'+icon(key)+'<div>'+outputLabel(output)+
      '<div class="yield">'+fmtTime(batchSeconds(r))+' · +'+r.xp+' опыта'+(r.fee?' · '+r.fee+' 🪙':'')+'</div></div>'+
      zoneButton('craft',id,lock?'Закрыто':(S.jobs[slot]?'Занято':reason||'Начать'),!!reason)+'</div>'+
      (lock?'<p class="need">🔒 '+lock+'</p>':'')+info+'<div class="value">'+result+'</div></article>';
  }
  function interior(now){
    if (!accessible(site)) {
      return '<div class="site-plan"><canvas width="72" height="64"></canvas><div>Уровень '+S.level+' / '+site.level+
        '<p>'+(site.name===PRESS?'Для открытия нужна постройка.':'Откроется автоматически. Монеты и сырьё не нужны.')+'</p></div></div>'+
        (site.name===PRESS?pressInfo():'');
    }
    const keys=slots(site);
    if (!keys.includes(line)) line=keys[0];
    const station=site.name===PRESS?PRESS:line;
    const job=S.jobs[line], waiting=job && job.end>now;
    let html='<canvas class="shop-room" width="192" height="84" aria-hidden="true"></canvas>';
    if (keys.length>1) html+='<div class="shop-lines">'+keys.map((k,i)=>
      '<button class="btn plain" data-action="shop-line" aria-pressed="'+(k===line)+'" data-key="'+k+'">'+
      (station===PRESS?'Место '+(i+1):i?'Соки и варенье':'Блюда')+
      '<span>'+(badge(k,now)||(k===kitchen && S.level<RECIPES.soup.unlock?'С ур. '+RECIPES.soup.unlock:'Свободно'))+'</span></button>').join('')+'</div>';
    html+='<div class="shop-queue">'+(job?
      icon(job.key)+'<div>'+outputLabel(batchItems(job.key))+'<div class="yield">'+(waiting?'Готовится':'Готово · +'+RECIPES[job.key].xp+' опыта')+'</div></div>'+
      zoneButton('batch',job.key+(line===station?'':'|2'),waiting?timer(job.end):'Забрать',waiting):
      '<div>'+(S.level<RECIPES.soup.unlock && station===kitchen?'Блюда откроются на уровне '+RECIPES.soup.unlock:
        'Сырьё спишется при запуске')+'<div class="yield">Амбар '+barnUsed()+'/'+barnCap()+
        (station===PRESS && S.mill>=2?' · Время −20%':'')+'</div></div>')+'</div>';
    html+=Object.entries(RECIPES).filter(([,r])=>r.station===station).sort((a,b)=>a[1].unlock-b[1].unlock)
      .map(([k,r])=>recipe(k,r,line)).join('');
    if (station===PRESS) html+='<h3>Маслобойня · ур. '+S.mill+'</h3>'+pressInfo();
    return html;
  }
  function refresh(reset=false){
    if (!active()) return;
    if (S.level<2) return document.querySelector('nav [data-tab="farm"]').click();
    stopArt();
    const scroll=reset?0:main().scrollTop, now=Date.now();
    const expanded=!reset && root().querySelector('details[open]');
    const visibleJobs=site?slots(site).map(k=>S.jobs[k]):Object.values(S.jobs);
    nextEnd=Math.min(...visibleJobs.map(j=>j?.end).filter(t=>t>now));
    root().innerHTML='<div class="garden-heading">'+(site?
      '<button class="btn plain" data-action="workshop">← Цеха</button><h2>'+site.name+'</h2>':
      '<button class="btn plain" data-action="workshop-back">← Ферма</button><h2>Цеха</h2>')+
      '<button class="btn green" data-action="open-barn">Амбар</button></div>'+(site?interior(now):clearing(now));
    if (expanded && root().querySelector('details')) root().querySelector('details').open=true;
    paintSprites(root());
    resize.disconnect();
    if (!site) {
      fitClearing();
      resize.observe(main());
    }
    const scenes=(site?[site]:sites).map((s,i)=>{
      const canvas=site?root().querySelector('.shop-room,.site-plan canvas'):root().querySelectorAll('.shop-site > canvas')[i];
      const isOpen=accessible(s);
      if (!site && isOpen && pending.delete(s.name)) canvas.classList.add('finishing');
      const until=Math.max(0,...slots(s).map(k=>S.jobs[k]?.end||0));
      return {canvas,kind:s.art,room:!!site && isOpen,locked:!isOpen,until};
    });
    stopArt=WorkshopArt.paint(scenes);
    main().scrollTop=scroll;
  }
  function tick(now){
    if (!active()) return;
    if (now>=nextEnd) return refresh();
    for (const el of root().querySelectorAll('[data-end]')) {
      const time=fmtTime(Math.ceil((el.dataset.end-now)/1000));
      if (time!==el.textContent) el.textContent=time;
    }
  }
  function levelUp(old){
    for (const s of sites) if (s.level>old && accessible(s)) pending.add(s.name);
  }
  return {open,leave,select,tick,refresh,levelUp,repeatedTap,spent,built:name=>pending.add(name)};
})();
