/* «Весёлая ферма» — игровая логика. Работает в Telegram Mini App и в обычном браузере (демо). */
'use strict';

/* ================= КОНФИГ ================= */
const CROPS = {
  wheat:      { name: 'Пшеница',   emoji: '🌾', seed: 5,   grow: 20,  sell: 12,  xp: 3,  unlock: 1, sprite: 'wheat' },
  carrot:     { name: 'Морковь',   emoji: '🥕', seed: 12,  grow: 45,  sell: 30,  xp: 6,  unlock: 2, sprite: 'carrot' },
  tomato:     { name: 'Томат',     emoji: '🍅', seed: 25,  grow: 90,  sell: 65,  xp: 12, unlock: 3, sprite: 'tomato' },
  corn:       { name: 'Кукуруза',  emoji: '🌽', seed: 40,  grow: 130, sell: 105, xp: 18, unlock: 4, sprite: 'corn' },
  pumpkin:    { name: 'Тыква',     emoji: '🎃', seed: 60,  grow: 180, sell: 160, xp: 25, unlock: 5, sprite: 'pumpkin' },
  eggplant:   { name: 'Баклажан',  emoji: '🍆', seed: 85,  grow: 240, sell: 230, xp: 34, unlock: 6, sprite: 'eggplant' },
  strawberry: { name: 'Клубника',  emoji: '🍓', seed: 120, grow: 300, sell: 330, xp: 45, unlock: 7, sprite: 'strawberry' },
  sunflower:  { name: 'Подсолнух', emoji: '🌻', seed: 200, grow: 420, sell: 560, xp: 70, unlock: 8, sprite: 'sunflower' }
};
const ANIMALS = {
  chicken: { name: 'Курица', emoji: '🐔', cost: 100, feed: 5,  produce: 60,  item: 'egg',      xp: 5,  unlock: 2, sprite: 'chicken' },
  rabbit:  { name: 'Кролик', emoji: '🐰', cost: 200, feed: 8,  produce: 90,  item: 'down',     xp: 8,  unlock: 3, sprite: 'rabbit' },
  cow:     { name: 'Корова', emoji: '🐄', cost: 300, feed: 15, produce: 120, item: 'milk',     xp: 12, unlock: 4, sprite: 'cow' },
  pig:     { name: 'Свинья', emoji: '🐷', cost: 400, feed: 18, produce: 150, item: 'truffle',  xp: 15, unlock: 5, sprite: 'pig' },
  sheep:   { name: 'Овца',   emoji: '🐑', cost: 500, feed: 20, produce: 180, item: 'wool',     xp: 18, unlock: 6, sprite: 'sheep' },
  goat:    { name: 'Коза',   emoji: '🐐', cost: 650, feed: 22, produce: 200, item: 'goatmilk', xp: 22, unlock: 7, sprite: 'goat' }
};
const ITEMS = {
  wheat: { name: 'Пшеница', emoji: '🌾', sell: 12, sprite: 'wheat' },
  carrot: { name: 'Морковь', emoji: '🥕', sell: 30, sprite: 'carrot' },
  tomato: { name: 'Томаты', emoji: '🍅', sell: 65, sprite: 'tomato' },
  corn: { name: 'Кукуруза', emoji: '🌽', sell: 105, sprite: 'corn' },
  pumpkin: { name: 'Тыквы', emoji: '🎃', sell: 160, sprite: 'pumpkin' },
  eggplant: { name: 'Баклажаны', emoji: '🍆', sell: 230, sprite: 'eggplant' },
  strawberry: { name: 'Клубника', emoji: '🍓', sell: 330, sprite: 'strawberry' },
  sunflower: { name: 'Подсолнухи', emoji: '🌻', sell: 560, sprite: 'sunflower' },
  egg:  { name: 'Яйца',   emoji: '🥚', sell: 20,  sprite: 'egg' },
  down: { name: 'Пух',    emoji: '🪶', sell: 35,  sprite: 'down' },
  milk: { name: 'Молоко', emoji: '🥛', sell: 60,  sprite: 'milk' },
  truffle: { name: 'Трюфели', emoji: '🍄', sell: 85, sprite: 'truffle' },
  wool: { name: 'Шерсть', emoji: '🧶', sell: 100, sprite: 'wool' },
  goatmilk: { name: 'Козье молоко', emoji: '🥛', sell: 130, sprite: 'goatmilk' }
};
const UPGRADES = {
  fert:   { name: 'Удобрения', emoji: '🌿', max: 5, base: 150, desc: l => 'рост быстрее на ' + (8 * l) + '%', next: l => 'рост быстрее на ' + (8 * (l + 1)) + '%' },
  can:    { name: 'Лейка',     emoji: '🚿', max: 4, base: 120, desc: l => 'полив ускоряет ×' + (2 + 0.5 * l), next: l => 'полив ускоряет ×' + (2 + 0.5 * (l + 1)) },
  market: { name: 'Рынок',     emoji: '💰', max: 5, base: 200, desc: l => 'цены продажи +' + (10 * l) + '%', next: l => 'цены продажи +' + (10 * (l + 1)) + '%' },
  barn:   { name: 'Амбар+',    emoji: '📦', max: 5, base: 100, desc: l => 'вместимость ' + (100 + 100 * l), next: l => 'вместимость ' + (100 + 100 * (l + 1)) }
};
const upgradeCost = (key, lvl) => Math.round(UPGRADES[key].base * Math.pow(2, lvl));
const TOTAL_PLOTS = 16, PASTURE_BASE = 6;
const pastureMax = () => PASTURE_BASE + (S.upgrades.barn || 0);
const WATER_MAX = 20, WATER_REGEN_MS = 15 * 60 * 1000;
const DAILY_MS = 12 * 60 * 60 * 1000;
const GIFT_COST = 10, GIFT_CD_MS = 30 * 60 * 1000;
const plotsUnlocked = lvl => Math.min(TOTAL_PLOTS, 4 + 2 * lvl);
const xpToNext = lvl => 50 * lvl;
const UNLOCK_TEXT = {
  2: '🥕 Морковь, 🐔 курицы и ещё 2 грядки!',
  3: '🍅 Томаты, 🐰 кролики и ещё 2 грядки!',
  4: '🌽 Кукуруза, 🐄 коровы и ещё 2 грядки!',
  5: '🎃 Тыквы, 🐷 свиньи и ещё 2 грядки!',
  6: '🍆 Баклажаны, 🐑 овцы и всё поле — 16 грядок!',
  7: '🍓 Клубника и 🐐 козы!',
  8: '🌻 Подсолнухи — самое ценное растение!'
};

const QUEST_TRACKS = [
  { key: 'harvest', name: 'Собери урожай', unit: 'шт.', targets: [5, 15, 45, 120], coins: 30, xp: 15 },
  { key: 'water',   name: 'Полей грядки',  unit: 'раз', targets: [5, 20, 60],      coins: 25, xp: 12 },
  { key: 'egg',     name: 'Собери яйца',   unit: 'шт.', targets: [3, 10, 30],      coins: 40, xp: 20 },
  { key: 'down',    name: 'Собери пух',    unit: 'шт.', targets: [3, 10, 25],      coins: 45, xp: 22 },
  { key: 'milk',    name: 'Надои молока',  unit: 'шт.', targets: [3, 10, 25],      coins: 60, xp: 30 },
  { key: 'truffle', name: 'Найди трюфели', unit: 'шт.', targets: [3, 10, 25],      coins: 70, xp: 35 },
  { key: 'wool',    name: 'Настриги шерсти', unit: 'шт.', targets: [2, 8, 20],     coins: 80, xp: 40 },
  { key: 'goatmilk', name: 'Козье молоко', unit: 'шт.', targets: [2, 8, 20],       coins: 90, xp: 45 },
  { key: 'earned',  name: 'Заработай монеты', unit: '🪙', targets: [200, 800, 2500], coins: 50, xp: 25 },
  { key: 'animalsBought', name: 'Купи животных', unit: 'шт.', targets: [1, 3, 6],  coins: 60, xp: 30 },
  { key: 'level',   name: 'Достигни уровня', unit: 'ур.', targets: [2, 4, 6, 8],   coins: 50, xp: 0, direct: true }
];
function questTarget(track, tier) {
  const t = track.targets;
  if (tier < t.length) return t[tier];
  const last = t[t.length - 1], prev = t[t.length - 2] || Math.max(1, Math.floor(last / 3));
  return Math.round(last * Math.pow(last / prev, tier - t.length + 1));
}
const questReward = (track, tier) => ({
  coins: Math.round(track.coins * Math.pow(2.2, tier)),
  xp: Math.round(track.xp * Math.pow(2, tier))
});

const ACHIEVEMENTS = [
  { id: 'first_harvest', name: 'Первый урожай', emoji: '🌾', desc: 'Собери 1 культуру',       check: () => (S.counters.harvest || 0) >= 1,      reward: 30 },
  { id: 'harvest_10',    name: 'Собиратель',    emoji: '🧺', desc: 'Собери 10 культур',       check: () => (S.counters.harvest || 0) >= 10,     reward: 80 },
  { id: 'harvest_50',    name: 'Мастер урожая', emoji: '👨‍🌾', desc: 'Собери 50 культур',       check: () => (S.counters.harvest || 0) >= 50,     reward: 200 },
  { id: 'water_10',      name: 'Поливальщик',   emoji: '💧', desc: 'Полей 10 раз',            check: () => (S.counters.water || 0) >= 10,       reward: 50 },
  { id: 'water_50',      name: 'Затопление',    emoji: '🌊', desc: 'Полей 50 раз',            check: () => (S.counters.water || 0) >= 50,       reward: 120 },
  { id: 'first_animal',  name: 'Хозяин',        emoji: '🐔', desc: 'Купи первое животное',    check: () => (S.counters.animalsBought || 0) >= 1, reward: 60 },
  { id: 'three_animals', name: 'Фермер',        emoji: '🐄', desc: 'Купи 3 животных',         check: () => (S.counters.animalsBought || 0) >= 3, reward: 120 },
  { id: 'level_3',       name: 'Рост',          emoji: '⭐', desc: 'Достигни 3 уровня',       check: () => S.level >= 3,                 reward: 70 },
  { id: 'level_5',       name: 'Опытный',       emoji: '🌟', desc: 'Достигни 5 уровня',       check: () => S.level >= 5,                 reward: 150 },
  { id: 'level_8',       name: 'Легенда',       emoji: '🏆', desc: 'Достигни 8 уровня',       check: () => S.level >= 8,                 reward: 300 },
  { id: 'earn_1000',     name: 'Торговец',      emoji: '💰', desc: 'Заработай 1000 монет',    check: () => (S.counters.earned || 0) >= 1000,   reward: 100 },
  { id: 'earn_5000',     name: 'Магнат',        emoji: '👑', desc: 'Заработай 5000 монет',    check: () => (S.counters.earned || 0) >= 5000,   reward: 500 }
];

