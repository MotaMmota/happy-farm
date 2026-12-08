/* «Весёлая ферма» — игровая логика. Работает в Telegram Mini App и в обычном браузере (демо). */
'use strict';

/* ================= КОНФИГ ================= */
const CROPS = {
  wheat:      { name: 'Пшеница',   emoji: '🌾', seed: 5,   grow: 20,  sell: 12,  xp: 3,  unlock: 1, sprite: 'wheat' },
  carrot:     { name: 'Морковь',   emoji: '🥕', seed: 12,  grow: 45,  sell: 30,  xp: 6,  unlock: 2, sprite: 'carrot' },
  tomato:     { name: 'Томат',     emoji: '🍅', seed: 25,  grow: 90,  sell: 65,  xp: 12, unlock: 3, sprite: 'tomato' },
  pumpkin:    { name: 'Тыква',     emoji: '🎃', seed: 60,  grow: 180, sell: 160, xp: 25, unlock: 5, sprite: 'pumpkin' },
  strawberry: { name: 'Клубника',  emoji: '🍓', seed: 120, grow: 300, sell: 330, xp: 45, unlock: 7, sprite: 'strawberry' }
};
const ANIMALS = {
  chicken: { name: 'Курица', emoji: '🐔', cost: 100, feed: 5,  produce: 60,  item: 'egg',  xp: 5,  unlock: 2, sprite: 'chicken' },
  cow:     { name: 'Корова', emoji: '🐄', cost: 300, feed: 15, produce: 120, item: 'milk', xp: 12, unlock: 4, sprite: 'cow' },
  sheep:   { name: 'Овца',   emoji: '🐑', cost: 500, feed: 20, produce: 180, item: 'wool', xp: 18, unlock: 6, sprite: 'sheep' }
};
const ITEMS = {
  wheat: { name: 'Пшеница', emoji: '🌾', sell: 12, sprite: 'wheat' },
  carrot: { name: 'Морковь', emoji: '🥕', sell: 30, sprite: 'carrot' },
  tomato: { name: 'Томаты', emoji: '🍅', sell: 65, sprite: 'tomato' },
  pumpkin: { name: 'Тыквы', emoji: '🎃', sell: 160, sprite: 'pumpkin' },
  strawberry: { name: 'Клубника', emoji: '🍓', sell: 330, sprite: 'strawberry' },
  egg:  { name: 'Яйца',   emoji: '🥚', sell: 20,  sprite: 'egg' },
  milk: { name: 'Молоко', emoji: '🥛', sell: 60,  sprite: 'milk' },
  wool: { name: 'Шерсть', emoji: '🧶', sell: 100, sprite: 'wool' }
};
const TOTAL_PLOTS = 16, PASTURE_MAX = 6;
const plotsUnlocked = lvl => Math.min(TOTAL_PLOTS, 4 + 2 * lvl);
const xpToNext = lvl => 50 * lvl;
const UNLOCK_TEXT = {
  2: '🥕 Морковь, 🐔 курицы и ещё 2 грядки!',
  3: '🍅 Томаты и ещё 2 грядки!',
  4: '🐄 Коровы и ещё 2 грядки!',
  5: '🎃 Тыквы и ещё 2 грядки!',
  6: '🐑 Овцы и всё поле — 16 грядок!',
  7: '🍓 Клубника — самая ценная ягода!'
};

/* Задания: накопительные цели, после последней — бесконечное масштабирование. */
const QUEST_TRACKS = [
  { key: 'harvest', name: 'Собери урожай', unit: 'шт.', targets: [5, 15, 45, 120], coins: 30, xp: 15 },
  { key: 'water',   name: 'Полей грядки',  unit: 'раз', targets: [5, 20, 60],      coins: 25, xp: 12 },
  { key: 'egg',     name: 'Собери яйца',   unit: 'шт.', targets: [3, 10, 30],      coins: 40, xp: 20 },
  { key: 'milk',    name: 'Надои молока',  unit: 'шт.', targets: [3, 10, 25],      coins: 60, xp: 30 },
  { key: 'wool',    name: 'Настриги шерсти', unit: 'шт.', targets: [2, 8, 20],     coins: 80, xp: 40 },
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

/* ================= TELEGRAM ================= */
const tg = (typeof window !== 'undefined' && window.Telegram && window.Telegram.WebApp) || null;
const tgUser = tg && tg.initDataUnsafe && tg.initDataUnsafe.user ? tg.initDataUnsafe.user : null;
const inTelegram = !!(tg && tg.initData);
function haptic(kind) {
  try {
    if (!tg || !tg.HapticFeedback) return;
    if (kind === 'success' || kind === 'error' || kind === 'warning') tg.HapticFeedback.notificationOccurred(kind);
    else tg.HapticFeedback.impactOccurred(kind || 'light');
  } catch (e) { /* noop */ }
}

/* ================= ХРАНИЛИЩЕ (безопасное) ================= */
const memStore = {};
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return memStore[k] || null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { memStore[k] = v; } }
};

