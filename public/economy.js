'use strict';
const CROPS = {
  wheat:      { name: 'Пшеница',   emoji: '🌾', seed: 5,   grow: 20,  sell: 12,  xp: 3,  unlock: 1, sprite: 'wheat' },
  carrot:     { name: 'Морковь',   emoji: '🥕', seed: 12,  grow: 45,  sell: 30,  xp: 6,  unlock: 2, sprite: 'carrot' },
  tomato:     { name: 'Томат',     emoji: '🍅', seed: 25,  grow: 90,  sell: 65,  xp: 12, unlock: 3, sprite: 'tomato' },
  corn:       { name: 'Кукуруза',  emoji: '🌽', seed: 40,  grow: 130, sell: 105, xp: 18, unlock: 4, sprite: 'corn' },
  pumpkin:    { name: 'Тыква',     emoji: '🎃', seed: 60,  grow: 180, sell: 160, xp: 25, unlock: 5, sprite: 'pumpkin' },
  eggplant:   { name: 'Баклажан',  emoji: '🍆', seed: 85,  grow: 240, sell: 230, xp: 34, unlock: 6, sprite: 'eggplant' },
  strawberry: { name: 'Клубника',  emoji: '🍓', seed: 120, grow: 300, sell: 330, xp: 45, unlock: 7, sprite: 'strawberry' },
  sunflower:  { name: 'Подсолнух', emoji: '🌻', seed: 200, grow: 300, sell: 480, xp: 65, unlock: 8, sprite: 'sunflower' }
};
const ANIMALS = {
  chicken: { name: 'Курица', emoji: '🐔', cost: 100, feed: 'wheat',  produce: 60,  item: 'egg',      xp: 5,  unlock: 2, sprite: 'chicken' },
  rabbit:  { name: 'Кролик', emoji: '🐰', cost: 200, feed: 'carrot',  produce: 90,  item: 'down',     xp: 8,  unlock: 3, sprite: 'rabbit' },
  cow:     { name: 'Корова', emoji: '🐄', cost: 300, feed: 'cowFeed', produce: 120, item: 'milk',     xp: 12, unlock: 4, sprite: 'cow' },
  pig:     { name: 'Свинья', emoji: '🐷', cost: 400, feed: 'potato', produce: 150, item: 'truffle',  xp: 15, unlock: 5, sprite: 'pig' },
  sheep:   { name: 'Овца',   emoji: '🐑', cost: 950, feed: 'sheepFeed', produce: 180, item: 'wool',     xp: 18, unlock: 6, sprite: 'sheep' },
  goat:    { name: 'Коза',   emoji: '🐐', cost: 1800, feed: 'goatFeed', produce: 200, item: 'goatmilk', xp: 22, unlock: 7, sprite: 'goat' }
};
const ITEMS = {
  egg:  { name: 'Яйца',   emoji: '🥚', sell: 20,  sprite: 'egg' },
  down: { name: 'Пух',    emoji: '🪶', sell: 45,  sprite: 'down' },
  milk: { name: 'Молоко', emoji: '🥛', sell: 60,  sprite: 'milk' },
  truffle: { name: 'Трюфели', emoji: '🍄', sell: 85, sprite: 'truffle' },
  wool: { name: 'Шерсть', emoji: '🧶', sell: 115, sprite: 'wool' },
  goatmilk: { name: 'Козье молоко', emoji: '🥛', sell: 180, sprite: 'goatmilk' }
};
const WATER = {caps:[20,25,30,35], premium:50, interval:900000, step:3000};
function refillWater(w, max, at) {
  if (at < w.t) return;
  const add = Math.floor((at - w.t) / WATER.interval);
  w.n = Math.min(max, w.n + add);
  w.t = w.n === max ? at : w.t + add * WATER.interval;
}