const CHALLENGE_TYPES = [
  { key: 'harvest', name: 'Собери 8 культур',      target: 8,   coins: 60, xp: 20 },
  { key: 'water',   name: 'Полей 8 грядок',         target: 8,   coins: 60, xp: 20 },
  { key: 'earn',    name: 'Заработай 150 🪙',      target: 150, coins: 90, xp: 25 },
  { key: 'feed',    name: 'Покорми 3 животных',    target: 3,   coins: 50, xp: 15 },
  { key: 'animals', name: 'Купи 1 животное',       target: 1,   coins: 70, xp: 20 }
];
const challengePeriod = () => Math.floor(Date.now() / DAILY_MS);
function rollChallenge() {
  const period = challengePeriod();
  if (!S.challenge || S.challenge.period !== period) {
    S.challenge = { period, type: CHALLENGE_TYPES[period % CHALLENGE_TYPES.length].key, done: false, claimed: false };
    S.challengeCount = 0;
  }
  return S.challenge;
}
function challengeInfo() {
  const c = rollChallenge();
  const def = CHALLENGE_TYPES.find(t => t.key === c.type);
  return { c, def, val: Math.min(S.challengeCount || 0, def.target) };
}
function bumpChallenge(key, n) {
  const c = rollChallenge();
  if (c.done || c.type !== key) return;
  const def = CHALLENGE_TYPES.find(t => t.key === key);
  S.challengeCount = (S.challengeCount || 0) + (n || 1);
  if (S.challengeCount >= def.target) c.done = true;
}

const tg = (typeof window !== 'undefined' && window.Telegram && window.Telegram.WebApp) || null;
const tgUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user ? tg.initDataUnsafe.user : null;
const inTelegram = !!(tg && tg.initData);
function haptic(kind) {
  try {
    if (!tg || !tg.HapticFeedback) return;
    if (kind === 'success' || kind === 'error' || kind === 'warning') tg.HapticFeedback.notificationOccurred(kind);
    else tg.HapticFeedback.impactOccurred(kind || 'light');
  } catch (e) {}
}

const memStore = {};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return memStore[k] || null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { memStore[k] = v; } }
};

function freshState() {
  const counters = { harvest: 0, water: 0, egg: 0, down: 0, milk: 0, truffle: 0, wool: 0, goatmilk: 0, earned: 0, animalsBought: 0 };
  const questTiers = {};
  QUEST_TRACKS.forEach(t => { questTiers[t.key] = 0; });
  return {
    v: 1,
    name: tgUser ? (tgUser.first_name || 'Фермер') : 'Фермер',
    coins: 50, xp: 0, level: 1,
    plots: Array.from({ length: TOTAL_PLOTS }, () => null),
    animals: [],
    barn: {}, counters, questTiers,
    upgrades: { fert: 0, can: 0, market: 0, barn: 0 },
    water: { n: WATER_MAX, t: Date.now() },
    muted: false, music: true,
    lastDaily: 0,
    achievementsClaimed: {},
    giftsSent: {},
    challenge: null,
    challengeCount: 0,
    updatedAt: Date.now()
  };
}
let S = freshState();
try {
  const raw = store.get('happyfarm_v1');
  if (raw) {
    const loaded = JSON.parse(raw);
    if (loaded && loaded.v === 1) {
      S = Object.assign(freshState(), loaded);
      S.upgrades = Object.assign({ fert: 0, can: 0, market: 0, barn: 0 }, loaded.upgrades || {});
      S.water = Object.assign({ n: WATER_MAX, t: Date.now() }, loaded.water || {});
      S.lastDaily = loaded.lastDaily || 0;
      S.achievementsClaimed = loaded.achievementsClaimed || {};
      S.giftsSent = loaded.giftsSent || {};
      S.challenge = loaded.challenge || null;
      S.challengeCount = loaded.challengeCount || 0;
    }
  }
} catch (e) {}

let dirty = false, syncTimer = null, lastSyncAt = 0;
function save() {
  S.updatedAt = Date.now();
  store.set('happyfarm_v1', JSON.stringify(S));
  dirty = true;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncToServer, 1200);
}

function apiHeaders() {
  const h = { 'Content-Type': 'application/json' };
  if (inTelegram) h['X-Telegram-Init-Data'] = tg.initData;
  return h;
}
let wakeToastShown = false;
async function apiFetch(path, opts, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs || 15000);
  try {
    const res = await fetch(path, Object.assign({ signal: ctrl.signal }, opts || {}));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally { clearTimeout(t); }
}
async function wakeFetch(path, opts) {
  try {
    return await apiFetch(path, opts, 12000);
  } catch (e) {
    if (!wakeToastShown) { wakeToastShown = true; toast('🌐 Сервер просыпается, подожди чуть-чуть…', 4000); }
    return await apiFetch(path, opts, 75000);
  }
}
async function syncToServer() {
  if (!dirty) return;
  dirty = false; lastSyncAt = Date.now();
  try {
    await apiFetch('/api/sync', { method: 'POST', headers: apiHeaders(), body: JSON.stringify({ state: S }), keepalive: true }, 20000);
  } catch (e) { dirty = true; }
}
async function loadFromServer() {
  try {
    const data = await wakeFetch('/api/state', { headers: apiHeaders() });
    if (data && data.state && data.state.v === 1 && (data.state.updatedAt || 0) > (S.updatedAt || 0)) {
      const fresh = freshState();
      S = Object.assign(fresh, data.state);
      S.upgrades = Object.assign(fresh.upgrades, data.state.upgrades || {});
      S.water = Object.assign(fresh.water, data.state.water || {});
      S.lastDaily = data.state.lastDaily || 0;
      S.achievementsClaimed = data.state.achievementsClaimed || {};
      S.giftsSent = data.state.giftsSent || {};
      S.challenge = data.state.challenge || null;
      S.challengeCount = data.state.challengeCount || 0;
      store.set('happyfarm_v1', JSON.stringify(S));
      renderAll();
      toast('☁️ Прогресс загружен с сервера');
    } else { dirty = true; syncToServer(); }
  } catch (e) {}
}

const DEMO_FARMERS = [
  { id: 'bot-zina',  name: 'Баба Зина 🧑‍🌾', level: 7, xp: 1450, coins: 2300, isBot: true },
  { id: 'bot-oleg',  name: 'Олег-агроном',   level: 5, xp: 780,  coins: 1100, isBot: true },
  { id: 'bot-petr',  name: 'Пастушок Пётр',  level: 4, xp: 520,  coins: 640,  isBot: true },
  { id: 'bot-masha', name: 'Маша 🍓',        level: 3, xp: 260,  coins: 350,  isBot: true },
  { id: 'bot-ded',   name: 'Дед Матвей',     level: 2, xp: 90,   coins: 120,  isBot: true }
];
function demoFarm(id) {
  let seed = 0;
  for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const farmer = DEMO_FARMERS.find(f => f.id === id) || DEMO_FARMERS[0];
  const unlocked = plotsUnlocked(farmer.level);
  const cropKeys = Object.keys(CROPS).filter(k => CROPS[k].unlock <= farmer.level);
  const plots = Array.from({ length: TOTAL_PLOTS }, (_, i) => {
    if (i >= unlocked || rnd() < 0.25) return null;
    const crop = cropKeys[Math.floor(rnd() * cropKeys.length)];
    const grow = CROPS[crop].grow * 1000;
    const age = rnd() * grow * 1.3;
    return { crop, stage: cropStage(age / grow), watered: rnd() < 0.5, ready: age >= grow, growing: age < grow };
  });
  const animalKeys = Object.keys(ANIMALS).filter(k => ANIMALS[k].unlock <= farmer.level);
  const animals = Array.from({ length: Math.min(pastureMax(), farmer.level + 1) }, () => animalKeys[Math.floor(rnd() * animalKeys.length)]);
  return { id, name: farmer.name, level: farmer.level, plots, animals, demo: true };
}

