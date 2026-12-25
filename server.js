/* «Весёлая ферма» — сервер без зависимостей (чистый Node.js).
   Запуск: node server.js  (порт 3000, BOT_TOKEN — опционально) */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'players.json');
const PASTURE_MAX = 8;
const FIELD_SIZE = 24;
const PLOT_REWARDS = ['plot_harvest', 'plot_feed'];
const SAVED_ANIMAL_LIMIT = 11; // 6 мест и до 5 улучшений амбара на клиенте
const PET_COOLDOWN_MS = 5 * 60 * 1000;

if (!BOT_TOKEN) console.log('⚠️  BOT_TOKEN не задан — демо-режим (initData не проверяется).');

let players = {};
try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DATA_FILE)) players = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
} catch (e) { throw new Error('Не удалось прочитать сохранение: '+e.message); }

const webhookSecret = process.env.STARS_WEBHOOK_SECRET || '';
const starsEnabled = !!BOT_TOKEN && /^[A-Za-z0-9_-]{32,256}$/.test(webhookSecret);
async function callBot(method, body) {
  const https = require('node:https');
  return new Promise((resolve, reject) => {
    const request = https.request({
      hostname: 'api.telegram.org', path: '/bot' + BOT_TOKEN + '/' + method,
      method: 'POST', headers: { 'Content-Type': 'application/json' }
    }, response => {
      let raw = '';
      response.on('data', chunk => raw += chunk);
      response.on('error', reject);
      response.on('end', () => {
        try {
          const result = JSON.parse(raw);
          if (result.ok || (method === 'refundStarPayment' && result.description?.includes('CHARGE_ALREADY_REFUNDED'))) resolve(result.result);
          else reject(new Error('Telegram rejected ' + method));
        } catch { reject(new Error('Invalid Telegram response')); }
      });
    });
    request.setTimeout(7000, () => request.destroy(new Error('Telegram timeout')));
    request.on('error', reject);
    request.end(JSON.stringify(body));
  });
}
const entitlements = require('./entitlements').ledger(DATA_DIR);
const stars = require('./stars').createStars(DATA_DIR, starsEnabled ? callBot : null);

function persist(snapshot = players) {
  fs.writeFileSync(DATA_FILE+'.tmp',JSON.stringify(snapshot));
  fs.renameSync(DATA_FILE+'.tmp',DATA_FILE);
}

const CROP_KEYS = ['wheat', 'carrot', 'tomato', 'corn', 'pumpkin', 'eggplant', 'strawberry', 'sunflower'];
const CROP_UNLOCK = { wheat: 1, carrot: 2, tomato: 3, corn: 4, pumpkin: 5, eggplant: 6, strawberry: 7, sunflower: 8 };
const economy = require('./public/economy');
// Только исходники из поставки игры. Данные профиля и команды передаются
// аргументами, никогда не попадают в текст программы. Каждая запись получает
// собственные S и rights, без общих переменных между запросами.
const readSource = file => fs.readFileSync(require.resolve('./public/' + file), 'utf8');
const gameSource = readSource('game.js');
const boundary = gameSource.indexOf('// Browser event handlers');
if (boundary < 0) throw new Error('Не найдена граница игровых правил');
const replayFarm = require('node:vm').compileFunction(
  readSource('economy.js') + '\n' + gameSource.slice(0, boundary) +
  '\nreturn replayActions(input);', ['input', 'Date', 'module']);
const CROP_GROW = Object.fromEntries(Object.entries(economy.CROPS).map(([k,c])=>[k,c.grow]));
const ANIMAL_KEYS = ['chicken', 'rabbit', 'cow', 'pig', 'sheep', 'goat'];
const ANIMAL_UNLOCK = { chicken: 2, rabbit: 3, cow: 4, pig: 5, sheep: 6, goat: 7 };
const ANIMAL_PRODUCE = { chicken: 60, rabbit: 90, cow: 120, pig: 150, sheep: 180, goat: 200 };
const ITEM_SELL = Object.fromEntries(Object.entries(economy.ITEMS).map(([k,c])=>[k,c.sell]));
const COUNTER_KEYS = ['batches', 'harvest', 'water', 'egg', 'down', 'milk', 'truffle', 'wool', 'goatmilk', 'earned', 'animalsBought'];
const UPGRADE_MAX = Object.fromEntries(Object.entries(economy.UPGRADES).map(([k,u])=>[k,u.max]));