/* ================= СОСТОЯНИЕ ================= */
function freshState() {
  const counters = { harvest: 0, water: 0, egg: 0, milk: 0, wool: 0, earned: 0, animalsBought: 0 };
  const questTiers = {};
  QUEST_TRACKS.forEach(t => { questTiers[t.key] = 0; });
  return {
    v: 1,
    name: tgUser ? (tgUser.first_name || 'Фермер') : 'Фермер',
    coins: 50, xp: 0, level: 1,
    plots: Array.from({ length: TOTAL_PLOTS }, () => null), // {crop, plantedAt, wateredAt}
    animals: [], // {type, fedAt}
    barn: {}, counters, questTiers,
    muted: false,
    updatedAt: Date.now()
  };
}
let S = freshState();
try {
  const raw = store.get('happyfarm_v1');
  if (raw) {
    const loaded = JSON.parse(raw);
    if (loaded && loaded.v === 1) S = Object.assign(freshState(), loaded);
  }
} catch (e) { /* повреждённое сохранение — начинаем заново */ }

let dirty = false, syncTimer = null, lastSyncAt = 0;
function save() {
  S.updatedAt = Date.now();
  store.set('happyfarm_v1', JSON.stringify(S));
  dirty = true;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncToServer, 1200);
}

/* ================= СЕРВЕР ================= */
const API = ''; // тот же origin
function apiHeaders() {
  const h = { 'Content-Type': 'application/json' };
  if (inTelegram) h['X-Telegram-Init-Data'] = tg.initData;
  return h;
}
async function apiFetch(path, opts, timeoutMs) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs || 5000);
  try {
    const res = await fetch(API + path, Object.assign({ signal: ctrl.signal }, opts || {}));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally { clearTimeout(t); }
}
async function syncToServer() {
  if (!dirty) return;
  dirty = false; lastSyncAt = Date.now();
  try {
    await apiFetch('/api/sync', { method: 'POST', headers: apiHeaders(), body: JSON.stringify({ state: S }), keepalive: true });
  } catch (e) { dirty = true; /* офлайн — попробуем позже */ }
}
async function loadFromServer() {
  try {
    const data = await apiFetch('/api/state', { headers: apiHeaders() });
    if (data && data.state && data.state.v === 1 && (data.state.updatedAt || 0) > (S.updatedAt || 0)) {
      S = Object.assign(freshState(), data.state);
      store.set('happyfarm_v1', JSON.stringify(S));
      renderAll();
      toast('☁️ Прогресс загружен с сервера');
    } else if (data && data.state) {
      dirty = true; syncToServer();
    } else {
      dirty = true; syncToServer();
    }
  } catch (e) { /* демо-режим без сервера */ }
}

/* Демо-данные для офлайн-превью (в Telegram заменяются реальными). */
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
    return { crop, stage: age >= grow ? 2 : (age >= grow / 2 ? 1 : 0), watered: rnd() < 0.5, ready: age >= grow, growing: age < grow };
  });
  const animalKeys = Object.keys(ANIMALS).filter(k => ANIMALS[k].unlock <= farmer.level);
  const animals = Array.from({ length: Math.min(PASTURE_MAX, farmer.level) }, () => animalKeys[Math.floor(rnd() * animalKeys.length)]);
  return { id, name: farmer.name, level: farmer.level, plots, animals, demo: true };
}