// Одинаковые периоды и условия для действий на ферме и помощи в гостях.
const DAILY_MS = 12 * 60 * 60 * 1000;
const CHALLENGE_TYPES = [
  { key: 'harvest', name: 'Собери 8 культур',      target: 8,   coins: 60, xp: 20 },
  { key: 'water',   name: 'Полей 8 грядок',         target: 8,   coins: 60, xp: 20 },
  { key: 'earn',    name: 'Заработай 150 🪙',      target: 150, coins: 90, xp: 25 },
  { key: 'feed',    name: 'Покорми 3 животных',    target: 3,   coins: 50, xp: 15 },
  { key: 'animals', name: 'Купи 1 животное',       target: 1,   coins: 70, xp: 20 }
];
const challengePeriod = (at = Date.now()) => Math.floor(at / DAILY_MS);
function currentChallenge(state, at) {
  const period = challengePeriod(at);
  if (state.challenge?.period !== period) {
    state.challenge = { period, type: CHALLENGE_TYPES[period % CHALLENGE_TYPES.length].key, done: false, claimed: false };
    state.challengeCount = 0;
  }
  return state.challenge;
}
function advanceChallenge(state, key, n, at) {
  const c = currentChallenge(state, at);
  if (c.done || c.type !== key) return;
  const def = CHALLENGE_TYPES.find(t => t.key === key);
  state.challengeCount = (state.challengeCount || 0) + (n || 1);
  if (state.challengeCount >= def.target) c.done = true;
}
// Проверяем уже сохранённую ферму до сокращения поля и запаса воды.
// Признаки покупки не дают права на неё, они только останавливают запись.
function missingPurchases(state, paid, rights) {
  if (!state) return false;
  const capacity = WATER.caps[state.upgrades?.tank ?? 0];
  return (state.starPlots || 0) > paid ||
    (state.garden?.peach && !rights.peach) ||
    (state.helper?.on && !rights.helper && !rights.bundle) ||
    (state.water?.n > capacity && !rights.tank && !rights.bundle);
}
const UPGRADES = {
  tank: {name:'Запас воды',emoji:'💧',max:3,prices:[350,1100,2600],desc:l=>'запас '+WATER.caps[l],next:l=>'запас '+WATER.caps[l+1]},
  fert:   { name: 'Удобрения', emoji: '🌿', max: 5, prices: [300, 1200, 2500, 4200, 6000], desc: l => 'рост быстрее на ' + (8 * l) + '%', next: l => 'рост быстрее на ' + (8 * (l + 1)) + '%' },
  can:    { name: 'Лейка',     emoji: '🚿', max: 4, prices: [300, 900, 1800, 3200], desc: l => 'полив ускоряет ×' + (2 + 0.5 * l), next: l => 'полив ускоряет ×' + (2 + 0.5 * (l + 1)) },
  market: { name: 'Рынок',     emoji: '💰', max: 5, prices: [450, 1800, 3600, 6000, 9000], desc: l => 'цены продажи +' + (10 * l) + '%', next: l => 'цены продажи +' + (10 * (l + 1)) + '%' },
  barn:   { name: 'Амбар+',    emoji: '📦', max: 5, prices: [150, 400, 900, 1500, 2400], desc: l => 'вместимость ' + (100 + 100 * l), next: l => 'вместимость ' + (100 + 100 * (l + 1)) }
};