function seededRand(seedStr) {
  let seed = 0;
  for (const ch of seedStr) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}
function makeBot(id, name, level, xp, coins) {
  const rnd = seededRand(id);
  const unlocked = Math.min(16, 4 + 2 * level);
  const crops = CROP_KEYS.filter(k => CROP_UNLOCK[k] <= level);
  const now = Date.now();
  const plots = Array.from({ length: 16 }, (_, i) => {
    if (i >= unlocked || rnd() < 0.2) return null;
    const crop = crops[Math.floor(rnd() * crops.length)];
    const growMs = CROP_GROW[crop] * 1000;
    const age = rnd() * growMs * 0.9;
    const plantedAt = now - age;
    const wateredAt = rnd() < 0.4 ? plantedAt + age * 0.3 : null;
    return { crop, plantedAt, wateredAt };
  });
  const animals = ANIMAL_KEYS.filter(k => ANIMAL_UNLOCK[k] <= level)
    .slice(0, Math.min(PASTURE_MAX, level + 1)).map(type => ({ type, fedAt: rnd() < 0.5 ? now - 30000 : null, lastPetAt: 0 }));
  return {
    name, isBot: true, updatedAt: now,
    state: { v: 1, name, coins, xp, level, plots, animals, barn: {}, counters: {}, questTiers: {}, upgrades: { fert: 0, can: 0, market: 0, barn: 0 }, water: { n: 20, t: now }, lastDaily: 0, achievementsClaimed: {}, giftsSent: {}, challenge: null, challengeCount: 0, updatedAt: now }
  };
}
const BOTS = [
  ['bot-zina', 'Баба Зина 🧑‍🌾', 7, 1450, 2300],
  ['bot-oleg', 'Олег-агроном', 5, 780, 1100],
  ['bot-petr', 'Пастушок Пётр', 4, 520, 640],
  ['bot-masha', 'Маша 🍓', 3, 260, 350],
  ['bot-ded', 'Дед Матвей', 2, 90, 120]
];
for (const [id, name, level, xp, coins] of BOTS) {
  if (!players[id]) players[id] = makeBot(id, name, level, xp, coins);
}
persist();

let lastTend = 0;
function tendBots() {
  const now = Date.now();
  if (now - lastTend < 60000) return;
  lastTend = now;
  for (const id of Object.keys(players)) {
    const p = players[id];
    if (!p.isBot) continue;
    const s = p.state;
    const crops = CROP_KEYS.filter(k => CROP_UNLOCK[k] <= s.level);
    const unlocked = Math.min(16, 4 + 2 * s.level);
    (s.plots || []).forEach((plot, i) => {
      if (i >= unlocked) return;
      if (!plot) {
        if (Math.random() < 0.5) s.plots[i] = { crop: crops[Math.floor(Math.random() * crops.length)], plantedAt: now, wateredAt: Math.random() < 0.4 ? now : null };
        return;
      }
      const growMs = CROP_GROW[plot.crop] * 1000;
      let elapsed = now - plot.plantedAt;
      if (plot.wateredAt) elapsed = (plot.wateredAt - plot.plantedAt) + 2 * (now - plot.wateredAt);
      if (elapsed >= growMs) {
        if (Math.random() < 0.8) s.plots[i] = { crop: crops[Math.floor(Math.random() * crops.length)], plantedAt: now - Math.floor(Math.random() * growMs * 0.4), wateredAt: null };
      } else if (!plot.wateredAt && Math.random() < 0.35) {
        plot.wateredAt = now;
      }
    });
    (s.animals || []).forEach(a => {
      if (!a.fedAt && Math.random() < 0.5) a.fedAt = now - Math.floor(Math.random() * ANIMAL_PRODUCE[a.type] * 500);
      else if (a.fedAt && now - a.fedAt > ANIMAL_PRODUCE[a.type] * 1000 && Math.random() < 0.6) a.fedAt = null;
    });
    p.updatedAt = now;
  }
  persist();
}