/* ================= ЗВУК ================= */
let audioCtx = null;
function ac() {
  if (S.muted) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch (e) { return null; }
}
function beep(freq, dur, type, vol, delay) {
  const ctx = ac(); if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type || 'square'; o.frequency.value = freq;
  g.gain.setValueAtTime(vol || 0.06, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
const SFX = {
  plant()   { beep(330, .08); beep(440, .1, 'square', .06, .07); },
  water()   { beep(600, .06, 'sine', .07); beep(500, .08, 'sine', .06, .05); beep(400, .1, 'sine', .05, .1); },
  harvest() { beep(523, .07); beep(659, .07, 'square', .06, .06); beep(784, .12, 'square', .06, .12); },
  coin()    { beep(988, .06); beep(1319, .14, 'square', .06, .05); },
  animal()  { beep(392, .08, 'triangle', .08); beep(494, .1, 'triangle', .08, .08); },
  levelup() { [523, 659, 784, 1047].forEach((f, i) => beep(f, .14, 'square', .07, i * .11)); },
  error()   { beep(160, .15, 'sawtooth', .05); },
  click()   { beep(700, .04, 'square', .04); }
};

/* ================= UI-ХЕЛПЕРЫ ================= */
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
function spriteCanvas(name, size, soilWet) {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 16;
  const ctx = c.getContext('2d');
  if (soilWet !== undefined) FarmSprites.drawSoil(ctx, 0, 0, 1, soilWet);
  FarmSprites.drawSprite(ctx, name, 0, 0, 1);
  if (size) { c.style.width = size + 'px'; c.style.height = size + 'px'; }
  return c;
}
function spriteHTML(name, cls) {
  // canvas нельзя вставить строкой — рисуем после вставки по data-sprite
  return '<canvas width="16" height="16" data-sprite="' + name + '"' + (cls ? ' class="' + cls + '"' : '') + '></canvas>';
}
function paintSprites(container) {
  (container || document).querySelectorAll('canvas[data-sprite]').forEach(c => {
    if (c.dataset.painted) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 16, 16);
    if (c.dataset.soil) FarmSprites.drawSoil(ctx, 0, 0, 1, c.dataset.soil === 'wet');
    FarmSprites.drawSprite(ctx, c.dataset.sprite, 0, 0, 1);
    c.dataset.painted = '1';
  });
}
const fmtTime = s => s >= 60 ? Math.floor(s / 60) + 'м ' + (s % 60 ? (s % 60) + 'с' : '') : s + 'с';

/* ================= ИГРОВАЯ МЕХАНИКА ================= */
function cropProgress(plot, now) {
  const def = CROPS[plot.crop];
  const growMs = def.grow * 1000;
  let elapsed = now - plot.plantedAt;
  if (plot.wateredAt) elapsed = (plot.wateredAt - plot.plantedAt) + 2 * (now - plot.wateredAt);
  const frac = Math.min(1, elapsed / growMs);
  return { frac, ready: frac >= 1, stage: frac >= 1 ? 2 : (frac >= 0.45 ? 1 : 0), left: Math.max(0, Math.ceil((growMs - elapsed) / (plot.wateredAt ? 2000 : 1000))) };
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
function questProgressValue(track) {
  return track.direct ? S.level : (S.counters[track.key] || 0);
}

/* ---------- Действия ---------- */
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
    const def = CROPS[plot.crop];
    S.barn[plot.crop] = (S.barn[plot.crop] || 0) + 1;
    S.counters.harvest++;
    S.plots[i] = null;
    gainXp(def.xp);
    SFX.harvest(); haptic('medium');
    toast(def.emoji + ' +1 ' + def.name + ' в амбар · +' + def.xp + ' опыта');
    save(); renderPlot(i); renderQuests();
  } else if (!plot.wateredAt) {
    plot.wateredAt = Date.now();
    S.counters.water++;
    gainXp(1);
    SFX.water(); haptic('light');
    toast('💧 Полито! Растёт в 2 раза быстрее');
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
  const a = S.animals[idx]; if (!a) return;
  const def = ANIMALS[a.type];
  if (a.fedAt) return;
  if (S.coins < def.feed) { SFX.error(); haptic('warning'); toast('Не хватает монет на корм 🪙'); return; }
  S.coins -= def.feed;
  a.fedAt = Date.now();
  SFX.animal(); haptic('light');
  toast(def.emoji + ' Ням! Продукт будет через ' + fmtTime(def.produce));
  save(); renderAnimals(); updateHud();
}
function collectAnimal(idx) {
  const a = S.animals[idx]; if (!a || !a.fedAt) return;
  const def = ANIMALS[a.type];
  const p = animalProgress(a, Date.now());
  if (!p.ready) { toast('⏳ Ещё ' + fmtTime(p.left)); return; }
  S.barn[def.item] = (S.barn[def.item] || 0) + 1;
  S.counters[def.item] = (S.counters[def.item] || 0) + 1;
  a.fedAt = null;
  gainXp(def.xp);
  SFX.harvest(); haptic('medium');
  toast(ITEMS[def.item].emoji + ' +1 ' + ITEMS[def.item].name + ' · +' + def.xp + ' опыта');
  save(); renderAnimals(); renderQuests();
}
function buyAnimal(type) {
  const def = ANIMALS[type];
  if (S.level < def.unlock) { SFX.error(); toast('🔒 Откроется на уровне ' + def.unlock); return; }
  if (S.animals.length >= PASTURE_MAX) { SFX.error(); toast('Пастбище заполнено (6 мест)'); return; }
  if (S.coins < def.cost) { SFX.error(); haptic('warning'); toast('Не хватает монет 🪙'); return; }
  S.coins -= def.cost;
  S.animals.push({ type, fedAt: null });
  S.counters.animalsBought++;
  SFX.animal(); haptic('success');
  toast(def.emoji + ' ' + def.name + ' теперь живёт на ферме!');
  closeModal(); save(); renderAnimals(); renderQuests(); updateHud();
}
function sellItem(key, all) {
  const have = S.barn[key] || 0;
  if (!have) return;
  const n = all ? have : 1;
  const sum = ITEMS[key].sell * n;
  S.barn[key] -= n;
  S.coins += sum;
  S.counters.earned += sum;
  gainXp(Math.max(1, Math.floor(n)));
  SFX.coin(); haptic('light');
  toast('+' + sum + ' 🪙');
  save(); updateHud(); renderQuests(); openBarn();
}
function sellAll() {
  let sum = 0, count = 0;
  for (const k of Object.keys(S.barn)) {
    const n = S.barn[k] || 0;
    if (n > 0) { sum += ITEMS[k].sell * n; count += n; S.barn[k] = 0; }
  }
  if (!count) { toast('Амбар пуст 📦'); return; }
  S.coins += sum;
  S.counters.earned += sum;
  gainXp(count);
  SFX.coin(); haptic('success');
  toast('Продано всё: +' + sum + ' 🪙');
  save(); updateHud(); renderQuests(); openBarn();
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

/* ================= РЕНДЕР ================= */
function updateHud() {
  $('hud-coins').textContent = S.coins;
  $('hud-level').textContent = 'ур. ' + S.level;
  $('hud-name').textContent = S.name;
  $('hud-xp').style.width = Math.min(100, Math.round(100 * S.xp / xpToNext(S.level))) + '%';
  $('mute-btn').textContent = S.muted ? '🔇' : '🔊';
  const pc = $('pasture-count'); if (pc) pc.textContent = S.animals.length + '/' + PASTURE_MAX;
}
const plotSig = [];
function renderPlot(i) {
  const el = $('plot-' + i); if (!el) return;
  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const unlocked = i < plotsUnlocked(S.level);
  const plot = S.plots[i];
  el.classList.toggle('locked', !unlocked);
  let sig, badge = '', bar = '', lvlReq = '';
  if (!unlocked) {
    sig = 'locked';
    FarmSprites.drawSoil(ctx, 0, 0, 1, false);
    FarmSprites.drawSprite(ctx, 'lock', 0, 0, 1);
    lvlReq = '<div class="lvl-req">ур. ' + Math.ceil((i - 3) / 2) + '</div>';
  } else if (!plot) {
    sig = 'empty';
    FarmSprites.drawSoil(ctx, 0, 0, 1, false);
    badge = '<div class="badge">＋</div>';
  } else {
    const p = cropProgress(plot, Date.now());
    sig = plot.crop + ':' + p.stage + ':' + (plot.wateredAt ? 'w' : 'd') + ':' + (p.ready ? 'r' : 'g');
    FarmSprites.drawSoil(ctx, 0, 0, 1, !!plot.wateredAt);
    FarmSprites.drawSprite(ctx, p.stage === 0 ? 'sprout' : (p.stage === 1 ? 'bush' : CROPS[plot.crop].sprite), 0, 0, 1);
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
      html += '<div class="plot" id="plot-' + i + '" data-action="plot" data-idx="' + i + '"><canvas width="16" height="16"></canvas></div>';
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
      '<div class="info"><div class="aname">' + def.emoji + ' ' + def.name + '</div>' +
      '<div class="astate" id="astate-' + idx + '">' + state + '</div>' +
      '<div class="bar"><i id="abar-' + idx + '" style="width:' + Math.round(p.frac * 100) + '%"></i></div></div>' + action + '</div>';
  });
  for (let k = S.animals.length; k < PASTURE_MAX; k++) {
    html += '<div class="empty-slot" data-action="open-shop">＋ Свободное место — купи животное в магазине</div>';
  }
  list.innerHTML = html;
  paintSprites(list);
  updateHud();
}
function renderQuests() {
  const list = $('quest-list');
  let html = '';
  QUEST_TRACKS.forEach(track => {
    const tier = S.questTiers[track.key] || 0;
    const target = questTarget(track, tier);
    const val = questProgressValue(track);
    const done = val >= target;
    const r = questReward(track, tier);
    const shown = Math.min(val, target);
    html += '<div class="quest' + (done ? ' done' : '') + '">' +
      '<div class="qinfo"><div class="qname">' + (done ? '✅ ' : '') + track.name + ' ×' + target + '</div>' +
      '<div class="qmeta" id="qmeta-' + track.key + '">' + shown + '/' + target + ' ' + track.unit +
      ' · награда: ' + r.coins + ' 🪙' + (r.xp ? ' + ' + r.xp + ' опыта' : '') + '</div>' +
      '<div class="bar"><i id="qbar-' + track.key + '" style="width:' + Math.min(100, Math.round(100 * val / target)) + '%"></i></div></div>' +
      (done ? '<button class="btn small green" data-action="claim" data-key="' + track.key + '">Забрать</button>' : '') +
      '</div>';
  });
  list.innerHTML = html;
}

/* ---------- Друзья ---------- */
let friendsCache = null, friendsOffline = false;
async function renderFriends(force) {
  const list = $('friend-list');
  if (!friendsCache || force) {
    list.innerHTML = '<div class="hint">Загрузка…</div>';
    try {
      const data = await apiFetch('/api/leaderboard', { headers: apiHeaders() });
      friendsCache = data.leaderboard; friendsOffline = false;
    } catch (e) {
      friendsOffline = true;
      let myTotalXp = S.xp;
      for (let l = 1; l < S.level; l++) myTotalXp += 50 * l;
      const me = { id: 'me', name: S.name + ' (вы)', level: S.level, xp: myTotalXp, coins: S.coins, me: true };
      friendsCache = DEMO_FARMERS.concat([me]).sort((a, b) => b.xp - a.xp).map(f => Object.assign({}, f, { me: f.id === 'me' }));
    }
  }
  $('friends-note').textContent = friendsOffline ? 'Демо-режим: соперники виртуальные. В Telegram здесь будут реальные фермеры!' : '';
  const medals = ['🥇', '🥈', '🥉'];
  let html = '';
  friendsCache.forEach((f, i) => {
    html += '<div class="friend-row' + (f.me ? ' me' : '') + '">' +
      '<div class="rank">' + (medals[i] || (i + 1)) + '</div>' +
      '<div class="finfo"><div class="fname">' + escapeHtml(f.name) + (f.isBot ? '' : '') + '</div>' +
      '<div class="fmeta">ур. ' + f.level + ' · ' + f.coins + ' 🪙 · ' + f.xp + ' опыта</div></div>' +
      (f.me ? '' : '<button class="btn small blue" data-action="visit" data-id="' + f.id + '">В гости</button>') +
      '</div>';
  });
  list.innerHTML = html;
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
async function visitFarm(id) {
  SFX.click();
  let farm;
  try {
    farm = await apiFetch('/api/farm/' + encodeURIComponent(id), { headers: apiHeaders() });
  } catch (e) {
    farm = demoFarm(id);
  }
  let html = '<h3>🏡 Ферма: ' + escapeHtml(farm.name) + '</h3>' +
    '<div class="hint">ур. ' + farm.level + (farm.demo ? ' · демо-ферма (офлайн)' : ' · поливай грядки: +5 🪙 тебе!') + '</div>' +
    '<div class="visit-grid">';
  farm.plots.forEach((p, i) => {
    const unlocked = i < plotsUnlocked(farm.level);
    let inner = '<canvas width="16" height="16" data-sprite="' +
      (!unlocked ? 'lock' : p ? (p.ready ? CROPS[p.crop].sprite : (p.stage === 0 ? 'sprout' : 'bush')) : 'coin') +
      '" data-soil="' + (p && p.watered ? 'wet' : 'dry') + '"></canvas>';
    if (!unlocked || !p) inner = '<canvas width="16" height="16" data-sprite="' + (!unlocked ? 'lock' : 'sprout') + '" data-soil="dry"></canvas>';
    const canHelp = p && p.growing && !p.watered && !farm.demo;
    html += '<div class="plot' + (!unlocked ? ' locked' : '') + '">' + inner +
      (p && p.ready ? '<div class="badge">❗</div>' : '') +
      (canHelp ? '<div class="badge" style="top:auto;bottom:2px;right:2px;cursor:pointer" data-action="help" data-id="' + farm.id + '" data-idx="' + i + '">💧</div>' : '') +
      '</div>';
  });
  html += '</div>';
  if (farm.animals && farm.animals.length) {
    html += '<div class="visit-animals">' + farm.animals.map(t => spriteHTML(ANIMALS[t] ? ANIMALS[t].sprite : 'chicken')).join('') + '</div>';
  }
  openModal(html);
  paintSprites($('modal-root'));
}
async function helpWater(id, idx) {
  try {
    const r = await apiFetch('/api/help', { method: 'POST', headers: apiHeaders(), body: JSON.stringify({ targetId: id, plotIndex: idx }) });
    if (r.ok) {
      S.coins += r.reward || 5;
      S.counters.water++;
      SFX.water(); haptic('success');
      toast('💧 Спасибо за помощь! +' + (r.reward || 5) + ' 🪙');
      save(); updateHud(); renderQuests();
      visitFarm(id);
    } else { toast(r.error || 'Эту грядку уже полили 💧'); }
  } catch (e) { toast('Нужно подключение к серверу 🌐'); }
}

/* ---------- Модалки ---------- */
function openSeedPicker(plotIdx) {
  SFX.click();
  let html = '<h3>🌱 Что посадим?</h3>';
  for (const key of Object.keys(CROPS)) {
    const c = CROPS[key];
    const locked = S.level < c.unlock;
    const poor = S.coins < c.seed;
    html += '<div class="shop-item' + (locked ? ' locked' : '') + '">' + spriteHTML(c.sprite) +
      '<div class="si-info"><div class="si-name">' + c.emoji + ' ' + c.name + '</div>' +
      '<div class="si-meta">⏱ ' + fmtTime(c.grow) + ' · продажа ' + c.sell + ' 🪙 · +' + c.xp + ' опыта' +
      (locked ? '<br>🔒 уровень ' + c.unlock : '') + '</div></div>' +
      '<button class="btn small" data-action="seed" data-crop="' + key + '" data-idx="' + plotIdx + '"' +
      (locked || poor ? ' disabled' : '') + '>' + c.seed + ' 🪙</button></div>';
  }
  html += '<div class="hint">💧 Политая грядка растёт в 2 раза быстрее!</div>';
  openModal(html);
  paintSprites($('modal-root'));
}
function openShop() {
  SFX.click();
  let html = '<h3>🛒 Магазин</h3><div class="section-title">🐾 Животные</div>';
  for (const key of Object.keys(ANIMALS)) {
    const a = ANIMALS[key];
    const locked = S.level < a.unlock;
    const item = ITEMS[a.item];
    html += '<div class="shop-item' + (locked ? ' locked' : '') + '">' + spriteHTML(a.sprite) +
      '<div class="si-info"><div class="si-name">' + a.emoji + ' ' + a.name + '</div>' +
      '<div class="si-meta">корм ' + a.feed + ' 🪙 → ' + item.emoji + ' ' + item.name.toLowerCase() + ' за ' + fmtTime(a.produce) +
      ' (продажа ' + item.sell + ' 🪙)' + (locked ? '<br>🔒 уровень ' + a.unlock : '') + '</div></div>' +
      '<button class="btn small" data-action="buy-animal" data-type="' + key + '"' +
      (locked || S.coins < a.cost || S.animals.length >= PASTURE_MAX ? ' disabled' : '') + '>' + a.cost + ' 🪙</button></div>';
  }
  html += '<div class="section-title">🌱 Семена</div><div class="hint">Семена покупаются при посадке — просто нажми на пустую грядку!</div>';
  for (const key of Object.keys(CROPS)) {
    const c = CROPS[key];
    const locked = S.level < c.unlock;
    html += '<div class="shop-item' + (locked ? ' locked' : '') + '">' + spriteHTML(c.sprite) +
      '<div class="si-info"><div class="si-name">' + c.emoji + ' ' + c.name + '</div>' +
      '<div class="si-meta">семена ' + c.seed + ' 🪙 · ⏱ ' + fmtTime(c.grow) + ' · продажа ' + c.sell + ' 🪙' +
      (locked ? '<br>🔒 уровень ' + c.unlock : '') + '</div></div></div>';
  }
  openModal(html);
  paintSprites($('modal-root'));
}
function openBarn() {
  let html = '<h3>📦 Амбар</h3>';
  let any = false, total = 0;
  for (const key of Object.keys(ITEMS)) {
    const n = S.barn[key] || 0;
    if (!n) continue;
    any = true;
    const it = ITEMS[key];
    total += it.sell * n;
    html += '<div class="shop-item">' + spriteHTML(it.sprite) +
      '<div class="si-info"><div class="si-name">' + it.emoji + ' ' + it.name + ' ×' + n + '</div>' +
      '<div class="si-meta">' + it.sell + ' 🪙 за штуку</div></div>' +
      '<button class="btn small plain" data-action="sell-one" data-key="' + key + '">−1</button>' +
      '<button class="btn small" data-action="sell-item" data-key="' + key + '">Все: ' + (it.sell * n) + ' 🪙</button></div>';
  }
  if (!any) html += '<div class="hint">Пока пусто. Собери урожай с грядок и продукты от животных!</div>';
  else html += '<button class="btn green wide" data-action="sell-all">💰 Продать всё: +' + total + ' 🪙</button>';
  openModal(html);
  paintSprites($('modal-root'));
}

/* ---------- Панорама ---------- */
function drawPanorama() {
  const c = $('panorama'), ctx = c.getContext('2d');
  const W = c.width, H = c.height;
  ctx.fillStyle = '#9fd8ef'; ctx.fillRect(0, 0, W, H - 10);
  ctx.fillStyle = '#bfe6f5'; ctx.fillRect(0, 0, W, 8);
  // солнце
  ctx.fillStyle = '#f2c94c'; ctx.fillRect(8, 4, 8, 8);
  ctx.fillStyle = '#d9a520';
  ctx.fillRect(11, 1, 2, 2); ctx.fillRect(11, 13, 2, 2); ctx.fillRect(4, 7, 2, 2); ctx.fillRect(18, 7, 2, 2);
  // облака
  ctx.fillStyle = '#f7f3e8';
  ctx.fillRect(34, 6, 16, 4); ctx.fillRect(38, 4, 8, 2);
  ctx.fillRect(90, 10, 20, 4); ctx.fillRect(95, 8, 10, 2);
  ctx.fillRect(140, 5, 14, 4); ctx.fillRect(144, 3, 6, 2);
  // трава
  ctx.fillStyle = '#6ab04c'; ctx.fillRect(0, H - 10, W, 10);
  ctx.fillStyle = '#59c135';
  for (let x = 0; x < W; x += 4) ctx.fillRect(x, H - 10, 2, 2);
  // дерево
  ctx.fillStyle = '#7a4a21'; ctx.fillRect(24, H - 22, 4, 12);
  ctx.fillStyle = '#265c42'; ctx.fillRect(16, H - 34, 20, 12);
  ctx.fillStyle = '#3e8948'; ctx.fillRect(18, H - 36, 16, 10);
  ctx.fillStyle = '#59c135'; ctx.fillRect(20, H - 34, 6, 4);
  // домик
  const hx = 118, hy = H - 10;
  ctx.fillStyle = '#a32626';
  ctx.fillRect(hx + 2, hy - 26, 26, 4); ctx.fillRect(hx + 5, hy - 30, 20, 4); ctx.fillRect(hx + 9, hy - 33, 12, 3);
  ctx.fillStyle = '#d93b3b'; ctx.fillRect(hx + 9, hy - 33, 12, 1);
  ctx.fillStyle = '#f4e4c1'; ctx.fillRect(hx + 4, hy - 22, 22, 12);
  ctx.fillStyle = '#5b3a29'; ctx.fillRect(hx + 4, hy - 22, 22, 1);
  ctx.fillStyle = '#7a4a21'; ctx.fillRect(hx + 8, hy - 17, 6, 7);
  ctx.fillStyle = '#4aa3e0'; ctx.fillRect(hx + 18, hy - 18, 5, 5);
  ctx.fillStyle = '#f7f3e8'; ctx.fillRect(hx + 20, hy - 18, 1, 5); ctx.fillRect(hx + 18, hy - 16, 5, 1);
  // забор
  ctx.fillStyle = '#a06c35';
  for (let x = 40; x < 112; x += 8) ctx.fillRect(x, H - 17, 3, 8);
  ctx.fillRect(40, H - 15, 72, 2);
  // цветочки
  const flowers = [[6, H - 6, '#d93b3b'], [14, H - 4, '#f2c94c'], [56, H - 5, '#e89ab0'], [76, H - 4, '#d93b3b'], [100, H - 6, '#f2c94c'], [150, H - 5, '#e89ab0'], [166, H - 4, '#d93b3b']];
  for (const [x, y, col] of flowers) {
    ctx.fillStyle = '#3e8948'; ctx.fillRect(x + 1, y, 1, 3);
    ctx.fillStyle = col; ctx.fillRect(x, y - 2, 3, 2);
  }
}

/* ================= ЦИКЛ ОБНОВЛЕНИЯ ================= */
function tick() {
  const now = Date.now();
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
  S.animals.forEach((a, idx) => {
    const p = animalProgress(a, now);
    const sig = a.type + ':' + (p.ready ? 'r' : p.fed ? 'f' : 'h');
    if (sig !== animalSig[idx]) { renderAnimals(); return; }
    const bar = $('abar-' + idx); if (bar) bar.style.width = Math.round(p.frac * 100) + '%';
    const st = $('astate-' + idx);
    if (st && p.fed && !p.ready) st.textContent = 'Готовит продукт… ' + fmtTime(p.left);
  });
  if (dirty && Date.now() - lastSyncAt > 15000) syncToServer();
}
function renderAll() {
  updateHud(); renderFarm(); renderAnimals(); renderQuests();
}

/* ================= СОБЫТИЯ ================= */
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
  else if (a === 'sell-item') sellItem(el.dataset.key, true);
  else if (a === 'sell-one') sellItem(el.dataset.key, false);
  else if (a === 'sell-all') sellAll();
  else if (a === 'claim') claimQuest(el.dataset.key);
  else if (a === 'open-shop') openShop();
  else if (a === 'open-barn') { SFX.click(); openBarn(); }
  else if (a === 'close-modal') closeModal();
  else if (a === 'visit') visitFarm(el.dataset.id);
  else if (a === 'help') { e.stopPropagation(); helpWater(el.dataset.id, +el.dataset.idx); }
  else if (a === 'refresh-friends') renderFriends(true);
  else if (a === 'mute') {
    S.muted = !S.muted; save(); updateHud();
    if (!S.muted) SFX.click();
    toast(S.muted ? '🔇 Звук выключен' : '🔊 Звук включён');
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && dirty) syncToServer(); });

/* ================= СТАРТ ================= */
function init() {
  if (tg) {
    try {
      tg.ready(); tg.expand();
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      if (tg.setHeaderColor) tg.setHeaderColor('#f4e4c1');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#f4e4c1');
    } catch (e) { /* noop */ }
  }
  FarmSprites.drawSprite($('coin-icon').getContext('2d'), 'coin', 0, 0, 1);
  drawPanorama();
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
