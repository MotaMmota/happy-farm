/* «Весёлая ферма» — сервер без зависимостей (чистый Node.js).
   Запуск: node server.js  (порт 3000, BOT_TOKEN — опционально)
   С BOT_TOKEN: проверяет подпись Telegram initData (HMAC-SHA256) — реальные игроки.
   Без BOT_TOKEN: демо-режим для разработки и превью. */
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

if (!BOT_TOKEN) console.log('⚠️  BOT_TOKEN не задан — демо-режим (initData не проверяется). Для продакшена задайте BOT_TOKEN.');

/* ---------- Хранилище ---------- */
let players = {}; // id -> {name, state, updatedAt, isBot}
try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DATA_FILE)) players = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
} catch (e) { console.error('Не удалось прочитать сохранение:', e.message); }

let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFile(DATA_FILE, JSON.stringify(players), err => { if (err) console.error(err.message); });
  }, 1500);
}

/* ---------- Боты-фермеры (чтобы лидерборд жил) ---------- */
function seededRand(seedStr) {
  let seed = 0;
  for (const ch of seedStr) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}
const CROP_KEYS = ['wheat', 'carrot', 'tomato', 'pumpkin', 'strawberry'];
const CROP_UNLOCK = { wheat: 1, carrot: 2, tomato: 3, pumpkin: 5, strawberry: 7 };
const CROP_GROW = { wheat: 20, carrot: 45, tomato: 90, pumpkin: 180, strawberry: 300 };
const ANIMAL_KEYS = ['chicken', 'cow', 'sheep'];
const ANIMAL_UNLOCK = { chicken: 2, cow: 4, sheep: 6 };
function makeBot(id, name, level, xp, coins) {
  const rnd = seededRand(id);
  const unlocked = Math.min(16, 4 + 2 * level);
  const crops = CROP_KEYS.filter(k => CROP_UNLOCK[k] <= level);
  const now = Date.now();
  const plots = Array.from({ length: 16 }, (_, i) => {
    if (i >= unlocked || rnd() < 0.25) return null;
    const crop = crops[Math.floor(rnd() * crops.length)];
    const growMs = CROP_GROW[crop] * 1000;
    const age = rnd() * growMs * 1.2;
    const plantedAt = now - age;
    const wateredAt = rnd() < 0.4 ? plantedAt + age * 0.3 : null;
    return { crop, plantedAt, wateredAt };
  });
  const animals = ANIMAL_KEYS.filter(k => ANIMAL_UNLOCK[k] <= level)
    .slice(0, Math.min(6, level)).map(type => ({ type, fedAt: rnd() < 0.5 ? now - 30000 : null }));
  return {
    name, isBot: true, updatedAt: now,
    state: { v: 1, name, coins, xp, level, plots, animals, barn: {}, counters: {}, questTiers: {}, updatedAt: now }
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

/* ---------- Проверка Telegram initData ---------- */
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
    const dataCheckString = pairs.join('\n');
    const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
    const computed = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
    if (!crypto.timingSafeEqual(Buffer.from(computed, 'hex'), Buffer.from(hash, 'hex'))) return null;
    const authDate = parseInt(params.get('auth_date') || '0', 10);
    if (authDate && Date.now() / 1000 - authDate > 86400) return null; // старше суток
    const user = JSON.parse(params.get('user') || 'null');
    if (!user || !user.id) return null;
    return { id: 'tg-' + user.id, name: user.first_name || 'Фермер' };
  } catch (e) { return null; }
}
function identify(req, url) {
  const initData = req.headers['x-telegram-init-data'];
  const tgIdent = validateInitData(initData);
  if (tgIdent) return tgIdent;
  if (BOT_TOKEN && initData) return null; // подпись есть, но неверная
  // демо-режим
  const uid = url.searchParams.get('uid') || 'demo';
  return { id: 'dev-' + String(uid).slice(0, 40), name: 'Фермер', demo: true };
}

/* ---------- Публичное представление фермы ---------- */
function publicFarm(id) {
  const p = players[id];
  if (!p) return null;
  const s = p.state;
  const now = Date.now();
  const plots = (s.plots || []).map(plot => {
    if (!plot) return null;
    const growMs = (CROP_GROW[plot.crop] || 60) * 1000;
    let elapsed = now - plot.plantedAt;
    if (plot.wateredAt) elapsed = (plot.wateredAt - plot.plantedAt) + 2 * (now - plot.wateredAt);
    const frac = Math.min(1, elapsed / growMs);
    return { crop: plot.crop, stage: frac >= 1 ? 2 : frac >= 0.45 ? 1 : 0, ready: frac >= 1, growing: frac < 1, watered: !!plot.wateredAt };
  });
  return { id, name: p.name, level: s.level || 1, plots, animals: (s.animals || []).map(a => a.type), isBot: !!p.isBot };
}
const totalXp = s => { let t = s.xp || 0; for (let l = 1; l < (s.level || 1); l++) t += 50 * l; return t; };