let audioCtx = null;
function ac() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (e) { return null; }
}
function beep(freq, dur, type, vol, delay) {
  if (S.muted) return;
  const ctx = ac(); if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || 'square'; o.frequency.value = freq;
  g.gain.setValueAtTime(vol || 0.06, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function tone(f0, f1, dur, type, vol, delay) {
  if (S.muted) return;
  const ctx = ac(); if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
  g.gain.setValueAtTime(vol || 0.06, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
const ANIMAL_SFX = {
  chicken() { beep(950, .05); beep(1250, .06, 'square', .06, .06); beep(800, .09, 'square', .05, .13); },
  cow()     { tone(190, 120, .4, 'sawtooth', .06); tone(150, 100, .35, 'sawtooth', .05, .35); },
  sheep()   { for (let i = 0; i < 5; i++) beep(i % 2 ? 540 : 480, .07, 'triangle', .07, i * .07); },
  pig()     { tone(240, 170, .12, 'square', .07); tone(220, 150, .14, 'square', .07, .16); },
  rabbit()  { tone(1400, 1900, .07, 'sine', .05); tone(1500, 2100, .07, 'sine', .05, .1); },
  goat()    { for (let i = 0; i < 6; i++) beep(i % 2 ? 680 : 600, .05, 'square', .06, i * .05); }
};
const SFX = {
  plant()   { beep(330, .08); beep(440, .1, 'square', .06, .07); },
  water()   { beep(600, .06, 'sine', .07); beep(500, .08, 'sine', .06, .05); beep(400, .1, 'sine', .05, .1); },
  harvest() { beep(523, .07); beep(659, .07, 'square', .06, .06); beep(784, .12, 'square', .06, .12); },
  coin()    { beep(988, .06); beep(1319, .14, 'square', .06, .05); },
  animal(t) { (ANIMAL_SFX[t] || ANIMAL_SFX.chicken)(); },
  levelup() { [523, 659, 784, 1047].forEach((f, i) => beep(f, .14, 'square', .07, i * .11)); },
  error()   { beep(160, .15, 'sawtooth', .05); },
  click()   { beep(700, .04, 'square', .04); }
};

const Music = {
  timer: null, step: 0, nextTime: 0,
  melody: [76, 79, 81, 79, 76, 72, 74, 76, 79, 81, 84, 81, 79, 76, 74, 72,
           81, 81, 79, 76, 74, 76, 79, 76, 72, 74, 76, 79, 76, 74, 72, 0],
  bass: [48, 45, 41, 43],
  midi: n => 440 * Math.pow(2, (n - 69) / 12),
  start() {
    if (this.timer || !S.music || S.muted) return;
    const ctx = ac(); if (!ctx) return;
    this.nextTime = ctx.currentTime + 0.1;
    this.step = 0;
    this.timer = setInterval(() => this.schedule(), 100);
  },
  stop() { clearInterval(this.timer); this.timer = null; },
  schedule() {
    const ctx = ac(); if (!ctx) { this.stop(); return; }
    const eighth = 60 / 110 / 2;
    while (this.nextTime < ctx.currentTime + 0.3) {
      const s = this.step % 32;
      const m = this.melody[s];
      if (m) this.note(this.midi(m), this.nextTime, eighth * 0.9, 'square', 0.035);
      if (s % 8 === 0 || s % 8 === 4) this.note(this.midi(this.bass[Math.floor(s / 8)]), this.nextTime, eighth * 1.8, 'triangle', 0.05);
      if (s % 2 === 1) this.note(6000, this.nextTime, 0.03, 'square', 0.008);
      this.nextTime += eighth;
      this.step++;
    }
  },
  note(freq, t, dur, type, vol) {
    const ctx = ac(); if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
};

const $ = id => document.getElementById(id);
function toast(msg, ms) {
  const root = $('toast-root');
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, ms || 1800);
  while (root.children.length > 3) root.firstChild.remove();
}
function openModal(html) {
  const root = $('modal-root');
  root.innerHTML = '<div class="modal-backdrop" data-action="close-modal"></div><div class="modal">' +
    '<button class="icon-btn close-x" data-action="close-modal">✕</button>' + html + '</div>';
  root.classList.add('open');
}
function closeModal() { const r = $('modal-root'); r.classList.remove('open'); r.innerHTML = ''; }
function spriteHTML(name, cls) {
  const size = FarmSprites.spriteSize(name);
  return '<canvas width="' + size + '" height="' + size + '" data-sprite="' + name + '"' + (cls ? ' class="' + cls + '"' : '') + '></canvas>';
}
function paintSprites(container) {
  (container || document).querySelectorAll('canvas[data-sprite]').forEach(c => {
    const isPlot = c.closest('.plot');
    if (c.dataset.painted && !isPlot) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    if (c.dataset.soil) FarmSprites.drawSoil(ctx, 0, 0, 1, c.dataset.soil === 'wet');
    FarmSprites.drawSprite(ctx, c.dataset.sprite, 0, 0, isPlot ? 4 : 1);
    c.dataset.painted = '1';
  });
}
const fmtTime = s => s >= 60 ? Math.floor(s / 60) + 'м ' + (s % 60 ? (s % 60) + 'с' : '') : s + 'с';
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function regenWater() {
  const w = S.water;
  if (w.n >= WATER_MAX) { w.t = Date.now(); return; }
  const add = Math.floor((Date.now() - w.t) / WATER_REGEN_MS);
  if (add > 0) {
    w.n = Math.min(WATER_MAX, w.n + add);
    w.t += add * WATER_REGEN_MS;
    if (w.n >= WATER_MAX) w.t = Date.now();
  }
}
const waterLeftMs = () => Math.max(0, WATER_REGEN_MS - (Date.now() - S.water.t));
function useWater() {
  regenWater();
  if (S.water.n <= 0) {
    SFX.error(); haptic('warning');
    toast('💧 Вода кончилась! +1 через ' + fmtTime(Math.ceil(waterLeftMs() / 1000)), 2600);
    return false;
  }
  S.water.n--;
  updateHud();
  return true;
}
const growMsFor = crop => CROPS[crop].grow * 1000 * (1 - 0.08 * (S.upgrades.fert || 0));
const waterMult = () => 2 + 0.5 * (S.upgrades.can || 0);
const sellPrice = item => Math.round(ITEMS[item].sell * (1 + 0.1 * (S.upgrades.market || 0)));
const barnCap = () => 100 + 100 * (S.upgrades.barn || 0);
const barnUsed = () => Object.values(S.barn).reduce((a, b) => a + (b || 0), 0);

function cropStage(progress) {
  return Math.floor(Math.max(0, Math.min(1, progress)) * 3);
}
function cropSprite(crop, stage, ready) {
  const sprite = CROPS[crop].sprite;
  return ready ? sprite : sprite + '-' + (stage + 1);
}
function cropProgress(plot, now) {
  const growMs = growMsFor(plot.crop);
  const mult = waterMult();
  let elapsed = now - plot.plantedAt;
  if (plot.wateredAt) elapsed = (plot.wateredAt - plot.plantedAt) + mult * (now - plot.wateredAt);
  const frac = Math.min(1, elapsed / growMs);
  return { frac, ready: frac >= 1, stage: cropStage(frac), left: Math.max(0, Math.ceil((growMs - elapsed) / (plot.wateredAt ? mult : 1) / 1000)) };
}
function animalProgress(a, now) {
  if (!a.fedAt) return { fed: false, frac: 0, ready: false, left: 0 };
  const ms = ANIMALS[a.type].produce * 1000;
  const frac = Math.min(1, (now - a.fedAt) / ms);
  return { fed: true, frac, ready: frac >= 1, left: Math.max(0, Math.ceil((ms - (now - a.fedAt)) / 1000)) };
}
function gainXp(n) {
  if (n <= 0) return;
  S.xp += n;
  let leveled = false;
  while (S.xp >= xpToNext(S.level)) {
    S.xp -= xpToNext(S.level);
    S.level++;
    S.coins += 25;
    leveled = true;
  }
  if (leveled) {
    SFX.levelup(); haptic('success');
    const root = $('levelup-root');
    root.innerHTML = '<div class="levelup-card"><div class="big">⭐ Уровень ' + S.level + '!</div>' +
      '<div class="small">' + (UNLOCK_TEXT[S.level] || 'Так держать!') + '<br>Бонус: +25 🪙</div></div>';
    root.classList.add('show');
    setTimeout(() => root.classList.remove('show'), 2600);
    renderFarm(); renderAnimals(); renderQuests();
  }
  updateHud();
}
const questProgressValue = track => track.direct ? S.level : (S.counters[track.key] || 0);

function tapPlot(i) {
  if (i >= plotsUnlocked(S.level)) {
    SFX.error(); haptic('warning');
    toast('🔒 Грядка откроется на уровне ' + Math.ceil((i - 3) / 2));
    return;
  }
  const plot = S.plots[i];
  if (!plot) { openSeedPicker(i); return; }
  const p = cropProgress(plot, Date.now());
  if (p.ready) {
    if (barnUsed() >= barnCap()) { SFX.error(); haptic('warning'); toast('📦 Амбар полон! Продай что-нибудь или улучши амбар'); return; }
    const def = CROPS[plot.crop];
    S.barn[plot.crop] = (S.barn[plot.crop] || 0) + 1;
    S.counters.harvest++;
    bumpChallenge('harvest', 1);
    S.plots[i] = null;
    gainXp(def.xp);
    SFX.harvest(); haptic('medium');
    toast(def.emoji + ' +1 ' + def.name + ' в амбар · +' + def.xp + ' опыта');
    save(); renderPlot(i); renderQuests();
  } else if (!plot.wateredAt) {
    if (!useWater()) return;
    plot.wateredAt = Date.now();
    S.counters.water++;
    bumpChallenge('water', 1);
    gainXp(1);
    SFX.water(); haptic('light');
    toast('💧 Полито! Растёт в ' + waterMult() + ' раза быстрее · осталось воды: ' + S.water.n);
    save(); renderPlot(i); renderQuests();
  } else {
    toast('⏳ ' + CROPS[plot.crop].name + ': ещё ' + fmtTime(p.left));
  }
}
function plantSeed(i, cropKey) {
  const def = CROPS[cropKey];
  if (S.level < def.unlock) { SFX.error(); toast('🔒 Откроется на уровне ' + def.unlock); return; }
  if (S.coins < def.seed) { SFX.error(); haptic('warning'); toast('Не хватает монет! Продай урожай в амбаре 📦'); return; }
  S.coins -= def.seed;
  S.plots[i] = { crop: cropKey, plantedAt: Date.now(), wateredAt: null };
  SFX.plant(); haptic('light');
  closeModal(); save(); renderPlot(i); updateHud();
}
function feedAnimal(idx) {
  const a = S.animals[idx]; if (!a || a.fedAt) return;
  const def = ANIMALS[a.type];
  if (S.coins < def.feed) { SFX.error(); haptic('warning'); toast('Не хватает монет на корм 🪙'); return; }
  S.coins -= def.feed;
  a.fedAt = Date.now();
  bumpChallenge('feed', 1);
  SFX.animal(a.type); haptic('light');
  toast(def.emoji + ' Ням! Продукт будет через ' + fmtTime(def.produce));
  save(); renderAnimals(); updateHud();
}
function collectAnimal(idx) {
  const a = S.animals[idx]; if (!a || !a.fedAt) return;
  const def = ANIMALS[a.type];
  const p = animalProgress(a, Date.now());
  if (!p.ready) { toast('⏳ Ещё ' + fmtTime(p.left)); return; }
  if (barnUsed() >= barnCap()) { SFX.error(); haptic('warning'); toast('📦 Амбар полон! Продай или улучши'); return; }
  S.barn[def.item] = (S.barn[def.item] || 0) + 1;
  S.counters[def.item] = (S.counters[def.item] || 0) + 1;
  a.fedAt = null;
  gainXp(def.xp);
  SFX.animal(a.type); haptic('medium');
  toast(ITEMS[def.item].emoji + ' +1 ' + ITEMS[def.item].name + ' · +' + def.xp + ' опыта');
  save(); renderAnimals(); renderQuests();
}
function buyAnimal(type) {
  const def = ANIMALS[type];
  if (S.level < def.unlock) { SFX.error(); toast('🔒 Откроется на уровне ' + def.unlock); return; }
  if (S.animals.length >= pastureMax()) { SFX.error(); toast('Пастбище заполнено (' + pastureMax() + ' мест)'); return; }
  if (S.coins < def.cost) { SFX.error(); haptic('warning'); toast('Не хватает монет 🪙'); return; }
  S.coins -= def.cost;
  S.animals.push({ type, fedAt: null });
  S.counters.animalsBought++;
  bumpChallenge('animals', 1);
  SFX.animal(type); haptic('success');
  toast(def.emoji + ' ' + def.name + ' теперь живёт на ферме!');
  closeModal(); save(); renderAnimals(); renderQuests(); updateHud();
}
function askSellAnimal(idx) {
  const a = S.animals[idx]; if (!a) return;
  const def = ANIMALS[a.type];
  const refund = Math.floor(def.cost / 2);
  SFX.click();
  openModal('<h3>💸 Продать животное?</h3>' +
    '<div class="shop-item">' + spriteHTML(def.sprite) +
    '<div class="si-info"><div class="si-name">' + def.emoji + ' ' + def.name + '</div>' +
    '<div class="si-meta">Покупка стоила ' + def.cost + ' 🪙 · вернётся только ' + refund + ' 🪙 (в минус!)</div></div></div>' +
    '<div class="row-btns"><button class="btn plain" data-action="close-modal">Оставить</button>' +
    '<button class="btn red" data-action="sell-animal-yes" data-idx="' + idx + '">Продать за ' + refund + ' 🪙</button></div>');
  paintSprites($('modal-root'));
}
function sellAnimal(idx) {
  const a = S.animals[idx]; if (!a) return;
  const def = ANIMALS[a.type];
  const refund = Math.floor(def.cost / 2);
  S.animals.splice(idx, 1);
  S.coins += refund;
  SFX.coin(); haptic('medium');
  toast(def.emoji + ' ' + def.name + ' продана: +' + refund + ' 🪙');
  closeModal(); save(); renderAnimals(); updateHud();
}
function sellItem(key, all) {
  const have = S.barn[key] || 0;
  if (!have) return;
  const n = all ? have : 1;
  const sum = sellPrice(key) * n;
  S.barn[key] -= n;
  if (S.barn[key] < 0) S.barn[key] = 0;
  S.coins += sum;
  S.counters.earned += sum;
  bumpChallenge('earn', sum);
  gainXp(Math.max(1, Math.floor(n)));
  SFX.coin(); haptic('light');
  toast('+' + sum + ' 🪙');
  save(); updateHud(); renderQuests(); openBarn();
}
function sellAll() {
  let sum = 0, count = 0;
  for (const k of Object.keys(S.barn)) {
    const n = S.barn[k] || 0;
    if (n > 0) { sum += sellPrice(k) * n; count += n; S.barn[k] = 0; }
  }
  if (!count) { toast('Амбар пуст 📦'); return; }
  S.coins += sum;
  S.counters.earned += sum;
  bumpChallenge('earn', sum);
  gainXp(count);
  SFX.coin(); haptic('success');
  toast('Продано всё: +' + sum + ' 🪙');
  save(); updateHud(); renderQuests(); openBarn();
}
function buyUpgrade(key) {
  const u = UPGRADES[key];
  const lvl = S.upgrades[key] || 0;
  if (lvl >= u.max) { toast('Максимальный уровень!'); return; }
  const cost = upgradeCost(key, lvl);
  if (S.coins < cost) { SFX.error(); haptic('warning'); toast('Не хватает монет 🪙'); return; }
  S.coins -= cost;
  S.upgrades[key] = lvl + 1;
  SFX.levelup(); haptic('success');
  toast(u.emoji + ' ' + u.name + ' улучшено до ур. ' + (lvl + 1) + '!');
  save(); updateHud(); renderFarm(); openShop();
}
function claimQuest(key) {
  const track = QUEST_TRACKS.find(t => t.key === key);
  const tier = S.questTiers[key] || 0;
  const target = questTarget(track, tier);
  if (questProgressValue(track) < target) return;
  const r = questReward(track, tier);
  S.questTiers[key] = tier + 1;
  S.coins += r.coins;
  S.counters.earned += r.coins;
  gainXp(r.xp);
  SFX.coin(); haptic('success');
  toast('📋 Задание выполнено! +' + r.coins + ' 🪙' + (r.xp ? ' +' + r.xp + ' опыта' : ''));
  save(); updateHud(); renderQuests();
}

function dailyReady() {
  return Date.now() - (S.lastDaily || 0) >= DAILY_MS;
}
function dailyReward() {
  return { coins: 50 + S.level * 10, xp: 10 + S.level * 2 };
}
function openDaily() {
  SFX.click();
  const r = dailyReward();
  let html = '<h3>🎁 Бонус дня</h3>';
  if (dailyReady()) {
    html += '<div class="shop-item"><div class="upg-ico">🎁</div>' +
      '<div class="si-info"><div class="si-name">Ежедневный подарок</div>' +
      '<div class="si-meta">+' + r.coins + ' 🪙 · +' + r.xp + ' опыта</div></div>' +
      '<button class="btn small green" data-action="claim-daily">Забрать</button></div>';
  } else {
    const left = DAILY_MS - (Date.now() - S.lastDaily);
    html += '<div class="shop-item"><div class="upg-ico">⏳</div>' +
      '<div class="si-info"><div class="si-name">Следующий бонус через</div>' +
      '<div class="si-meta">' + fmtTime(Math.ceil(left / 1000)) + '</div></div></div>';
  }
  html += '<div class="hint">Бонус обновляется каждые 12 часов. Не пропусти!</div>';
  openModal(html);
}
function claimDaily() {
  if (!dailyReady()) { SFX.error(); toast('⏳ Бонус ещё не готов'); return; }
  const r = dailyReward();
  S.lastDaily = Date.now();
  S.coins += r.coins;
  S.counters.earned += r.coins;
  gainXp(r.xp);
  SFX.coin(); haptic('success');
  toast('🎁 +' + r.coins + ' 🪙 · +' + r.xp + ' опыта');
  save(); updateHud();
  openDaily();
}

function openAchievements() {
  SFX.click();
  let html = '<h3>🏅 Достижения</h3><div class="hint">Выполняй задачи — получай монеты!</div>';
  let done = 0;
  ACHIEVEMENTS.forEach(a => {
    const completed = a.check();
    const claimed = !!S.achievementsClaimed[a.id];
    if (completed) done++;
    html += '<div class="quest' + (completed ? ' done' : '') + '"' + (claimed ? ' style="opacity:.5"' : '') + '>' +
      '<div class="qinfo"><div class="qname">' + a.emoji + ' ' + a.name + '</div>' +
      '<div class="qmeta">' + a.desc + ' · награда: ' + a.reward + ' 🪙' + (claimed ? ' · ✅ получено' : '') + '</div></div>' +
      (completed && !claimed ? '<button class="btn small green" data-action="claim-achievement" data-id="' + a.id + '">Забрать</button>' : '') +
      '</div>';
  });
  html += '<div class="hint" style="text-align:center;margin-top:8px">Открыто: ' + done + '/' + ACHIEVEMENTS.length + '</div>';
  openModal(html);
}
function claimAchievement(id) {
  const a = ACHIEVEMENTS.find(x => x.id === id);
  if (!a || S.achievementsClaimed[id] || !a.check()) return;
  S.achievementsClaimed[id] = Date.now();
  S.coins += a.reward;
  S.counters.earned += a.reward;
  bumpChallenge('earn', a.reward);
  SFX.coin(); haptic('success');
  toast(a.emoji + ' ' + a.name + ': +' + a.reward + ' 🪙');
  save(); updateHud();
  openAchievements();
}

function openGifts() {
  SFX.click();
  let html = '<h3>🎁 Подарки друзьям</h3>' +
    '<div class="hint">Подари другу 10 🪙. Раз в 30 минут на каждого.</div>';
  const list = friendsCache || [];
  if (!list.length) {
    html += '<div class="hint">Сначала загляни во вкладку «Друзья» и нажми «Обновить».</div>';
  } else {
    list.forEach(f => {
      if (f.me) return;
      const lastSent = S.giftsSent[f.id] || 0;
      const canSend = Date.now() - lastSent >= GIFT_CD_MS;
      const cdLeft = canSend ? 0 : Math.ceil((GIFT_CD_MS - (Date.now() - lastSent)) / 1000);
      html += '<div class="shop-item">' +
        '<div class="upg-ico">👤</div>' +
        '<div class="si-info"><div class="si-name">' + escapeHtml(f.name) + '</div>' +
        '<div class="si-meta">ур. ' + f.level + (canSend ? '' : ' · можно через ' + fmtTime(cdLeft)) + '</div></div>' +
        (canSend
          ? '<button class="btn small" data-action="send-gift" data-id="' + f.id + '"' + (S.coins < GIFT_COST ? ' disabled' : '') + '>' + GIFT_COST + ' 🪙</button>'
          : '<span class="upg-max">⏳</span>') +
      '</div>';
    });
  }
  openModal(html);
}
function sendGift(friendId) {
  const lastSent = S.giftsSent[friendId] || 0;
  if (Date.now() - lastSent < GIFT_CD_MS) { SFX.error(); return; }
  if (S.coins < GIFT_COST) { SFX.error(); haptic('warning'); toast('Не хватает монет! Нужно ' + GIFT_COST + ' 🪙'); return; }
  S.coins -= GIFT_COST;
  S.giftsSent[friendId] = Date.now();
  SFX.coin(); haptic('success');
  toast('🎁 Подарок отправлен!');
  save(); updateHud();
  openGifts();
}

function updateHud() {
  regenWater();
  const coinsEl = $('hud-coins'); if (coinsEl) coinsEl.textContent = S.coins;
  const levelEl = $('hud-level'); if (levelEl) levelEl.textContent = 'ур. ' + S.level;
  const nameEl = $('hud-name'); if (nameEl) nameEl.textContent = S.name;
  const xpEl = $('hud-xp'); if (xpEl) xpEl.style.width = Math.min(100, Math.round(100 * S.xp / xpToNext(S.level))) + '%';
  const muteEl = $('mute-btn'); if (muteEl) muteEl.textContent = S.muted ? '🔇' : '🔊';
  const musicEl = $('music-btn'); if (musicEl) musicEl.classList.toggle('off', !S.music);
  const wEl = $('hud-water');
  if (wEl) {
    wEl.textContent = '💧 ' + S.water.n + '/' + WATER_MAX;
    wEl.title = S.water.n < WATER_MAX ? '+1 через ' + fmtTime(Math.ceil(waterLeftMs() / 1000)) : 'Полный запас';
  }
  const pc = $('pasture-count'); if (pc) pc.textContent = S.animals.length + '/' + pastureMax();
  const db = $('daily-btn'); if (db) db.classList.toggle('ready', dailyReady());
}
const plotSig = [];
function renderPlot(i) {
  const el = $('plot-' + i); if (!el) return;
  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  canvas.dataset.painted = '';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const unlocked = i < plotsUnlocked(S.level);
  const plot = S.plots[i];
  el.classList.toggle('locked', !unlocked);
  let sig, badge = '', bar = '', lvlReq = '';
  if (!unlocked) {
    sig = 'locked';
    FarmSprites.drawSoil(ctx, 0, 0, 1, false);
    FarmSprites.drawSprite(ctx, 'lock', 0, 0, 4);
    lvlReq = '<div class="lvl-req">ур. ' + Math.ceil((i - 3) / 2) + '</div>';
  } else if (!plot) {
    sig = 'empty';
    FarmSprites.drawSoil(ctx, 0, 0, 1, false);
    badge = '<div class="badge">＋</div>';
  } else {
    const p = cropProgress(plot, Date.now());
    sig = plot.crop + ':' + p.stage + ':' + (plot.wateredAt ? 'w' : 'd') + ':' + (p.ready ? 'r' : 'g');
    FarmSprites.drawSoil(ctx, 0, 0, 1, !!plot.wateredAt);
    FarmSprites.drawSprite(ctx, cropSprite(plot.crop, p.stage, p.ready), 0, 0, 4);
    if (p.ready) badge = '<div class="badge">❗</div>';
    else if (plot.wateredAt) badge = '<div class="badge">💧</div>';
    bar = '<div class="bar"><i id="plotbar-' + i + '" style="width:' + Math.round(p.frac * 100) + '%"></i></div>';
    el.classList.toggle('ready', p.ready);
  }
  if (!plot || !unlocked) el.classList.remove('ready');
  el.querySelectorAll('.badge,.bar,.lvl-req').forEach(n => n.remove());
  el.insertAdjacentHTML('beforeend', badge + bar + lvlReq);
  plotSig[i] = sig;
}
function renderFarm() {
  const grid = $('plot-grid');
  if (!grid.children.length) {
    let html = '';
    for (let i = 0; i < TOTAL_PLOTS; i++) {
      html += '<div class="plot" id="plot-' + i + '" data-action="plot" data-idx="' + i + '"><canvas width="64" height="64"></canvas></div>';
    }
    grid.innerHTML = html;
  }
  for (let i = 0; i < TOTAL_PLOTS; i++) renderPlot(i);
}
const animalSig = [];
function renderAnimals() {
  const list = $('animal-list');
  let html = '';
  S.animals.forEach((a, idx) => {
    const def = ANIMALS[a.type];
    const p = animalProgress(a, Date.now());
    animalSig[idx] = a.type + ':' + (p.ready ? 'r' : p.fed ? 'f' : 'h');
    let state, action;
    if (!p.fed) { state = 'Проголодалась! Покорми за ' + def.feed + ' 🪙'; action = '<button class="btn small" data-action="feed" data-idx="' + idx + '">🌾 Кормить</button>'; }
    else if (p.ready) { state = ITEMS[def.item].emoji + ' Готово! Собирай скорее'; action = '<button class="btn small green" data-action="collect" data-idx="' + idx + '">Собрать</button>'; }
    else { state = 'Готовит продукт… ' + fmtTime(p.left); action = ''; }
    html += '<div class="animal-card" id="animal-' + idx + '">' + spriteHTML(def.sprite) +
      '<div class="info"><div class="aname">' + def.emoji + ' ' + def.name +
      ' <button class="sell-x" data-action="sell-animal" data-idx="' + idx + '" title="Продать (в минус)">💸</button></div>' +
      '<div class="astate" id="astate-' + idx + '">' + state + '</div>' +
      '<div class="bar"><i id="abar-' + idx + '" style="width:' + Math.round(p.frac * 100) + '%"></i></div></div>' + action + '</div>';
  });
  for (let k = S.animals.length; k < pastureMax(); k++) {
    html += '<div class="empty-slot" data-action="open-shop">＋ Свободное место — купи животное в магазине</div>';
  }
  list.innerHTML = html;
  paintSprites(list);
  updateHud();
}
function renderQuests() {
  const list = $('quest-list');
  let html = '';
  const ch = challengeInfo();
  const chDone = ch.c.done;
  const chClaimed = ch.c.claimed;
  html += '<div class="quest challenge' + (chDone ? ' done' : '') + (chClaimed ? ' done' : '') + '">' +
    '<div class="qinfo"><div class="qname">' + (chDone ? '✅ ' : '') + '⚡ ' + ch.def.name + '</div>' +
    '<div class="qmeta">' + ch.val + '/' + ch.def.target + ' · награда: ' + ch.def.coins + ' 🪙 +' + ch.def.xp + ' опыта' +
    (chClaimed ? ' · ✅ получено' : '') + '</div>' +
    '<div class="bar"><i style="width:' + Math.min(100, Math.round(100 * ch.val / ch.def.target)) + '%"></i></div></div>' +
    (chDone && !chClaimed ? '<button class="btn small green" data-action="claim-challenge">Забрать</button>' : '') +
    '</div>';
  QUEST_TRACKS.forEach(track => {
    const tier = S.questTiers[track.key] || 0;
    const target = questTarget(track, tier);
    const val = questProgressValue(track);
    const done = val >= target;
    const r = questReward(track, tier);
    const shown = Math.min(val, target);
    html += '<div class="quest' + (done ? ' done' : '') + '">' +
      '<div class="qinfo"><div class="qname">' + (done ? '✅ ' : '') + track.name + ' ×' + target + '</div>' +
      '<div class="qmeta">' + shown + '/' + target + ' ' + track.unit +
      ' · награда: ' + r.coins + ' 🪙' + (r.xp ? ' + ' + r.xp + ' опыта' : '') + '</div>' +
      '<div class="bar"><i style="width:' + Math.min(100, Math.round(100 * val / target)) + '%"></i></div></div>' +
      (done ? '<button class="btn small green" data-action="claim" data-key="' + track.key + '">Забрать</button>' : '') +
      '</div>';
  });
  list.innerHTML = html;
}
function claimChallenge() {
  const ch = challengeInfo();
  if (!ch.c.done || ch.c.claimed) return;
  ch.c.claimed = true;
  S.coins += ch.def.coins;
  S.counters.earned += ch.def.coins;
  gainXp(ch.def.xp);
  SFX.coin(); haptic('success');
  toast('⚡ Временное задание! +' + ch.def.coins + ' 🪙 +' + ch.def.xp + ' опыта');
  save(); updateHud(); renderQuests();
}

let friendsCache = null, friendsOffline = false;
async function renderFriends(force) {
  const list = $('friend-list');
  if (!friendsCache || force) {
    list.innerHTML = '<div class="hint">Загрузка… (если сервер спит — до минуты)</div>';
    try {
      const data = await wakeFetch('/api/leaderboard', { headers: apiHeaders() });
      friendsCache = data.leaderboard; friendsOffline = false;
    } catch (e) {
      friendsOffline = true;
      let myTotalXp = S.xp;
      for (let l = 1; l < S.level; l++) myTotalXp += 50 * l;
      const me = { id: 'me', name: S.name + ' (вы)', level: S.level, xp: myTotalXp, coins: S.coins, me: true };
      friendsCache = DEMO_FARMERS.concat([me]).sort((a, b) => b.xp - a.xp).map(f => Object.assign({}, f, { me: f.id === 'me' }));
    }
  }
  $('friends-note').textContent = friendsOffline ? 'Не удалось связаться с сервером. Нажми «Обновить» ещё раз!' : '';
  const medals = ['🥇', '🥈', '🥉'];
  let html = '';
  friendsCache.forEach((f, i) => {
    html += '<div class="friend-row' + (f.me ? ' me' : '') + '">' +
      '<div class="rank">' + (medals[i] || (i + 1)) + '</div>' +
      '<div class="finfo"><div class="fname">' + escapeHtml(f.name) + '</div>' +
      '<div class="fmeta">ур. ' + f.level + ' · ' + f.coins + ' 🪙 · ' + f.xp + ' опыта</div></div>' +
      (f.me ? '' : '<button class="btn small blue" data-action="visit" data-id="' + f.id + '">В гости</button>') +
      '</div>';
  });
  list.innerHTML = html;
}
async function visitFarm(id) {
  SFX.click();
  let farm;
  try {
    farm = await wakeFetch('/api/farm/' + encodeURIComponent(id), { headers: apiHeaders() });
  } catch (e) {
    farm = demoFarm(id);
  }
  let html = '<h3>🏡 Ферма: ' + escapeHtml(farm.name) + '</h3>' +
    '<div class="hint">ур. ' + farm.level + (farm.demo ? ' · демо-ферма (офлайн)' : ' · нажми на грядку с 💧 — поможешь другу и получишь +5 🪙') + '</div>' +
    '<div class="visit-grid">';
  farm.plots.forEach((p, i) => {
    const unlocked = i < plotsUnlocked(farm.level);
    const spriteName = !unlocked ? 'lock' : p ? cropSprite(p.crop, p.stage, p.ready) : 'none';
    const inner = '<canvas width="64" height="64" data-sprite="' + spriteName +
      '" data-soil="' + (p && p.watered ? 'wet' : 'dry') + '"></canvas>';
    const canHelp = p && p.growing && !p.watered && !farm.demo;
    html += '<div class="plot' + (!unlocked ? ' locked' : '') + (canHelp ? ' helpable' : '') + '"' +
      (canHelp ? ' data-action="help" data-id="' + farm.id + '" data-idx="' + i + '"' : '') + '>' + inner +
      (p && p.ready ? '<div class="badge">❗</div>' : '') +
      (canHelp ? '<div class="badge">💧</div>' : '') +
      '</div>';
  });
  html += '</div>';
  if (farm.animals && farm.animals.length) {
    html += '<div class="hint" style="margin-top:8px">Погладь животное 🐾</div><div class="visit-animals">' +
      farm.animals.map((t, i) => '<div class="pet-animal" data-action="pet" data-id="' + farm.id + '" data-idx="' + i + '">' +
        spriteHTML(ANIMALS[t] ? ANIMALS[t].sprite : 'chicken') + '</div>').join('') + '</div>';
  }
  openModal(html);
  paintSprites($('modal-root'));
}
async function helpWater(id, idx) {
  if (!useWater()) return;
  try {
    const r = await apiFetch('/api/help', { method: 'POST', headers: apiHeaders(), body: JSON.stringify({ targetId: id, plotIndex: idx }) }, 20000);
    if (r.ok) {
      S.coins += r.reward || 5;
      S.counters.water++;
      bumpChallenge('water', 1);
      SFX.water(); haptic('success');
      toast('💧 Спасибо за помощь! +' + (r.reward || 5) + ' 🪙');
      save(); updateHud(); renderQuests();
      visitFarm(id);
    } else {
      S.water.n = Math.min(WATER_MAX, S.water.n + 1); updateHud();
      toast(r.error || 'Эту грядку уже полили 💧');
    }
  } catch (e) {
    S.water.n = Math.min(WATER_MAX, S.water.n + 1); updateHud();
    toast('Нужно подключение к серверу 🌐');
  }
}
const PET_MESSAGES = {
  chicken: '🐔 Курица довольно кудахчет!',
  cow: '🐄 Корова ласково мычит',
  sheep: '🐑 Овца радуется вниманию',
  pig: '🐷 Свинья хрюкает от удовольствия',
  rabbit: '🐰 Кролик смешно дёргает носом',
  goat: '🐐 Коза игриво бодается'
};
async function petAnimal(id, idx) {
  try {
    const r = await apiFetch('/api/pet', { method: 'POST', headers: apiHeaders(), body: JSON.stringify({ targetId: id, animalIndex: idx }) }, 20000);
    if (r.result === 'followed') {
      if (S.animals.length >= pastureMax()) {
        toast('🏡 Пастбище уже заполнено — животное не осталось');
        return;
      }
      S.animals.push({ type: r.type, fedAt: null });
      SFX.animal(r.type); haptic('success');
      toast(ANIMALS[r.type].emoji + ' ' + ANIMALS[r.type].name + ' увязалась за тобой и осталась на ферме!', 3000);
      save(); renderAnimals(); updateHud();
      visitFarm(id);
    } else if (r.result === 'full') {
      SFX.error(); toast('🏡 На пастбище нет свободных мест');
    } else if (r.result === 'cooldown') {
      toast('🐾 Животное гуляет — погладь попозже');
    } else if (r.result === 'happy') {
      SFX.animal(r.type || 'chicken'); haptic('light');
      toast(PET_MESSAGES[r.type] || '🐾 Довольное животное!');
    } else {
      toast(r.error || 'Не получилось');
    }
  } catch (e) { toast('Нужно подключение к серверу 🌐'); }
}

function openSeedPicker(plotIdx) {
  SFX.click();
  let html = '<h3>🌱 Что посадим?</h3>';
  for (const key of Object.keys(CROPS)) {
    const c = CROPS[key];
    const locked = S.level < c.unlock;
    const poor = S.coins < c.seed;
    const growSec = Math.round(c.grow * (1 - 0.08 * (S.upgrades.fert || 0)));
    html += '<div class="shop-item' + (locked ? ' locked' : '') + '">' + spriteHTML(c.sprite) +
      '<div class="si-info"><div class="si-name">' + c.emoji + ' ' + c.name + '</div>' +
      '<div class="si-meta">⏱ ' + fmtTime(growSec) + ' · продажа ' + sellPrice(key) + ' 🪙 · +' + c.xp + ' опыта' +
      (locked ? '<br>🔒 уровень ' + c.unlock : '') + '</div></div>' +
      '<button class="btn small" data-action="seed" data-crop="' + key + '" data-idx="' + plotIdx + '"' +
      (locked || poor ? ' disabled' : '') + '>' + c.seed + ' 🪙</button></div>';
  }
  html += '<div class="hint">💧 Полив ускоряет рост в ' + waterMult() + ' раза. Запас воды: ' + S.water.n + '/' + WATER_MAX + ' (+1 каждые 15 мин)</div>';
  openModal(html);
  paintSprites($('modal-root'));
}
function openShop() {
  SFX.click();
  let html = '<h3>🛒 Магазин</h3><div class="section-title">⬆️ Улучшения</div>';
  for (const key of Object.keys(UPGRADES)) {
    const u = UPGRADES[key];
    const lvl = S.upgrades[key] || 0;
    const maxed = lvl >= u.max;
    const cost = upgradeCost(key, lvl);
    html += '<div class="shop-item"><div class="upg-ico">' + u.emoji + '</div>' +
      '<div class="si-info"><div class="si-name">' + u.name + ' <span class="upg-lvl">' + lvl + '/' + u.max + '</span></div>' +
      '<div class="si-meta">' + (maxed ? u.desc(lvl) + ' · максимум!' : u.desc(lvl) + ' → ' + u.next(lvl)) + '</div></div>' +
      (maxed ? '<span class="upg-max">MAX</span>' :
        '<button class="btn small" data-action="buy-upgrade" data-key="' + key + '"' + (S.coins < cost ? ' disabled' : '') + '>' + cost + ' 🪙</button>') +
      '</div>';
  }
  html += '<div class="section-title">🐾 Животные</div>';
  for (const key of Object.keys(ANIMALS)) {
    const a = ANIMALS[key];
    const locked = S.level < a.unlock;
    const item = ITEMS[a.item];
    html += '<div class="shop-item' + (locked ? ' locked' : '') + '">' + spriteHTML(a.sprite) +
      '<div class="si-info"><div class="si-name">' + a.emoji + ' ' + a.name + '</div>' +
      '<div class="si-meta">корм ' + a.feed + ' 🪙 → ' + item.emoji + ' ' + item.name.toLowerCase() + ' за ' + fmtTime(a.produce) +
      ' (продажа ' + sellPrice(a.item) + ' 🪙)' + (locked ? '<br>🔒 уровень ' + a.unlock : '') + '</div></div>' +
      '<button class="btn small" data-action="buy-animal" data-type="' + key + '"' +
      (locked || S.coins < a.cost || S.animals.length >= pastureMax() ? ' disabled' : '') + '>' + a.cost + ' 🪙</button></div>';
  }
  html += '<div class="section-title">🌱 Семена</div><div class="hint">Семена покупаются при посадке — просто нажми на пустую грядку!</div>';
  for (const key of Object.keys(CROPS)) {
    const c = CROPS[key];
    const locked = S.level < c.unlock;
    html += '<div class="shop-item' + (locked ? ' locked' : '') + '">' + spriteHTML(c.sprite) +
      '<div class="si-info"><div class="si-name">' + c.emoji + ' ' + c.name + '</div>' +
      '<div class="si-meta">семена ' + c.seed + ' 🪙 · ⏱ ' + fmtTime(c.grow) + ' · продажа ' + sellPrice(key) + ' 🪙' +
      (locked ? '<br>🔒 уровень ' + c.unlock : '') + '</div></div></div>';
  }
  openModal(html);
  paintSprites($('modal-root'));
}
function openBarn() {
  const used = barnUsed(), cap = barnCap();
  let html = '<h3>📦 Амбар</h3>' +
    '<div class="hint">Заполнено: ' + used + '/' + cap + '</div>' +
    '<div class="bar barn-bar"><i style="width:' + Math.min(100, Math.round(100 * used / cap)) + '%"></i></div>';
  let any = false, total = 0;
  for (const key of Object.keys(ITEMS)) {
    const n = S.barn[key] || 0;
    if (!n) continue;
    any = true;
    const it = ITEMS[key];
    const price = sellPrice(key);
    total += price * n;
    html += '<div class="shop-item">' + spriteHTML(it.sprite) +
      '<div class="si-info"><div class="si-name">' + it.emoji + ' ' + it.name + ' ×' + n + '</div>' +
      '<div class="si-meta">' + price + ' 🪙 за штуку' + (S.upgrades.market ? ' (рынок +' + (10 * S.upgrades.market) + '%)' : '') + '</div></div>' +
      '<button class="btn small plain" data-action="sell-one" data-key="' + key + '">−1</button>' +
      '<button class="btn small" data-action="sell-item" data-key="' + key + '">Все: ' + (price * n) + ' 🪙</button></div>';
  }
  if (!any) html += '<div class="hint">Пока пусто. Собери урожай с грядок и продукты от животных!</div>';
  else html += '<button class="btn green wide" data-action="sell-all">💰 Продать всё: +' + total + ' 🪙</button>';
  html += '<button class="btn plain wide" data-action="open-shop">⬆️ Улучшить амбар и рынок</button>';
  openModal(html);
  paintSprites($('modal-root'));
}

/* Панорама 192×48. Координаты и размеры заданы в пикселях рисунка.
   Неподвижные детали рисуем один раз на прозрачном слое. */
function startPanorama() {
  const canvas = $('panorama'), ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const land = document.createElement('canvas');
  land.width = W;
  land.height = H;
  const scene = land.getContext('2d');

  // Периоды в секундах. Скорости облаков указаны в пикселях в секунду.
  const timing = { rays: 5, smoke: 3.6, breeze: 4.8, flight: 12, flap: 0.72 };
  const clouds = [[39, 5, 1.7], [96, 10, 1.1], [174, 4, 1.7]];
  // Палитра от тени к свету. Цифры в рисунках задают номер оттенка с нуля.
  const roof = ['#572a29', '#882e30', '#b63432', '#da4835', '#f26742', '#ffac62'];
  const petals = ['#ff7552', '#ffde43', '#fff8d7'];
  const sky = ['#83c8ed', '#9eddf3', '#bfebf1', '#fff1c8'];
  const wood = ['#513024', '#7b482b', '#a76534', '#d5924a', '#ffce79'];
  const leaf = ['#294e3d', '#34704a', '#539348', '#85b943', '#b6d84e', '#e3e76a'];

  // Рисунки по строкам, точка оставляет фон прозрачным.
  function stamp(target, x, y, rows, colors) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] === '.') continue;
        target.fillStyle = colors[row[i]];
        target.fillRect(x + i, y + j, 1, 1);
      }
    });
  }
  function box(x, y, w, h, color) {
    scene.fillStyle = color;
    scene.fillRect(x, y, w, h);
  }
  function ridge(color, points) {
    // Каждая пара задаёт начало следующей ступеньки силуэта (x, y).
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i], y = points[i + 1];
      box(x, y, (points[i + 2] || W) - x, H - y, color);
    }
  }

  function meadow() {
    // Дальние холмы, перелески и светлая кромка поля.
    ridge('#95c9b5', [0, 20, 9, 19, 34, 22, 52, 23, 64, 22, 71, 20, 78, 19, 86, 18, 94, 19,
      100, 20, 106, 22, 114, 23, 145, 22, 164, 21, 174, 19, 182, 18, 188, 19]);
    ridge('#72b399', [0, 21, 15, 23, 38, 25, 50, 26, 73, 25, 86, 24, 93, 23, 102, 21,
      110, 20, 119, 19, 126, 20, 133, 22, 151, 25, 169, 24, 184, 22, 189, 21]);
    ridge('#accf69', [0, 25, 14, 26, 44, 28, 67, 27, 85, 26, 102, 25, 121, 24, 147, 28, 176, 26, 186, 25]);
    for (const [x, y] of [[0, 21], [5, 20], [10, 23], [52, 25], [57, 24], [62, 25],
      [97, 23], [101, 21], [105, 22], [113, 20], [119, 18], [124, 21], [172, 22], [178, 21], [188, 22]]) {
      box(x, y + 2, 6, 5, '#52977a');
      box(x + 1, y + 1, 4, 3, '#52977a');
      box(x + 2, y, 2, 2, '#71ac70');
      box(x, y + 2, 3, 1, '#71ac70');
    }
    ridge('#dce675', [0, 28, 43, 29, 65, 28, 95, 27, 113, 29, 159, 30, 180, 29]);
    ridge('#9dc94e', [0, 30, 64, 31, 87, 30, 100, 29, 114, 31, 152, 32, 176, 30]);
    // Два коротких рядка за оградой.
    for (const [x, y, count] of [[66, 29, 5], [59, 32, 7]]) {
      box(x, y, count * 6, 2, '#865031');
      box(x + 1, y, count * 6 - 2, 1, '#c78643');
      for (let i = 0; i < count; i++) {
        stamp(scene, x + 1 + i * 6, y - 2, ['...3', '32.2', '.21.', '..0.'], leaf);
      }
    }
    ridge('#83b842', [0, 34, 24, 36, 57, 37, 91, 36, 121, 35, 151, 37, 167, 36, 181, 34]);
    ridge('#a9ce4f', [0, 41, 12, 40, 35, 42, 62, 41, 82, 42, 104, 41, 120, 40, 164, 41, 180, 39]);
    ridge('#87ba40', [0, 44, 13, 45, 28, 46, 39, 45, 50, 46, 65, 44, 78, 45, 97, 46,
      108, 44, 120, 45, 151, 46, 170, 44, 184, 45]);
    for (const [x, y] of [[1, 38], [15, 43], [33, 45], [48, 44], [60, 46], [72, 42], [95, 44],
      [106, 47], [114, 42], [150, 44], [166, 46], [181, 42], [189, 44]]) {
      box(x, y, 4, 1, '#cadd5c');
      box(x + 5, y - 1, 2, 1, '#cadd5c');
      box(x + 2, y + 1, 1, 1, '#659940');
    }
    // Тропинка от порога.
    for (let i = 0; i < 7; i++) {
      const x = 132 - Math.floor(i * i / 3);
      box(x - 1, 41 + i, 9 + i * 2, 1, '#c4944c');
      box(x, 41 + i, 7 + i * 2, 1, '#f4d37e');
    }
    box(130, 44, 3, 1, '#e2af62');
    box(134, 46, 4, 1, '#ffe8a0');
    box(126, 47, 2, 1, '#e2af62');
  }

  function fence() {
    box(42, 40, 77, 1, '#6c9e39');
    for (const y of [34, 38]) {
      box(40, y, 79, 3, wood[1]);
      box(40, y, 79, 1, wood[4]);
      box(40, y + 1, 79, 1, wood[3]);
      for (let x = 43; x < 118; x += 14) {
        box(x + 3, y + 1, 3, 1, wood[2]);
        box(x + 9, y, 2, 1, wood[3]);
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = 42 + i * 14, y = 31 + (i % 3 === 1 ? 1 : 0);
      box(x, y, 4, 42-y, wood[0]);
      box(x, y + 1, 3, 40-y, wood[2]);
      box(x, y + 1, 1, 39-y, wood[4]);
      box(x, y, 3, 1, wood[3]);
      box(x + 1, y - 1, 2, 1, wood[1]);
      box(x + 1, 35, 1, 1, wood[0]);
      box(x + 1, 37+i%2, 1, 2, wood[1]);
      box(x + 2, 41, 4, 1, '#699738');
    }
  }

  function tree() {
    box(13, 40, 31, 2, '#629438');
    box(21, 41, 17, 2, '#629438');
    stamp(scene, 18, 24, [
      '00....0000......00', '030..03210....0020', '.030.03210...0320.',
      '..03003210..0320..', '...033321000320...', '....0433211220....',
      '.....04332210.....', '......032210......', '......032110......',
      '......042110......', '......043120......', '......032120......',
      '.....0432110......', '.....03211120.....', '....0432101200....',
      '...032310012210...', '..0022100..01100..'
    ], wood);
    const bough = [
      '.....00000.....',
      '...004444400...',
      '..04454544330..',
      '..05444333320..',
      '.0443333323320.',
      '043334332223320',
      '033343222123220',
      '023322233222110',
      '.0222232211110.',
      '.012112211210..',
      '..0011111100...',
      '....000000.....'
    ];
    // Нижние ветви в тени, верхушки на свету.
    const shade = [leaf[0], leaf[1], leaf[1], leaf[2], leaf[3], leaf[4]];
    for (const [x, y] of [[11, 18], [29, 17], [20, 19], [15, 12], [26, 11], [21, 8]]) {
      stamp(scene, x, y, bough, shade);
    }
    for (const [x, y] of [[12, 16], [28, 15], [17, 11], [23, 8], [21, 16]]) {
      stamp(scene, x, y, bough, leaf);
    }
  }

  function bush(x, y) {
    stamp(scene, x, y, [
      '......1111....', '....1144431...', '...144333321..', '..1433232221..',
      '.143222133321.', '13223222232221', '12221221222111', '.1111111111...'
    ], leaf);
  }

  function cottage() {
    const cream = '#fff0bd', plaster = '#ffdb91', shadow = '#cb8148';
    box(122, 40, 49, 2, '#588139');
    box(146, 42, 19, 1, '#699738');
    // Труба с кирпичным оголовком.
    stamp(scene, 156, 8, [
      '0000000', '0444330', '0111110', '.03220.', '.02210.', '.03320.', '.02110.', '.02210.', '.03210.', '.02210.'
    ], [wood[0], wood[1], '#a94e37', '#df7344', '#ffa259']);
    // Светлый фасад и стена под свесом.
    box(125, 23, 41, 18, wood[0]);
    box(126, 24, 39, 15, plaster);
    box(145, 24, 20, 4, shadow);
    box(145, 28, 20, 1, '#edac61');
    box(126, 39, 39, 1, wood[2]);
    for (const x of [126, 144, 163]) {
      box(x, 26, 2, 13, wood[1]);
      box(x, 28, 1, 11, wood[3]);
    }
    box(146, 34, 2, 1, '#efb366');
    box(161, 36, 2, 1, '#efb366');
    // Скаты. Каждый ряд черепицы сдвинут относительно предыдущего.
    for (let i = 0; i < 14; i++) {
      const x = 135 + i, y = 11 + i;
      box(x, y, 21, 1, roof[0]);
      box(x + 1, y, 19, 1, roof[i < 5 ? 4 : 3]);
      if (i % 3 === 1) box(x + 1, y, 19, 1, roof[i < 5 ? 3 : 2]);
      for (let j = 3 + (i % 6 < 3 ? 0 : 2); j < 19; j += 5) {
        box(x+j, y, 1, 1, roof[i % 3 === 1 ? 2 : 3]);
        if (i % 3 === 2) box(x+j + 1, y, 2, 1, roof[i < 6 ? 5 : 4]);
      }
    }
    box(135, 10, 21, 1, roof[0]);
    box(135, 11, 20, 1, roof[5]);
    box(146, 23, 23, 2, roof[1]);
    box(146, 25, 22, 1, roof[0]);
    for (let x = 148; x < 166; x += 4) box(x, 23, 2, 1, roof[2]);
    // Фронтон, тёмная кромка и солнечный блик вдоль левого ската.
    for (let i = 0; i <= 13; i++) {
      const x = 135 - i, y = 11 + i;
      box(x - 1, y, 2*i + 3, 1, roof[0]);
      box(x, y, 2*i + 1, 1, roof[3]);
      box(x, y, 1, 1, roof[5]);
      if (i >= 2) box(x + 1, y, 2*i - 1, 1, wood[0]);
      if (i >= 4) box(x + 2, y, 2*i - 3, 1, shadow);
      if (i >= 5) box(x + 4, y, 2*i - 7, 1, cream);
    }
    box(121, 25, 5, 1, wood[0]);
    box(145, 25, 5, 1, wood[0]);
    box(128, 25, 16, 14, cream);
    box(128, 25, 15, 1, wood[2]);
    box(128, 26, 15, 1, plaster);
    stamp(scene, 133, 19, ['.000.', '03110', '03120', '03120', '00000'], wood);
    // Деревянная дверь, ручка и каменные ступени.
    stamp(scene, 130, 28, [
      '.0000000000.', '014444443310', '013222222310', '013111111310',
      '013323232310', '013323232310', '013323232310', '013323254310',
      '013323232310', '013323232310', '013111111310', '010000000010',
      '066666666660', '077777777770'
    ], [...wood, '#ffec86', '#f8ce90', '#aa7353']);
    box(129, 42, 14, 1, wood[0]);
    box(130, 42, 12, 1, '#df9f65');
    // Окно с отражением неба, ставнями и выступающим подоконником.
    stamp(scene, 148, 29, [
      '..0000000000..', '11043344334011', '3104ab44ab4031', '2104bb44bb4021',
      '31044444444031', '2104bc44bc4021', '3104cc44cc4031', '11000000000011',
      '.044444444440.', '..1111111111..'
    ], {...wood, a:'#f3ffff', b:'#83d6e8', c:'#4088ab'});
  }

  meadow();
  for (const x of [-4, 5, 113, 161, 176, 184]) bush(x, x === 176 ? 29 : 31);
  fence();
  tree();
  cottage();
  bush(115, 34);
  bush(166, 33);
  for (const [x, y] of [[0, 36], [11, 37], [28, 38], [38, 39], [61, 39], [87, 40], [119, 37], [159, 37], [176, 36], [185, 35]]) {
    stamp(scene, x, y, ['.4...3..', '.34.32.3', '2.323.32', '.212222.', '..1111..'], leaf);
  }

  function sun(t) {
    ctx.fillStyle = '#ffdb69';
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4;
      const pulse = Math.sin(t * 2 * Math.PI / timing.rays + i * Math.PI / 2);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      ctx.fillRect(10 + Math.round(7.5 * dx), 9 + Math.round(7.5 * dy), 2, 2);
      ctx.globalAlpha = 0.55 + 0.4 * pulse;
      ctx.fillRect(10 + Math.round(9 * dx), 9 + Math.round(9 * dy), 2, 2);
      ctx.globalAlpha = 1;
    }
    stamp(ctx, 6, 5, [
      '...1111...', '.11222211.', '.12222221.', '1222222221', '1222222221',
      '1222222221', '1222222221', '.12222221.', '.01111110.', '...0000...'
    ], ['#ffac40', '#ffdb51', '#fff495']);
  }

  function drawSky(t) {
    for (const [i, y] of [0, 8, 15, 21].entries()) {
      ctx.fillStyle = sky[i];
      ctx.fillRect(0, y, W, H-y);
    }
    for (const [i, [start, y, speed]] of clouds.entries()) {
      const x = Math.round((start + 32 + t * speed) % (W + 32)) - 32;
      ctx.fillStyle = '#fff9e6';
      if (i === 2) {
        ctx.fillRect(x, y + 3, 17, 2);
        ctx.fillRect(x + 4, y + 1, 11, 2);
        ctx.fillRect(x + 8, y, 5, 1);
        ctx.fillStyle = '#dbf0ee';
        ctx.fillRect(x + 3, y + 5, 12, 1);
        continue;
      }
      ctx.fillRect(x, y + 3, 25, 2);
      ctx.fillRect(x + 3, y + 1, 16, 2);
      ctx.fillRect(x + 7, y - 1, 8, 2);
      if (i === 1) ctx.fillRect(x + 16, y, 5, 3);
      ctx.fillRect(x + 5, y, 12, 1);
      ctx.fillRect(x + 17, y + 2, 5, 1);
      ctx.fillRect(x + 28, y + 4, 3, 1);
      ctx.fillStyle = '#dbf0ee';
      ctx.fillRect(x + 2, y + 5, 22, 1);
      ctx.fillRect(x + 17, y + 4, 8, 1);
    }
    sun(t);
  }

  function smoke(t) {
    for (let i = 0; i < 3; i++) {
      const p = (t / timing.smoke + i / 3) % 1;
      const x = 158 + Math.round(4 * p + 10 * p * p);
      const y = 7 - Math.round(8 * p);
      const size = 2 + Math.round(4 * p);
      ctx.globalAlpha = Math.min(1, p * 10) * Math.max(0, 1 - 1.3 * p * p);
      ctx.fillStyle = '#758da1';
      ctx.fillRect(x, y - 1, size + 1, 2);
      ctx.fillStyle = '#fffcf0';
      ctx.fillRect(x - 1, y - 1, size + 1, 1);
      ctx.fillRect(x, y - 2, size - 1, 1);
      if (p > 0.3) ctx.fillRect(x - 1, y, size - 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  const flowers = [[4, 45, 0], [11, 47, 1], [35, 45, 2], [57, 46, 2], [81, 47, 0],
    [104, 45, 1], [109, 47, 1], [156, 46, 2], [178, 47, 0], [186, 44, 1]];
  function breeze(t) {
    const wind = t * 2 * Math.PI / timing.breeze;
    // Шевелятся лишь кончики веток, ствол и основание кроны остаются на месте.
    for (const [x, y] of [[11, 21], [16, 15], [29, 10], [39, 18], [36, 25]]) {
      const dx = Math.round(Math.sin(wind - x / 15));
      stamp(ctx, x + dx, y, ['43.', '.32'], leaf);
    }
    for (const [x, y, tint] of flowers) {
      const dx = Math.round(Math.sin(wind - x / 15));
      ctx.fillStyle = leaf[1];
      ctx.fillRect(x, y - 3, 1, 4);
      ctx.fillRect(x + 1, y - 2, 1, 1);
      ctx.fillStyle = leaf[2];
      ctx.fillRect(x - 2, y - 2, 2, 1);
      ctx.fillRect(x + dx, y - 4, 1, 2);
      ctx.fillStyle = ['#c03734', '#d28822', '#da6273'][tint];
      ctx.fillRect(x + dx-1, y - 5, 3, 2);
      ctx.fillStyle = petals[tint];
      ctx.fillRect(x + dx-1, y - 6, 1, 2);
      ctx.fillRect(x + dx+1, y - 6, 1, 2);
      ctx.fillStyle = '#fff4a8';
      ctx.fillRect(x + dx, y - 5, 1, 1);
    }
  }

  const wings = [
    ['00...00', '021.120', '0110110', '.10001.', '.01.10.'],
    ['.0...0.', '.21.12.', '.01010.', '..101..', '..0.0..'],
    ['..0.0..', '..1.1..', '..202..', '..101..', '..0.0..']
  ];
  function butterfly(t) {
    const phase = t * 2 * Math.PI / timing.flight;
    const x = 48 + Math.round(11 * Math.sin(phase));
    const y = 18 + Math.round(4 * Math.sin(phase * 2) + 2 * Math.cos(phase * 3));
    const flap = Math.round(1 - Math.cos(t * 2 * Math.PI / timing.flap));
    stamp(ctx, x - 3, y - 2, wings[flap], ['#301e31', '#fa4789', '#ffd0df']);
  }

  function draw() {
    const t = performance.now() / 1000;
    drawSky(t);
    smoke(t);
    ctx.drawImage(land, 0, 0);
    breeze(t);
    butterfly(t);
  }
  draw();
  setInterval(() => {
    if (!document.hidden) draw();
  }, 60);
}

function tick() {
  const now = Date.now();
  regenWater();
  rollChallenge();
  for (let i = 0; i < TOTAL_PLOTS; i++) {
    const plot = S.plots[i];
    const unlocked = i < plotsUnlocked(S.level);
    if (!unlocked) { if (plotSig[i] !== 'locked') renderPlot(i); continue; }
    if (!plot) { if (plotSig[i] !== 'empty') renderPlot(i); continue; }
    const p = cropProgress(plot, now);
    const sig = plot.crop + ':' + p.stage + ':' + (plot.wateredAt ? 'w' : 'd') + ':' + (p.ready ? 'r' : 'g');
    if (sig !== plotSig[i]) renderPlot(i);
    else { const bar = $('plotbar-' + i); if (bar) bar.style.width = Math.round(p.frac * 100) + '%'; }
  }
  let animalsChanged = false;
  S.animals.forEach((a, idx) => {
    const p = animalProgress(a, now);
    const sig = a.type + ':' + (p.ready ? 'r' : p.fed ? 'f' : 'h');
    if (sig !== animalSig[idx]) { animalsChanged = true; return; }
    const bar = $('abar-' + idx); if (bar) bar.style.width = Math.round(p.frac * 100) + '%';
    const st = $('astate-' + idx);
    if (st && p.fed && !p.ready) st.textContent = 'Готовит продукт… ' + fmtTime(p.left);
  });
  if (animalsChanged) renderAnimals();
  const wEl = $('hud-water');
  if (wEl) {
    wEl.textContent = '💧 ' + S.water.n + '/' + WATER_MAX;
    wEl.title = S.water.n < WATER_MAX ? '+1 через ' + fmtTime(Math.ceil(waterLeftMs() / 1000)) : 'Полный запас';
  }
  const db = $('daily-btn');
  if (db) db.classList.toggle('ready', dailyReady());
  if (dirty && Date.now() - lastSyncAt > 15000) syncToServer();
}
function renderAll() {
  updateHud(); renderFarm(); renderAnimals(); renderQuests();
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action;
  if (a === 'tab') {
    SFX.click();
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b === el));
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + el.dataset.tab));
    if (el.dataset.tab === 'friends') renderFriends();
    if (el.dataset.tab === 'quests') renderQuests();
  }
  else if (a === 'plot') tapPlot(+el.dataset.idx);
  else if (a === 'seed') plantSeed(+el.dataset.idx, el.dataset.crop);
  else if (a === 'feed') feedAnimal(+el.dataset.idx);
  else if (a === 'collect') collectAnimal(+el.dataset.idx);
  else if (a === 'buy-animal') buyAnimal(el.dataset.type);
  else if (a === 'sell-animal') askSellAnimal(+el.dataset.idx);
  else if (a === 'sell-animal-yes') sellAnimal(+el.dataset.idx);
  else if (a === 'buy-upgrade') buyUpgrade(el.dataset.key);
  else if (a === 'sell-item') sellItem(el.dataset.key, true);
  else if (a === 'sell-one') sellItem(el.dataset.key, false);
  else if (a === 'sell-all') sellAll();
  else if (a === 'claim') claimQuest(el.dataset.key);
  else if (a === 'claim-challenge') claimChallenge();
  else if (a === 'open-daily') openDaily();
  else if (a === 'claim-daily') claimDaily();
  else if (a === 'open-achievements') openAchievements();
  else if (a === 'claim-achievement') claimAchievement(el.dataset.id);
  else if (a === 'open-gifts') openGifts();
  else if (a === 'send-gift') sendGift(el.dataset.id);
  else if (a === 'open-shop') openShop();
  else if (a === 'open-barn') { SFX.click(); openBarn(); }
  else if (a === 'close-modal') { SFX.click(); closeModal(); }
  else if (a === 'visit') visitFarm(el.dataset.id);
  else if (a === 'help') { e.stopPropagation(); helpWater(el.dataset.id, +el.dataset.idx); }
  else if (a === 'pet') { e.stopPropagation(); petAnimal(el.dataset.id, +el.dataset.idx); }
  else if (a === 'refresh-friends') { SFX.click(); renderFriends(true); }
  else if (a === 'mute') {
    S.muted = !S.muted; save(); updateHud();
    if (S.muted) {
      Music.stop();
      if (audioCtx && audioCtx.state === 'running') audioCtx.suspend();
    } else {
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      SFX.click(); Music.start();
    }
    toast(S.muted ? '🔇 Звук выключен' : '🔊 Звук включён');
  }
  else if (a === 'music') {
    S.music = !S.music; save(); updateHud();
    if (S.music) { Music.start(); toast('🎵 Музыка включена'); }
    else { Music.stop(); toast('🎵 Музыка выключена'); }
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (dirty) syncToServer(); Music.stop(); }
  else Music.start();
});
document.addEventListener('pointerdown', function firstGesture() {
  document.removeEventListener('pointerdown', firstGesture);
  Music.start();
}, { once: true });

function init() {
  if (tg) {
    try {
      tg.ready(); tg.expand();
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      if (tg.setHeaderColor) tg.setHeaderColor('#f4e4c1');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#f4e4c1');
    } catch (e) {}
  }
  FarmSprites.drawSprite($('coin-icon').getContext('2d'), 'coin', 0, 0, 1);
  startPanorama();
  renderAll();
  setInterval(tick, 400);
  loadFromServer();
  if (!inTelegram) {
    setTimeout(() => toast('👋 Демо-режим: играй здесь или открой в Telegram!', 2600), 600);
  } else {
    setTimeout(() => toast('🌻 С возвращением на ферму, ' + S.name + '!'), 600);
  }
}
init();