function validateInitData(initData) {
  if (!BOT_TOKEN || !initData) return null;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;
    params.delete('hash');
    const pairs = [];
    for (const [k, v] of params.entries()) pairs.push(k + '=' + v);
    pairs.sort();
    const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
    const computed = crypto.createHmac('sha256', secret).update(pairs.join('\n')).digest('hex');
    if (!crypto.timingSafeEqual(Buffer.from(computed, 'hex'), Buffer.from(hash, 'hex'))) return null;
    const authDate = parseInt(params.get('auth_date') || '0', 10);
    if (authDate && Date.now() / 1000 - authDate > 86400) return null;
    const user = JSON.parse(params.get('user') || 'null');
    if (!user || !user.id) return null;
    return { id: 'tg-' + user.id, name: user.first_name || 'Фермер' };
  } catch (e) { return null; }
}
function identify(req, url) {
  const initData = req.headers['x-telegram-init-data'];
  const tgIdent = validateInitData(initData);
  if (tgIdent) return tgIdent;
  if (BOT_TOKEN && initData) return null;
  const uid = url.searchParams.get('uid') || 'demo';
  return { id: 'dev-' + String(uid).slice(0, 40), name: 'Фермер', demo: true };
}

function publicFarm(id, now = Date.now()) {
  const p = players[id];
  if (!p) return null;
  const s = p.state;
  const upg = s.upgrades || {};
  const fert = upg.fert || 0, can = upg.can || 0;
  const plots = (s.plots || []).map(plot => {
    if (!plot) return null;
    const growMs = (CROP_GROW[plot.crop] || 60) * 1000 * (1 - 0.08 * fert);
    const mult = 2 + 0.5 * can;
    let elapsed = now - plot.plantedAt;
    if (plot.wateredAt) elapsed = (plot.wateredAt - plot.plantedAt) + mult * (now - plot.wateredAt);
    const frac = Math.min(1, elapsed / growMs);
    const stage = Math.floor(Math.max(0, frac) * 3);
    return { crop: plot.crop, plantedAt: plot.plantedAt, stage, ready: frac >= 1, growing: frac < 1, watered: !!plot.wateredAt };
  });
  return { id, name: p.name, level: s.level || 1, ownedPlots: s.ownedPlots, plots, animals: (s.animals || []).map(a => a.type), isBot: !!p.isBot };
}
const totalXp = s => (s.xp || 0) + 25 * (s.level || 1) * ((s.level || 1) - 1);
function visibleFarm(ident, id) {
  return typeof id === 'string' && Object.hasOwn(players,id) &&
    (players[id].isBot || id.startsWith(ident.demo ? 'dev-' : 'tg-'));
}