/* ---------- HTTP ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json' };
function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e6) { reject(new Error('too big')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function sanitizeState(incoming, name) {
  const s = incoming || {};
  const clampInt = (v, min, max) => Math.max(min, Math.min(max, Math.floor(Number(v) || 0)));
  const plots = Array.isArray(s.plots) ? s.plots.slice(0, 16) : [];
  const clean = {
    v: 1,
    name: String(name || s.name || 'Фермер').slice(0, 64),
    coins: clampInt(s.coins, 0, 1e9),
    xp: clampInt(s.xp, 0, 1e9),
    level: clampInt(s.level, 1, 99),
    plots: plots.map(p => {
      if (!p || !CROP_GROW[p.crop]) return null;
      const plantedAt = clampInt(p.plantedAt, 0, Date.now() + 60000);
      let wateredAt = p.wateredAt ? clampInt(p.wateredAt, plantedAt, Date.now() + 60000) : null;
      return { crop: p.crop, plantedAt, wateredAt };
    }),
    animals: (Array.isArray(s.animals) ? s.animals : []).slice(0, 6)
      .filter(a => a && ANIMAL_UNLOCK[a.type])
      .map(a => ({ type: a.type, fedAt: a.fedAt ? clampInt(a.fedAt, 0, Date.now() + 60000) : null })),
    barn: {}, counters: {}, questTiers: {},
    muted: !!s.muted,
    updatedAt: Date.now()
  };
  while (clean.plots.length < 16) clean.plots.push(null);
  for (const k of Object.keys(ITEM_SELL)) clean.barn[k] = clampInt((s.barn || {})[k], 0, 1e6);
  for (const k of ['harvest', 'water', 'egg', 'milk', 'wool', 'earned', 'animalsBought']) clean.counters[k] = clampInt((s.counters || {})[k], 0, 1e9);
  for (const k of ['harvest', 'water', 'egg', 'milk', 'wool', 'earned', 'animalsBought', 'level']) clean.questTiers[k] = clampInt((s.questTiers || {})[k], 0, 999);
  return clean;
}
const ITEM_SELL = { wheat: 12, carrot: 30, tomato: 65, pumpkin: 160, strawberry: 330, egg: 20, milk: 60, wool: 100 };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  try {
    /* --- API --- */
    if (p === '/api/state' && req.method === 'GET') {
      const ident = identify(req, url);
      if (!ident) return sendJson(res, 401, { error: 'bad initData' });
      const me = players[ident.id];
      return sendJson(res, 200, { state: me ? me.state : null, id: ident.id, demo: !!ident.demo });
    }
    if (p === '/api/sync' && req.method === 'POST') {
      const ident = identify(req, url);
      if (!ident) return sendJson(res, 401, { error: 'bad initData' });
      const body = await readBody(req);
      const state = sanitizeState(body.state, ident.demo ? (body.state && body.state.name) : ident.name);
      players[ident.id] = { name: state.name, state, updatedAt: Date.now(), isBot: false };
      persist();
      return sendJson(res, 200, { ok: true, serverTime: Date.now() });
    }
    if (p === '/api/leaderboard' && req.method === 'GET') {
      const ident = identify(req, url);
      const rows = Object.entries(players).map(([id, pl]) => ({
        id, name: pl.name, level: pl.state.level || 1, xp: totalXp(pl.state), coins: pl.state.coins || 0,
        isBot: !!pl.isBot, me: ident ? id === ident.id : false
      }));
      rows.sort((a, b) => b.xp - a.xp);
      const top = rows.slice(0, 10);
      if (ident && !top.some(r => r.me)) {
        const mine = rows.find(r => r.me);
        if (mine) top.push(mine);
      }
      return sendJson(res, 200, { leaderboard: top });
    }
    if (p.startsWith('/api/farm/') && req.method === 'GET') {
      const id = decodeURIComponent(p.slice('/api/farm/'.length));
      const farm = publicFarm(id);
      if (!farm) return sendJson(res, 404, { error: 'not found' });
      return sendJson(res, 200, farm);
    }
    if (p === '/api/help' && req.method === 'POST') {
      const ident = identify(req, url);
      if (!ident) return sendJson(res, 401, { error: 'bad initData' });
      const body = await readBody(req);
      const target = players[body.targetId];
      if (!target) return sendJson(res, 404, { ok: false, error: 'Ферма не найдена' });
      if (body.targetId === ident.id) return sendJson(res, 200, { ok: false, error: 'Свою грядку полей сам 😉' });
      const plot = (target.state.plots || [])[body.plotIndex];
      if (!plot) return sendJson(res, 200, { ok: false, error: 'Грядка пуста' });
      if (plot.wateredAt) return sendJson(res, 200, { ok: false, error: 'Уже полито 💧' });
      plot.wateredAt = Date.now();
      target.updatedAt = Date.now();
      const me = players[ident.id];
      if (me) { me.state.coins = (me.state.coins || 0) + 5; me.state.counters.water = (me.state.counters.water || 0) + 1; }
      persist();
      return sendJson(res, 200, { ok: true, reward: 5 });
    }
    if (p.startsWith('/api/')) return sendJson(res, 404, { error: 'unknown endpoint' });

    /* --- Статика --- */
    let rel;
    try { rel = decodeURIComponent(p === '/' ? '/index.html' : p); } catch (e) { rel = '/index.html'; }
    let filePath = null;
    const inPublic = path.normalize(path.join(PUBLIC_DIR, rel));
    if (inPublic.startsWith(PUBLIC_DIR + path.sep) && fs.existsSync(inPublic) && fs.statSync(inPublic).isFile()) {
      filePath = inPublic;
    } else {
      // запасной вариант: файлы игры лежат в корне репозитория (плоская загрузка на GitHub)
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
  if (!hasIndex) console.warn('⚠️  index.html не найден ни в public/, ни в корне. Загрузите папку public/ в репозиторий!');
});