Object.assign(CROPS, {
  potato:  { name:'Картофель', emoji:'🥔', seed:10, grow:35, sell:24, xp:5, unlock:2 },
  cabbage: { name:'Капуста', emoji:'🥬', seed:15, grow:55, sell:38, xp:7, unlock:3 },
  beet:    { name:'Свёкла', emoji:'🫜', seed:18, grow:65, sell:46, xp:9, unlock:4 },
  onion:   { name:'Лук', emoji:'🧅', seed:20, grow:75, sell:53, xp:10, unlock:5 }
});
for (const [k,d] of Object.entries(CROPS)) {
  d.sprite = k;
  ITEMS[k] = d;
}
const TREES = {
  apple:  {tree:'Яблоня', name:'Яблоко', emoji:'🍎', unlock:3, cost:180, minutes:5, qty:2, sell:16, xp:5},
  pear:   {tree:'Груша', name:'Груша', emoji:'🍐', unlock:5, cost:370, minutes:10, qty:2, sell:36, xp:9},
  cherry: {tree:'Вишня', name:'Вишня', emoji:'🍒', unlock:7, cost:620, minutes:15, qty:2, sell:59, xp:14},
  plum:   {tree:'Слива', name:'Слива', emoji:'🟣', unlock:9, cost:940, minutes:20, qty:2, sell:86, xp:19},
  orange: {tree:'Апельсин', name:'Апельсин', emoji:'🍊', unlock:12, cost:1400, minutes:30, qty:2, sell:135, xp:26},
  peach:  {tree:'Персик', name:'Персик', emoji:'🍑', unlock:3, cost:0, min:5, max:25, double:0.03, qty:3, sell:140, xp:15}
};
for (const [k,d] of Object.entries(TREES)) ITEMS[k] = {...d, group:'Фрукты', sprite:k};
const GARDEN_GOALS = [
  {name:'Посади первое дерево', target:1, coins:35, xp:10},
  {name:'Собери плоды', target:1, coins:45, xp:12},
  {name:'Собери разные виды фруктов', target:2, coins:80, xp:20},
  {name:'Сделай сок или варенье', target:1, coins:100, xp:25}
];
// One permanent slot per species. Same account and cycle give identical rolls on any device.
function fruitCycle(key, cycle, start, seed) {
  const d = TREES[key];
  let x = (seed ^ Math.imul(cycle, 0x9e3779b9)) >>> 0;
  function roll() {
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  const minutes = d.minutes || d.min + Math.floor(roll()*(d.max-d.min+1));
  const qty = d.double && roll()<d.double ? d.qty*2 : d.qty;
  return {cycle, start, end:start + minutes*60000, qty};
}
const PRESS = 'Маслобойня';
const MILL_LEVELS = [
  {name:'Построить маслобойню', coins:3000, inputs:{sunflower:10}, speed:1},
  {name:'Улучшить · время −20%', coins:8000, inputs:{sunflower:30}, speed:0.8},
  {name:'Открыть второе место', coins:15000, inputs:{sunflower:50,oil:10}, speed:0.8}
];
const SUN_GOALS = [
  {name:'Первый урожай', inputs:{sunflower:5}, reward:'Рецепт жареных семечек'},
  {name:'Первое масло', inputs:{oil:3}, reward:'Декоративная бочка'},
  {name:'Помощь пекарю', inputs:{oil:5,flour:10}, reward:'Рецепт пирожков с капустой'},
  {name:'Забота о животных', inputs:{meal:15}, reward:'Украшение пастбища'},
  {name:'Солнечная ферма', inputs:{sunflower:50}, reward:'Пугало'},
  {name:'Масляный магнат', inputs:{oil:50}, reward:'Редкая карта «Золотая капля»'},
  {name:'Золотое поле', inputs:{sunflower:200}, reward:'Золотая рамка грядок'}
];
const ALT_FEED = {chicken:'henMix',cow:'cowMix',pig:'pigMix',goat:'goatMix'};
const RECIPES = {
  kernels: {name:'Семечки', station:PRESS, unlock:8, inputs:{sunflower:1}, seconds:120, qty:4, sell:115},
  sowing: {name:'Семена подсолнуха', station:PRESS, unlock:8, inputs:{kernels:1}, fee:10, seconds:180, qty:1, sell:0},
  oil: {name:'Подсолнечное масло', station:PRESS, unlock:8, inputs:{kernels:4}, seconds:360, qty:1, sell:600, extra:{meal:1}},
  roasted: {name:'Жареные семечки', station:PRESS, unlock:8, goal:1, inputs:{kernels:2}, seconds:240, qty:1, sell:260},
  friedPotato: {name:'Жареный картофель', station:'Кухня', unlock:9, inputs:{oil:1,potato:2}, seconds:300, qty:1, sell:705},
  mayo: {name:'Майонез', station:'Кухня', unlock:10, inputs:{oil:1,egg:2}, seconds:420, qty:1, sell:700},
  salad: {name:'Овощной салат', station:'Кухня', unlock:10, inputs:{oil:1,tomato:1,cabbage:1}, seconds:360, qty:1, sell:770},
  stew: {name:'Овощное рагу', station:'Кухня', unlock:11, inputs:{oil:1,potato:1,carrot:1,onion:1}, seconds:600, qty:1, sell:785},
  friedFish: {name:'Жареный карась', station:'Кухня', unlock:12, inputs:{oil:1,crucian:1}, seconds:480, qty:1, sell:680},
  fishVeg: {name:'Рыба с овощами', station:'Кухня', unlock:14, inputs:{oil:1,carp:1,carrot:1,onion:1}, seconds:900, qty:1, sell:870},
  pies: {name:'Пирожки с капустой', station:'Пекарня', unlock:15, goal:3, inputs:{flour:1,cabbage:1,oil:1}, seconds:720, qty:1, sell:740},
  henMix: {name:'Смесь для кур', station:'Кормоцех', unlock:8, inputs:{meal:1,wheat:1,corn:1}, seconds:100, qty:10, sell:14},
  cowMix: {name:'Смесь для коров', station:'Кормоцех', unlock:8, inputs:{meal:1,carrot:1,cabbage:1,wheat:1}, seconds:90, qty:3, sell:33},
  pigMix: {name:'Смесь для свиней', station:'Кормоцех', unlock:8, inputs:{meal:1,potato:1,beet:1}, seconds:90, qty:2, sell:44},
  goatMix: {name:'Смесь для коз', station:'Кормоцех', unlock:8, inputs:{meal:1,cabbage:1,corn:1}, seconds:120, qty:2, sell:85},
  flour:     { name:'Мука', station:'Мельница', unlock:2, inputs:{wheat:2}, seconds:40, qty:1, sell:29 },
  bread:     { name:'Хлеб', station:'Пекарня', unlock:3, inputs:{flour:1}, seconds:60, qty:1, sell:39 },
  pastry:    { name:'Сдоба', station:'Пекарня', unlock:4, inputs:{flour:1,egg:1}, seconds:90, qty:1, sell:65 },
  croissant: { name:'Круассан', station:'Пекарня', unlock:8, inputs:{flour:1,butter:1}, seconds:180, qty:1, sell:215 },
  curd:      { name:'Творог', station:'Молочная', unlock:4, inputs:{milk:1}, seconds:75, qty:1, sell:75 },
  cheese:    { name:'Сыр', station:'Молочная', unlock:5, inputs:{milk:2}, seconds:150, qty:1, sell:153 },
  butter:    { name:'Сливочное масло', station:'Молочная', unlock:6, inputs:{milk:2}, seconds:120, qty:1, sell:144 },
  soup:      { name:'Овощной суп', station:'Кухня', unlock:5, inputs:{potato:1,cabbage:1,onion:1}, seconds:120, qty:1, sell:145 },
  juice:     { name:'Яблочный сок', station:'Садовая кухня', unlock:3, inputs:{apple:2}, seconds:70, qty:1, sell:43 },
  jam:       { name:'Варенье', station:'Садовая кухня', unlock:5, inputs:{pear:1,apple:1}, seconds:110, qty:1, sell:71 },
  preserves: { name:'Конфитюр', station:'Садовая кухня', unlock:12, inputs:{cherry:1,plum:1,orange:1}, seconds:240, qty:1, sell:345 },
  cowFeed:   { name:'Корм для коровы', station:'Кормоцех', unlock:4, inputs:{wheat:1, carrot:1, potato:1}, seconds:45, qty:2, sell:35 },
  sheepFeed: { name:'Корм для овцы', station:'Кормоцех', unlock:6, inputs:{wheat:1, cabbage:1, beet:1}, seconds:65, qty:2, sell:51 },
  goatFeed:  { name:'Корм для козы', station:'Кормоцех', unlock:7, inputs:{wheat:1, carrot:1, cabbage:1, corn:1}, seconds:90, qty:2, sell:98 }
};
for (const [k,d] of Object.entries(RECIPES)) {
  const feed = d.station==='Кормоцех';
  ITEMS[k] = {...d, group:feed?'Корма':'Продукты', emoji:feed?'🌿':'🍴', sprite:feed?'feed':'jar'};
  d.xp = Math.ceil(d.seconds/30);

}

ITEMS.meal = {name:'Подсолнечный жмых', emoji:'🌻', sprite:'feed', group:'Сырьё', sell:10};
Object.assign(ITEMS.sowing,{group:'Для посева',emoji:'🌱',sprite:'sunflower'});
Object.assign(ITEMS.kernels,{group:'Сырьё',emoji:'🌻',sprite:'sunflower'});
Object.assign(ITEMS.oil,{emoji:'🫙',sprite:'oilBottle'});
const slotsFor = (station, mill) => station===PRESS
  ? (mill===3 ? [PRESS, PRESS+' 2'] : mill ? [PRESS] : [])
  : [station];
const batchItems = key => ({[key]:RECIPES[key].qty, ...RECIPES[key].extra});

const FISHING = {
  unlock:5, xp:3, rest:16, bite:2, duration:10,
  rod:{name:'Удочка', prices:[130,650,1600], effect:'открывает крупную рыбу, замедляет бегунок'},
  line:{name:'Леска', prices:[45,420], effect:'прочная нужна для карпа и щуки, не рвётся'},
  reel:{name:'Катушка', prices:[85,500,1250], effect:'расширяет цель'},
  rodSlow:0.1, reelWidth:0.035, zoneScale:0.9
};
const FISH = {
  crucian: {name:'Карась', weight:36, rod:1,line:1,reel:1,sell:21, speed:0.72,width:0.31},
  roach:   {name:'Плотва', weight:28, rod:1,line:1,reel:1,sell:32, speed:0.88,width:0.26},
  perch:   {name:'Окунь', weight:20, rod:2,line:1,reel:1,sell:49, speed:1.04,width:0.22},
  carp:    {name:'Карп', weight:11, rod:2,line:2,reel:2,sell:88, speed:1.22,width:0.17},
  pike:    {name:'Щука', weight:5, rod:3,line:2,reel:3,sell:155, speed:1.48,width:0.13}
};
for (const [k,d] of Object.entries(FISH)) ITEMS[k] = {...d, group:'Рыба', emoji:'🐟', sprite:'fish'};
const gearKeys = ['rod','line','reel'];
const eligibleFish = gear => Object.keys(FISH).filter(k=>gearKeys.every(g=>gear[g]>=FISH[k][g]));
function restoreEconomy(raw) {
  const mill = Number.isInteger(raw.mill) ? Math.min(MILL_LEVELS.length, Math.max(0,raw.mill)) : 0;
  const sunStep = Number.isInteger(raw.sunStep) ? Math.min(SUN_GOALS.length, Math.max(0,raw.sunStep)) : 0;
  const donated = {};
  for (const [k,n] of Object.entries(SUN_GOALS[sunStep]?.inputs || {})) {
    const value = raw.donated?.[k];
    if (Number.isInteger(value) && value>0) donated[k]=Math.min(value,n);
  }
  const jobs = {};
  for (const [key,r] of Object.entries(RECIPES)) {
    for (const slot of slotsFor(r.station,mill)) {
      const j = raw.jobs?.[slot];
      if (j?.key===key && Number.isSafeInteger(j.end) && j.end>0) jobs[slot]={key,end:j.end};
    }
  }
  const garden = {};
  const species = Object.keys(TREES);
  const gardenSlots = Array(species.length).fill(null);
  for (const k of species) {
    const t = raw.garden?.[k];
    if (t && [t.cycle,t.start,t.end,t.qty].every(n=>Number.isSafeInteger(n)&&n>0))
      garden[k] = {cycle:t.cycle,start:t.start,end:t.end,qty:t.qty};
  }
  // Сначала сохраняем выбранные места. Старым деревьям без места
  // отдаём свободные участки в порядке каталога, не трогая циклы.
  for (const i of gardenSlots.keys()) {
    const key = raw.gardenSlots?.[i];
    if (typeof key === 'string' && Object.hasOwn(garden,key) && !gardenSlots.includes(key))
      gardenSlots[i] = key;
  }
  for (const k of Object.keys(garden)) {
    if (!gardenSlots.includes(k)) gardenSlots[gardenSlots.indexOf(null)] = k;
  }
  const gardenStep = Number.isInteger(raw.gardenStep) ? Math.min(GARDEN_GOALS.length, Math.max(0,raw.gardenStep)) : 0;
  const gear = {};
  for (const k of gearKeys) gear[k]=Math.max(0,Math.min(FISHING[k].prices.length,Math.floor(+raw.gear?.[k]||0)));
  const f = raw.cast;
  const cast = f && eligibleFish(gear).includes(f.key) && Number.isSafeInteger(f.start) && f.center>=0.25 && f.center<=0.75
    ? {key:f.key,start:f.start,center:Number(f.center)} : null;
  const castAfter = Number.isSafeInteger(raw.castAfter)?raw.castAfter:0;
  const helper = {on:raw.helper?.on===true, next:Number.isSafeInteger(raw.helper?.next)?raw.helper.next:0};
  return {mill,sunStep,donated,helper,gear,cast,castAfter,jobs, garden, gardenSlots, gardenStep, madeFruit:raw.madeFruit===true};
}

if (typeof module !== 'undefined') module.exports = {PRESS, MILL_LEVELS, SUN_GOALS, batchItems, FISHING, FISH, GARDEN_GOALS, WATER, TREES, fruitCycle, CROPS, ANIMALS, ITEMS, UPGRADES, RECIPES, restoreEconomy, missingPurchases, refillWater, advanceChallenge};