function sanitizeState(incoming, name, starPlots = 0, rights = {}) {
  const s = incoming || {};
  const clampInt = (v, min, max) => Math.max(min, Math.min(max, Math.floor(Number(v) || 0)));
  const bonuses = PLOT_REWARDS.filter(id => s.achievementsClaimed?.[id]).length;
  const plotLimit = FIELD_SIZE + bonuses + starPlots;
  const plots = Array.isArray(s.plots) ? s.plots.slice(0, plotLimit) : [];
  const clean = {
    ...economy.restoreEconomy(s),
    starPlots,
    v: 1,
    name: String(name || s.name || 'Фермер').slice(0, 64),
    coins: clampInt(s.coins, 0, 1e9),
    xp: clampInt(s.xp, 0, 1e9),
    level: clampInt(s.level, 1, Number.MAX_SAFE_INTEGER),
    plots: plots.map(p => {
      if (!p || !CROP_GROW[p.crop]) return null;
      const plantedAt = clampInt(p.plantedAt, 0, Date.now() + 60000);
      const wateredAt = p.wateredAt ? clampInt(p.wateredAt, plantedAt, Date.now() + 60000) : null;
      return { crop: p.crop, plantedAt, wateredAt };
    }),
    animals: (Array.isArray(s.animals) ? s.animals : []).slice(0, SAVED_ANIMAL_LIMIT)
      .filter(a => a && ANIMAL_UNLOCK[a.type])
      .map(a => ({ type: a.type, fedAt: a.fedAt ? clampInt(a.fedAt, 0, Date.now() + 60000) : null, lastPetAt: clampInt(a.lastPetAt, 0, Date.now() + 60000) })),
    barn: {}, counters: {}, questTiers: {},
    upgrades: {},
    water: { n: clampInt(s.water?.n ?? 20, 0, rights.tank||rights.bundle?50:economy.WATER.caps[clampInt(s.upgrades?.tank,0,3)]), t: clampInt((s.water || {}).t, 0, Date.now() + 60000) || Date.now() },
    muted: !!s.muted, music: s.music !== false,
    lastDaily: clampInt(s.lastDaily || 0, 0, Date.now()),
    achievementsClaimed: s.achievementsClaimed || {},
    giftsSent: s.giftsSent || {},
    challenge: s.challenge || null,
    challengeCount: clampInt(s.challengeCount || 0, 0, 1e6),
    updatedAt: Date.now()
  };
  while (clean.plots.length < plotLimit) clean.plots.push(null);
  clean.counters.feed = clampInt(s.counters?.feed, 0, 1e9);
  for (const k of Object.keys(ITEM_SELL)) clean.barn[k] = clampInt((s.barn || {})[k], 0, 1e6);
  for (const k of COUNTER_KEYS) clean.counters[k] = clampInt((s.counters || {})[k], 0, 1e9);
  for (const k of COUNTER_KEYS.concat(['level'])) clean.questTiers[k] = clampInt((s.questTiers || {})[k], 0, 999);
  for (const k of Object.keys(UPGRADE_MAX)) clean.upgrades[k] = clampInt((s.upgrades || {})[k], 0, UPGRADE_MAX[k]);
  // Без ownedPlots это старое сохранение. Клиент восстановит права по уровню.
  if (Number.isInteger(s.ownedPlots)) {
    clean.ownedPlots = clampInt(s.ownedPlots, 2, FIELD_SIZE);
    clean.wheatCollected = clampInt(s.wheatCollected, 0, 1e9);
    clean.starterClaimed = s.starterClaimed === true;
    const goal = s.trackedGoal;
    if (COUNTER_KEYS.includes(goal) || goal === 'starter' || goal === 'level' ||
        Object.keys(CROP_GROW).some(key => goal === 'crop:' + key)) clean.trackedGoal = goal;
  }
  const peach=clean.garden.peach;
  if (!rights.peach) delete clean.garden.peach;
  else if (peach) clean.garden.peach=economy.fruitCycle('peach',peach.cycle,peach.start,rights.seed);
  if (!rights.helper && !rights.bundle) clean.helper={on:false,next:0};
  return clean;
}

function samePlant(a, b) {
  return a && b && a.crop === b.crop && a.plantedAt === b.plantedAt;
}
function saveAck(owner, player) {
  // В том числе при повторе: после первой записи мог зайти ещё один гость.
  const watered = [];
  player.state.plots?.forEach((plot, index) => {
    if (plot?.wateredAt) watered.push({ ...plot, index });
  });
  return { ok:true, owner, revision:player.revision, saveId:player.lastSaveId, serverTime:Date.now(), watered };
}
function helpWater(ident, body, res) {
  const { targetId, plotIndex, crop, plantedAt, saveId, revision } = body;
  const owner = (ident.demo ? 'demo:' : 'telegram:') + ident.id;
  if (body.owner !== owner) return sendJson(res, 403, { error: 'Wrong save owner' });
  if (typeof saveId !== 'string' || !/^[a-f0-9]{32}$/.test(saveId) ||
      typeof targetId !== 'string' || !Number.isInteger(plotIndex) || plotIndex < 0 ||
      typeof crop !== 'string' || !Number.isFinite(plantedAt)) {
    return sendJson(res, 400, { error: 'Invalid help' });
  }
  const me = players[ident.id];
  if (!me) return sendJson(res, 409, { error: 'Missing farm' });
  const rights = entitlements.rights(ident.id);
  const paid = stars.count(ident.id);
  if ((me.state.starPlots ?? 0) !== paid || economy.missingPurchases(me.state, paid, rights)) {
    return sendJson(res, 409, { error: 'Refresh purchases' });
  }
  // Отдельный формат отличает полив от /sync с тем же номером записи.
  const digest = 'help:' + JSON.stringify([targetId, plotIndex, crop, plantedAt]);
  const confirm = player => {
    const { coins, water, counters, challenge, challengeCount } = player.state;
    return sendJson(res, 200, { ...saveAck(owner, player), reward:5,
      state:{ coins, water, counters:{water:counters.water}, challenge, challengeCount } });
  };
  if (me.lastSaveId === saveId) {
    if (revision !== me.revision - 1 || digest !== me.saveDigest) return sendJson(res, 409, { error:'Different help' });
    return confirm(me);
  }
  if (revision !== (me.revision || 0)) return sendJson(res, 409, { error:'Stale save' });
  const deny = error => sendJson(res, 200, { ok:false, owner, saveId, revision, error });
  if (!visibleFarm(ident,targetId)) return deny('Ферма недоступна');
  if (targetId === ident.id) return deny('Свою грядку полей сам 😉');
  const target = players[targetId];
  if (!target?.state) return deny('Ферма не найдена');
  const plot = target.state.plots?.[plotIndex];
  if (!plot) return deny('Грядка пуста');
  if (!samePlant(plot, body)) return deny('На грядке уже другая посадка');
  if (plot.wateredAt) return deny('Уже полито 💧');
  const now = Date.now();
  if (plot.plantedAt > now || !publicFarm(targetId, now).plots[plotIndex].growing) return deny('Полив уже не нужен');
  if (economy.missingPurchases(target.state, stars.count(targetId), entitlements.rights(targetId))) {
    return deny('Не удалось подтвердить покупки хозяина');
  }

  const s = me.state;
  const water = { n:economy.WATER.caps[0], t:now, ...s.water };
  const max = rights.tank || rights.bundle ? economy.WATER.premium : economy.WATER.caps[s.upgrades?.tank || 0];
  economy.refillWater(water, max, now);
  if (!rights.bundle) {
    if (!water.n) return deny('Вода кончилась 💧');
    water.n--;
  }
  const state = { ...s, water, coins:(s.coins || 0) + 5, updatedAt:now,
    counters:{ ...s.counters, water:(s.counters?.water || 0) + 1 }, challenge:{ ...s.challenge } };
  economy.advanceChallenge(state, 'water', 1, now);
  const plots = target.state.plots.slice();
  plots[plotIndex] = { ...plot, wateredAt:now };
  // Один синхронный обмен файла для обеих ферм. До успешного переименования
  // живые профили не меняются, в том числе вложенные счётчики и задание.
  const next = { ...players,
    [targetId]: { ...target, updatedAt:now, state:{ ...target.state, plots, updatedAt:now } },
    [ident.id]: { ...me, state, revision:revision + 1, lastSaveId:saveId, saveDigest:digest, updatedAt:now }
  };
  persist(next);
  players = next;
  return confirm(next[ident.id]);
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.mp3': 'audio/mpeg' };
function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e6) { reject(new Error('too big')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  try {
    if (p === '/api/stars/webhook' && req.method === 'POST') {
      if (!starsEnabled || req.headers['x-telegram-bot-api-secret-token'] !== webhookSecret)
        return sendJson(res, 403, { error: 'Forbidden' });
      await stars.update(await readBody(req));
      return sendJson(res, 200, { ok: true });
    }
    if (p === '/api/stars' || p === '/api/stars/invoice') {
      const ident = validateInitData(req.headers['x-telegram-init-data']);
      if (!ident) return sendJson(res, 401, { error: 'Telegram required' });
      if (p === '/api/stars' && req.method === 'GET') return sendJson(res, 200, stars.offer(ident.id));
      if (p === '/api/stars/invoice' && req.method === 'POST') {
        const body = await readBody(req);
        const link = await stars.invoice(ident.id, body.count);
        return sendJson(res, link ? 200 : 409, { link });
      }
    }
    if (p === '/api/state' && req.method === 'GET') {
      const ident = identify(req, url);
      if (!ident) return sendJson(res, 401, { error: 'bad initData' });
      const me = players[ident.id];
      return sendJson(res, 200, { revision:me?.revision||0, lastSaveId:me?.lastSaveId,
        rights:entitlements.rights(ident.id), state: me ? me.state : null, id: ident.id, demo: !!ident.demo, stars: stars.offer(ident.id) });
    }
    if (p === '/api/sync' && req.method === 'POST') {
      const ident = identify(req, url);
      if (!ident) return sendJson(res, 401, { error: 'bad initData' });
      const body = await readBody(req);
      // Адресата определяет сервер. Клиент может только запретить запись не тому владельцу.
      const owner = (ident.demo ? 'demo:' : 'telegram:') + ident.id;
      if (body.owner !== undefined && body.owner !== owner) return sendJson(res, 403, { error: 'Wrong save owner' });
      const previous=players[ident.id];
      const revision=previous?.revision||0;
      // Старые клиенты передают только revision. Для новых повтор уже принятого
      // снимка возвращает прежнее подтверждение, даже после перезапуска сервера.
      const { saveId } = body;
      if (!ident.demo && (!saveId || !body.owner || !Array.isArray(body.state?.actions) ||
          body.state.actions.length > 256)) {
        return sendJson(res,409,{error:'Reload current game',revision});
      }
      if (saveId !== undefined && (typeof saveId !== 'string' || !/^[a-f0-9]{32}$/.test(saveId))) {
        return sendJson(res, 400, { error: 'Invalid save id' });
      }
      const digest = saveId && crypto.createHash('sha256').update(JSON.stringify(body.state ?? null)).digest('hex');
      if (saveId && saveId === previous?.lastSaveId) {
        if (body.revision !== revision - 1 || digest !== previous.saveDigest) {
          return sendJson(res,409,{error:'Different save',revision});
        }
        return sendJson(res, 200, { ...saveAck(owner, previous), ...(!ident.demo && {confirmed:previous.state}) });
      }
      if (!body.state || body.revision!==revision) return sendJson(res,409,{error:'Stale save',revision});
      const paid = stars.count(ident.id);
      const rights = entitlements.rights(ident.id);
      if ((body.state?.starPlots ?? 0) !== paid || economy.missingPurchases(previous?.state, paid, rights)) {
        return sendJson(res, 409, { error: 'Refresh purchases' });
      }
      let candidate = body.state;
      if (!ident.demo) {
        const now = Date.now();
        candidate = replayFarm({
          saved:previous?.state && JSON.parse(JSON.stringify(previous.state)),
          paid, rights, actions:body.state.actions
        }, {now:()=>now});
        if (!candidate) return sendJson(res,409,{error:'Action rejected',revision});
        // Остальные поля входящего снимка нужны только для локального восстановления.
        candidate.music = body.state.music !== false;
        candidate.muted = !!body.state.muted;
        candidate.trackedGoal = body.state.trackedGoal;
      }
      const state = sanitizeState(candidate, ident.demo ? candidate.name : ident.name, paid, rights);
      // Номер грядки сам по себе не отличает новый посев от прежнего.
      state.plots.forEach((plot, i) => {
        const old = previous?.state.plots?.[i];
        if (old?.wateredAt && samePlant(old, plot)) plot.wateredAt = old.wateredAt;
      });
      // В открытой вкладке хозяина ещё нет отметок, оставленных гостем.
      // При изменении состава не переносим их между животными по догадке.
      const herd = previous?.state.animals;
      if (herd?.length === state.animals.length &&
          (previous.state.counters?.animalsBought || 0) === state.counters.animalsBought &&
          herd.every((a, i) => a.type === state.animals[i].type)) {
        state.animals.forEach((a, i) => {
          const last = herd[i].lastPetAt;
          if (last > a.lastPetAt && Date.now() - last < PET_COOLDOWN_MS) a.lastPetAt = last;
        });
      }
      players[ident.id] = { revision:revision+1, lastSaveId:saveId, saveDigest:digest,
        name: state.name, state, updatedAt: Date.now(), isBot: false };
      try { persist(); } catch (error) {
        if (previous) players[ident.id]=previous; else delete players[ident.id];
        throw error;
      }
      return sendJson(res, 200, { ...saveAck(owner, players[ident.id]), ...(!ident.demo && {confirmed:state}) });
    }
    if (p === '/api/leaderboard' && req.method === 'GET') {
      const ident = identify(req, url);
      if (!ident) return sendJson(res, 401, { error: 'bad initData' });
      tendBots();
      // Демо-фермы и Telegram видят только свою группу. Боты по-прежнему в зачёте.
      const prefix = ident.demo ? 'dev-' : 'tg-';
      const rows = Object.entries(players)
        .filter(([id, pl]) => pl.isBot || id.startsWith(prefix))
        .map(([id, pl]) => ({
          id, name: pl.name, level: pl.state.level || 1, xp: totalXp(pl.state), coins: pl.state.coins || 0,
          isBot: !!pl.isBot, me: id === ident.id
        }));
      // При равном опыте стабильная сортировка сохраняет порядок записей в players.
      rows.sort((a, b) => b.xp - a.xp);
      rows.forEach((row, i) => { row.rank = i + 1; });
      const leaderboard = rows.filter(row => row.rank <= 10 || row.me);
      return sendJson(res, 200, { leaderboard, demo: !!ident.demo });
    }
    if (p.startsWith('/api/farm/') && req.method === 'GET') {
      const ident = identify(req,url);
      if (!ident) return sendJson(res,401,{error:'bad initData'});
      const id = decodeURIComponent(p.slice('/api/farm/'.length));
      if (!visibleFarm(ident,id)) return sendJson(res,404,{error:'not found'});
      tendBots();
      const farm = publicFarm(id);
      if (!farm) return sendJson(res, 404, { error: 'not found' });
      return sendJson(res, 200, farm);
    }
    if (p === '/api/help' && req.method === 'POST') {
      const ident = identify(req, url);
      if (!ident) return sendJson(res, 401, { error: 'bad initData' });
      return helpWater(ident, await readBody(req), res);
    }
    if (p === '/api/pet' && req.method === 'POST') {
      const ident = identify(req, url);
      if (!ident) return sendJson(res, 401, { error: 'bad initData' });
      const body = await readBody(req);
      if (!visibleFarm(ident,body.targetId)) return sendJson(res,404,{error:'not found'});
      const target = players[body.targetId];
      if (!target) return sendJson(res, 200, { result: 'error', error: 'Ферма не найдена' });
      const animals = target.state.animals || [];
      const animal = Number.isInteger(body.animalIndex) && animals[body.animalIndex];
      if (!animal) return sendJson(res, 200, { result: 'error', error: 'Животное не найдено' });
      const now = Date.now();
      if (animal.lastPetAt && now - animal.lastPetAt < PET_COOLDOWN_MS) {
        return sendJson(res, 200, { result: 'cooldown' });
      }
      animals[body.animalIndex] = { ...animal, lastPetAt: now };
      try { persist(); } catch (error) {
        animals[body.animalIndex] = animal;
        throw error;
      }
      return sendJson(res, 200, { result: 'happy', type: animal.type });
    }
    if (p.startsWith('/api/')) return sendJson(res, 404, { error: 'unknown endpoint' });

    let rel;
    try { rel = decodeURIComponent(p === '/' ? '/index.html' : p); } catch (e) { rel = '/index.html'; }
    let filePath = null;
    const inPublic = path.normalize(path.join(PUBLIC_DIR, rel));
    if (inPublic.startsWith(PUBLIC_DIR + path.sep) && fs.existsSync(inPublic) && fs.statSync(inPublic).isFile()) {
      filePath = inPublic;
    } else {
      const name = rel.replace(/^\//, '');
      if (['index.html', 'game.js', 'sprites.js', 'style.css'].includes(name)) {
        const fp = path.join(__dirname, name);
        if (fs.existsSync(fp) && fs.statSync(fp).isFile()) filePath = fp;
      }
    }
    if (!filePath) {
      const idx1 = path.join(PUBLIC_DIR, 'index.html');
      const idx2 = path.join(__dirname, 'index.html');
      filePath = fs.existsSync(idx1) ? idx1 : (fs.existsSync(idx2) ? idx2 : null);
    }
    if (!filePath) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('index.html не найден. Загрузите папку public/ в корень репозитория.');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    const stream = fs.createReadStream(filePath);
    stream.on('error', err => { console.error('stream:', err.message); res.end(); });
    stream.pipe(res);
  } catch (e) {
    console.error(e.message);
    sendJson(res, 500, { error: 'server error' });
  }
});
server.listen(PORT, '0.0.0.0', () => {
  console.log('🌻 Весёлая ферма запущена: http://0.0.0.0:' + PORT);
  const hasIndex = fs.existsSync(path.join(PUBLIC_DIR, 'index.html')) || fs.existsSync(path.join(__dirname, 'index.html'));
  if (!hasIndex) console.warn('⚠️  index.html не найден ни в public/, ни в корне.');
});
