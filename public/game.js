/* «Весёлая ферма» — игровая логика. Работает в Telegram Mini App и в обычном браузере (демо). */
'use strict';

/* ================= КОНФИГ ================= */
const upgradeCost = (key, lvl) => UPGRADES[key].prices[lvl];
const PASTURE_BASE = 6;
const pastureMax = () => PASTURE_BASE + (S.upgrades.barn || 0);
const WATER_REGEN_MS = WATER.interval;
const waterMax = () => rights.tank || rights.bundle ? WATER.premium : WATER.caps[S.upgrades.tank||0];
const hasHelper = () => rights.helper || rights.bundle;
const waterLabel = () => rights.bundle ? '∞' : S.water.n + '/' + waterMax();
const STARTER_PRICES = [30, 80, 130, 180];
const STARTER_SIZE = 2 + STARTER_PRICES.length;
// Черновые цены за каждую грядку в паре, в порядке покупки.
const FIELD_EXPANSIONS = [
  { level: 4,  prices: [300, 400] },
  { level: 6,  prices: [600, 800] },
  { level: 8,  prices: [1400, 1800] },
  { level: 10, prices: [2200, 2600] },
  { level: 12, prices: [3000, 3400] },
  { level: 15, prices: [3800, 4200] },
  { level: 18, prices: [4800, 5400] },
  { level: 21, prices: [6100, 6800] },
  { level: 25, prices: [7600, 8500] }
];
const PLOT_OFFERS = [
  ...STARTER_PRICES.map(price => ({ level: 1, price })),
  ...FIELD_EXPANSIONS.flatMap(({ level, prices }) => prices.map(price => ({ level, price })))
];
const FIELD_SIZE = 2 + PLOT_OFFERS.length;
const LEGACY_SIZE = 16;
const WHEAT_GOAL = 4;
const legacyPlots = lvl => Math.min(LEGACY_SIZE, 4 + 2 * lvl);
const xpToNext = lvl => 50 * lvl;
const UNLOCK_TEXT = {
  2: 'Морковь, картофель и мельница!',
  3: 'Сад, пекарня, томаты, капуста и кролики!',
  4: 'Кормоцех, молочная, кукуруза, свёкла и коровы!',
  5: 'Пруд, кухня, груша, тыква, лук и свиньи!',
  6: '🍆 Баклажаны и 🐑 овцы!',
  7: '🍓 Клубника и 🐐 козы!',
  8: '🌻 Подсолнухи и маслобойня в разделе «Цеха»!'
};

const QUEST_TRACKS = [
  { key:'batches', name:'Забери партии продукции', unit:'шт.', targets:[2,8,24], coins:30, xp:12, unlock:2 },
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
  coins: Math.round(track.coins * (1 + tier)),
  xp: Math.round(track.xp * Math.pow(2, tier))
});

// Бонусы и покупки за Stars добавляются в конец поля в порядке получения.
const PLOT_ACHIEVEMENTS = [
  { id: 'plot_harvest', name: 'Богатый урожай', emoji: '🌾', desc: 'Собери урожай любых культур', key: 'harvest', target: 100 },
  { id: 'plot_feed', name: 'Заботливый хозяин', emoji: '🐔', desc: 'Покорми животных', key: 'feed', target: 50 }
].map(a => ({ ...a, plot: true, check: () => S.counters[a.key] >= a.target }));
const ACHIEVEMENTS = [
  ...PLOT_ACHIEVEMENTS,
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

function rollChallenge() {
  return currentChallenge(S);
}
function challengeInfo() {
  const c = rollChallenge();
  const def = CHALLENGE_TYPES.find(t => t.key === c.type);
  return { c, def, val: Math.min(S.challengeCount || 0, def.target) };
}
function bumpChallenge(key, n) {
  advanceChallenge(S, key, n);
}

const standalone = typeof location === 'undefined' || location.protocol === 'file:';
const telegramApp = () => typeof window !== 'undefined' && window.Telegram?.WebApp;
const tg = standalone ? null : telegramApp();
const initData = tg?.initData || '';
const tgUser = tg?.initDataUnsafe?.user;
const launchUserId = tgUser?.id;
const inTelegram = !!initData || !!tgUser || (!standalone && /[?#&]tgWebAppData=/.test(location.href));
function haptic(kind) {
  try {
    if (!tg || !tg.HapticFeedback) return;
    if (kind === 'success' || kind === 'error' || kind === 'warning') tg.HapticFeedback.notificationOccurred(kind);
    else tg.HapticFeedback.impactOccurred(kind || 'light');
  } catch (e) {}
}

function freshState() {
  const counters = { harvest: 0, feed: 0, water: 0, egg: 0, down: 0, milk: 0, truffle: 0, wool: 0, goatmilk: 0, earned: 0, animalsBought: 0 };
  const questTiers = {};
  QUEST_TRACKS.forEach(t => { questTiers[t.key] = 0; });
  return {
    v: 1,
    name: tgUser ? (tgUser.first_name || 'Фермер') : 'Фермер',
    coins: 50, xp: 0, level: 1,
    ownedPlots: 2, wheatCollected: 0, starterClaimed: false, trackedGoal: null,
    plots: Array.from({ length: FIELD_SIZE }, () => null),
    animals: [],
    ...restoreEconomy({}), barn: {}, counters, questTiers,
    upgrades: { tank: 0, fert: 0, can: 0, market: 0, barn: 0 },
    water: { n: WATER.caps[0], t: Date.now() },
    muted: false, music: true,
    lastDaily: 0,
    achievementsClaimed: {},
    giftsSent: {},
    challenge: null,
    challengeCount: 0,
    updatedAt: 0
  };
}

// В старом сохранении право на грядки определял уровень. Пустые ячейки
// тоже принадлежали игроку, а посадки нельзя сдвигать при переносе.
function restoreState(raw, paid = raw.starPlots) {
  const defaults = freshState();
  const state = { ...defaults, ...raw, ...restoreEconomy(raw) };
  for (const key of ['water', 'upgrades', 'counters', 'questTiers']) {
    state[key] = { ...defaults[key], ...raw[key] };
  }
  const legacy = !Number.isInteger(raw.ownedPlots);
  if (legacy) {
    state.ownedPlots = legacyPlots(state.level);
    state.starterClaimed = state.animals.length > 0 || state.counters.animalsBought > 0;
    state.wheatCollected = Math.min(WHEAT_GOAL, state.barn.wheat || 0);
  }
  state.ownedPlots = Math.min(FIELD_SIZE, Math.max(2, state.ownedPlots));
  const plots = Array.isArray(raw.plots) ? raw.plots : [];
  const bonuses = PLOT_ACHIEVEMENTS.filter(a => state.achievementsClaimed[a.id]).length;
  state.starPlots = Number.isInteger(paid) && paid >= 0 && paid <= 3 ? paid : 0;
  state.plots = Array.from({ length: FIELD_SIZE + bonuses + state.starPlots }, (_, i) => plots[i] || null);
  state.plots.forEach((plot, i) => {
    if (plot && i < FIELD_SIZE) state.ownedPlots = Math.max(state.ownedPlots, i + 1);
  });
  grantStarter(state);
  return state;
}
let rights = {};
let S = freshState();
// Общие happyfarm_v1 и happyfarm_conflict не содержат владельца.
// Оставляем их на месте для отдельного восстановления, даже при первом входе.
let scope = standalone ? 'offline' : null;
const trial = standalone && typeof document !== 'undefined' && document.documentElement?.dataset?.trial;
if (/^(0[1-9]|10)$/.test(trial)) scope = 'offline:trial:' + trial;
const saveKey = () => 'happyfarm_v1:' + scope;
const conflictKey = () => 'happyfarm_conflict:' + scope;
function loadOffline() {
  try {
    const raw = localStorage.getItem(saveKey());
    if (raw !== null) {
      const saved = JSON.parse(raw);
      if (saved?.v !== 1) throw new Error('Неизвестный формат');
      S = restoreState(saved);
    }
  } catch {
    storageFailed = true;
    $('app').style.display = 'none';
    saveNotice('Не удалось прочитать сохранение. Проверь доступ к памяти устройства. Не очищай данные игры.',
      'Повторить', loadOffline);
    return;
  }
  storageFailed = false;
  saveNotice();
  $('app').style.display = '';
  renderAll();
}

let revision, syncing = null, loadNumber = 0, sessionEnded = false;
let checkingServer = !standalone, dirty = false, syncTimer = null, flushTimer = null;
let draft = null, retryNeeded = false, storageFailed = false;
const pendingPrefix = () => 'happyfarm_pending:' + scope + ':';
const reviewKey = () => 'happyfarm_review:' + scope;
function newSaveId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,'0')).join('');
}
function saveNotice(text, label, action) {
  const notice = $('save-status');
  notice.hidden = !text;
  notice.textContent = text || '';
  if (!label) return;
  const button = document.createElement('button');
  button.className = 'btn small green';
  button.textContent = label;
  button.onclick = () => { if (currentSession()) action(); };
  notice.appendChild(button);
}
function showReview() {
  if (!localStorage.getItem(reviewKey())) return saveNotice();
  saveNotice('Версии фермы разошлись. Открыта серверная. Обе копии сохранены на этом устройстве. Спорные действия не перенесены. Не очищай данные игры.',
    'Понятно', () => { localStorage.removeItem(reviewKey()); saveNotice(); });
}
function canPlay() {
  return currentSession() && !checkingServer && !syncing && !retryNeeded && !storageFailed;
}
// Вкладки одного браузера могут заметить устаревшую ферму ещё до расхода.
// Для разных устройств окончательную проверку всё равно делает /api/sync.
function canStartAction() {
  if (!canPlay()) return false;
  if (standalone) return true;
  let cached;
  try { cached = JSON.parse(localStorage.getItem(saveKey())); }
  catch { storageError(); return false; }
  if (cached?.revision > revision || (cached?.pendingSync && cached.saveId !== draft?.saveId)) {
    if (dirty) syncToServer();
    else {
      checkingServer = true;
      saveNotice('В другом окне есть изменения. Действие не выполнено. Заверши игру в другом окне и обнови ферму.',
        'Обновить ферму', () => loadFromServer());
    }
    return false;
  }
  return true;
}
function storageError() {
  storageFailed = true;
  clearTimeout(syncTimer);
  clearTimeout(flushTimer);
  saveNotice('Не удалось записать копию на устройстве. Не закрывай игру. Освободи место без очистки данных фермы.',
    'Повторить', () => {
      storageFailed = false;
      if (standalone) { saveNotice(); save(); }
      else if (checkingServer || !S.pendingSync) loadFromServer();
      else { save(); if (!storageFailed) syncToServer(); }
    });
}
// У каждого снимка свой ключ. Общий кэш профиля может обновить другая вкладка.
function keepDraft() {
  const old = draft;
  if (inTelegram) S.actions ??= [];
  S.pendingSync = true;
  S.revision = revision;
  S.saveId = newSaveId();
  const raw = JSON.stringify(S);
  localStorage.setItem(pendingPrefix() + S.saveId, raw);
  draft = JSON.parse(raw);
  // Новый снимок уже записан. Если кэш не поместится, прежний черновик
  // этой вкладки не должен вернуться как отдельное спорное действие.
  if (old?.saveId) localStorage.removeItem(pendingPrefix() + old.saveId);
  try { localStorage.setItem(saveKey(), raw); }
  catch (error) {
    if (old?.saveId && JSON.parse(localStorage.getItem(saveKey()))?.saveId === old.saveId) {
      localStorage.removeItem(saveKey());
    }
    throw error;
  }
  dirty = true;
}
function cacheConfirmed() {
  const cached = JSON.parse(localStorage.getItem(saveKey()));
  if (cached?.revision > revision || (cached?.pendingSync && cached.saveId !== draft?.saveId)) return;
  localStorage.setItem(saveKey(), JSON.stringify(S));
}
function archiveConflict(local, data) {
  // Не затираем предыдущие споры и сохраняем серверную копию именно на момент сравнения.
  const key = conflictKey() + ':' + (local.saveId || newSaveId());
  if (!localStorage.getItem(key)) {
    localStorage.setItem(key, JSON.stringify({ local, server: { revision:data.revision, state:data.state } }));
  }
  if (!localStorage.getItem(conflictKey())) localStorage.setItem(conflictKey(), JSON.stringify(local));
  localStorage.setItem(reviewKey(), key);
}
let starOffer = { count: 0, price: 25, enabled: false }, buyingPlot = false;
function showLogin(message) {
  $('app').style.display = 'none';
  const notice = document.createElement('div');
  notice.className = 'modal';
  notice.textContent = message;
  $('modal-root').replaceChildren(notice);
  $('modal-root').classList.add('open');
}
// Одна страница обслуживает один вход. Старые таймеры и ответы не могут
// использовать данные нового входа даже при смене аккаунта без перезагрузки.
function currentSession() {
  if (standalone) return true;
  if (sessionEnded) return false;
  const app = telegramApp();
  if ((app?.initData || '') === initData && app?.initDataUnsafe?.user?.id === launchUserId) return true;
  sessionEnded = true;
  clearTimeout(syncTimer);
  clearTimeout(flushTimer);
  scope = null;
  checkingServer = true;
  dirty = false;
  saveNotice();
  $('toast-root').replaceChildren();
  $('levelup-root').classList.remove('show');
  showLogin('Аккаунт изменился. Открой ферму заново.');
  return false;
}
function confirmedScope(data) {
  if (!data || typeof data.id !== 'string' || !data.id) return null;
  if (!inTelegram) return data.demo === true ? 'demo:' + data.id : null;
  if (data.demo !== false) return null;
  // Подсказка из запуска позволяет отвергнуть чужой ответ. Доступ даёт только сервер.
  const user = JSON.parse(new URLSearchParams(initData).get('user'));
  if (!user?.id || data.id !== 'tg-' + user.id || (launchUserId != null && user.id !== launchUserId)) return null;
  return 'telegram:' + data.id;
}
function save(...action) {
  if (!scope || !canPlay()) return;
  if (inTelegram && action.length) (S.actions ??= []).push(action);
  S.updatedAt = Date.now();
  if (standalone) {
    try { localStorage.setItem(saveKey(), JSON.stringify(S)); }
    catch { storageError(); }
    return;
  }
  if (!dirty) flushTimer = setTimeout(syncToServer, inTelegram ? 600 : 15000);
  try { keepDraft(); } catch { return storageError(); }
  clearTimeout(syncTimer);
  const fishing = action[0] === 'cast' || action[0] === 'strike';
  syncTimer = setTimeout(syncToServer, inTelegram ? (fishing ? 0 : 150) : 1200);
}

function apiHeaders() {
  const h = { 'Content-Type': 'application/json' };
  if (inTelegram) h['X-Telegram-Init-Data'] = initData;
  return h;
}
let wakeToastShown = false;
async function apiFetch(path, opts, timeoutMs) {
  if (standalone || !currentSession() || (inTelegram && !initData)) throw new Error('Нет подключения к аккаунту');
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs || 15000);
  try {
    const res = await fetch(path, Object.assign({ signal: ctrl.signal }, opts || {}));
    if (!res.ok) throw Object.assign(new Error('HTTP ' + res.status),{status:res.status});
    const data = await res.json();
    if (!currentSession()) throw new Error('Вход изменился');
    return data;
  } finally { clearTimeout(t); }
}
async function wakeFetch(path, opts) {
  try {
    return await apiFetch(path, opts, 12000);
  } catch (e) {
    if (standalone || !currentSession() || e.status === 401 || (inTelegram && !initData)) throw e;
    if (!wakeToastShown) { wakeToastShown = true; toast('🌐 Сервер просыпается, подожди чуть-чуть…', 4000); }
    return await apiFetch(path, opts, 75000);
  }
}
async function syncToServer() {
  if (standalone || !scope || checkingServer || storageFailed || !currentSession()) return;
  if (syncing) return syncing;
  if (!dirty || !draft) return;
  clearTimeout(syncTimer);
  clearTimeout(flushTimer);
  const request = loadNumber;
  const sent = draft;
  const help = sent.pendingHelp;
  const body = JSON.stringify({ ...(help || { state:sent }), revision:sent.revision, owner:scope, saveId:sent.saveId });
  // Во время отправки снимок неизменен. Повторяем его целиком, не выполняя действие заново.
  const noticeTimer = setTimeout(() => {
    if (request === loadNumber && currentSession()) saveNotice('Сохраняем ферму…');
  }, inTelegram ? 500 : 0);
  syncing = apiFetch(help ? '/api/help' : '/api/sync', {method:'POST', headers:apiHeaders(), body, keepalive:true}, 20000)
    .then(data => {
      if (request !== loadNumber || !currentSession()) return;
      const denied = help && data.ok === false;
      if (data.owner !== scope || data.saveId !== sent.saveId || (!denied && data.ok !== true) ||
          data.revision !== sent.revision + (denied ? 0 : 1)) throw new Error('Неверное подтверждение');
      if (inTelegram && !help) {
        if (data.confirmed?.v !== 1 || missingPurchases(data.confirmed,starOffer.count,rights))
          throw new Error('Нет подтверждения игровых действий');
        S = restoreState(data.confirmed, starOffer.count);
        if (S.cast && sent.actions?.some(([op])=>op==='cast')) setFishingClock(data.serverTime);
      }
      if (help && !denied) {
        // Сервер уже списал воду и выдал награду. Не повторяем эти действия здесь.
        const { coins, water, counters, challenge, challengeCount } = data.state || {};
        if (![coins, water?.n, water?.t, counters?.water, challengeCount].every(Number.isSafeInteger) ||
            !challenge || missingPurchases({ ...S, water }, starOffer.count, rights)) {
          return loadFromServer(true);
        }
        Object.assign(S, { coins, water, challenge, challengeCount });
        S.counters.water = counters.water;
      }
      for (const mark of data.watered || []) {
        const plot = S.plots[mark.index];
        if (plot && plot.crop === mark.crop && plot.plantedAt === mark.plantedAt) plot.wateredAt = mark.wateredAt;
      }
      revision = S.revision = data.revision;
      delete S.pendingSync;
      delete S.saveId;
      delete S.pendingHelp;
      delete S.actions;
      dirty = retryNeeded = false;
      try {
        cacheConfirmed();
        localStorage.removeItem(pendingPrefix() + sent.saveId);
        draft = null;
        showReview();
      } catch { return storageError(); }
      if (help) {
        if (denied) toast(data.error);
        else {
          SFX.water(); haptic('success');
          toast('💧 Спасибо за помощь! +' + data.reward + ' 🪙');
          updateHud(); renderQuests();
        }
        if ($('modal-root').querySelector('.visit-grid')) visitFarm(help.targetId);
      }
    }).catch(error => {
      clearTimeout(noticeTimer);
      if (request !== loadNumber || !currentSession()) return;
      if (error.status === 409) return loadFromServer(true);
      retryNeeded = true;
      syncTimer = setTimeout(syncToServer, 15000);
      saveNotice('Сервер не подтвердил запись. Копия на устройстве. Проверь сеть и повтори сохранение или открой ферму заново здесь.',
        'Повторить сохранение', syncToServer);
    }).finally(() => {
      clearTimeout(noticeTimer);
      syncing = null;
      if (inTelegram && !help && request === loadNumber && canPlay()) {
        if (sent.cast && sent.actions?.some(([op])=>op==='strike')) {
          const fish = sent.cast.key;
          lakeResult = fishingResult(fish, S.barn[fish] > (sent.barn[fish] || 0));
        }
        renderAll();
      }
    });
  return syncing;
}

// После перезапуска ищем только снимки подтверждённого владельца.
// До появления отдельных ключей черновик мог лежать только в кэше профиля.
function pendingCopies(cached) {
  const copies = new Map();
  if (cached?.pendingSync) copies.set(cached.saveId, cached);
  const prefix = pendingPrefix();
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(prefix)) continue;
    const item = JSON.parse(localStorage.getItem(key));
    if (item?.v === 1 && item.pendingSync && key === prefix + item.saveId) copies.set(item.saveId, item);
  }
  return [...copies.values()];
}

// Только копия из ключа подтверждённого Telegram-аккаунта. Общие старые
// сохранения, демо и платные права сюда не переносятся.
function offerRecovery(data, local, request) {
  if (!inTelegram || !data.recovery || data.state || data.revision !== 0 || !scope) return;
  const owner = scope;
  const copy = local.filter(s=>s?.v===1 && s.revision>0)
    .sort((a,b)=>b.revision-a.revision || b.updatedAt-a.updatedAt)[0];
  if (!copy || copy.pendingHelp || missingPurchases(copy,0,{})) return;
  const detail = 'Уровень '+copy.level+' · '+copy.coins+' монет · '+copy.ownedPlots+' грядок';
  const active = () => request===loadNumber && currentSession() && scope===owner;
  const check = () => loadFromServer();
  function preview() {
    saveNotice('На телефоне есть копия от '+new Date(copy.updatedAt).toLocaleString('ru-RU')+
      '. '+detail+'. На сервере фермы нет. Отправь копию для проверки. Она останется на телефоне.',
      'Передать копию', submit);
    const retry = document.createElement('button');
    retry.className = 'btn small plain';
    retry.textContent = 'Проверить снова';
    retry.onclick = () => { if (active()) check(); };
    $('save-status').appendChild(retry);
  }
  async function submit() {
    if (!active()) return;
    saveNotice('Сохраняем копию для проверки…');
    try {
      const result = await wakeFetch('/api/recovery', {method:'POST', headers:apiHeaders(),
        body:JSON.stringify({owner,state:copy})});
      if (!active()) return;
      if (result.owner!==owner || !/^\d{10}$/.test(result.ticket)) throw new Error('Invalid ticket');
      saveNotice('Копия сохранена. Номер заявки '+result.ticket+'. '+detail+
        '. После подтверждения нажми «Проверить снова». Не очищай данные игры.',
        'Проверить снова', check);
    } catch (e) {
      if (!active()) return;
      const issue = e.status===422 ? 'Проверь состав копии.' :
        e.status===409 ? 'На сервере уже есть запись.' : 'Сервер не подтвердил передачу.';
      saveNotice(issue+' Копия осталась на телефоне. Не очищай данные игры.', 'Проверить снова', check);
    }
  }
  preview();
}
async function loadFromServer(conflict = false) {
  if (standalone || !currentSession()) return;
  if (syncing && !conflict) return syncing;
  const request = ++loadNumber;
  checkingServer = true;
  clearTimeout(syncTimer);
  clearTimeout(flushTimer);
  saveNotice();
  showLogin('🌻 Загружаем ферму…');
  let data;
  try {
    data = await wakeFetch('/api/state', { headers: apiHeaders() });
    if (request !== loadNumber || !currentSession()) return;
    const owner = confirmedScope(data);
    if (!owner || (scope && owner !== scope) || !Number.isSafeInteger(data.revision) ||
        data.revision < 0 || (data.state !== null && data.state?.v !== 1)) {
      throw new Error('Не удалось подтвердить сохранение');
    }
    scope = owner;
  } catch (e) {
    if (request !== loadNumber || !currentSession()) return;
    showLogin('Не удалось подтвердить вход. Повторим через 30 секунд.');
    setTimeout(() => {
      if (request === loadNumber) loadFromServer(conflict);
    }, 30000);
    return;
  }

  try {
    const cached = JSON.parse(localStorage.getItem(saveKey()));
    const copies = draft ? [draft] : pendingCopies(cached);
    // Задержавшийся ответ или старая резервная копия не должны откатывать
    // уже подтверждённое сохранение. Оставляем локальную версию на месте.
    const local = [cached, ...copies];
    const older = local.some(item => item?.revision > data.revision);
    if (older || [data.state, ...local].some(item => missingPurchases(item, data.stars?.count ?? 0, data.rights || {}))) {
      closeModal();
      const reason = older ? 'На устройстве есть более новая версия фермы.' : 'Сервер не подтвердил все покупки.';
      saveNotice(reason + ' Игра приостановлена. Не очищай данные игры.',
        'Проверить снова', () => loadFromServer(conflict));
      if (older) offerRecovery(data,local,request);
      return;
    }
    starOffer = data.stars || starOffer;
    rights = data.rights || {};
    revision = data.revision;
    retryNeeded = dirty = false;
    // Даже при потере ответа сервер помнит, какой снимок принял.
    const pending = copies.filter(item => !(item.saveId && item.saveId === data.lastSaveId &&
      item.revision + 1 === revision && data.state));
    const resume = !conflict && pending.length === 1 && pending[0].pendingSync && pending[0].revision === revision &&
      (!inTelegram || Array.isArray(pending[0].actions));
    if (!resume) {
      for (const item of pending) archiveConflict(item, data);
      if (pending.length && !data.state) {
        showLogin('Серверная ферма не найдена. Копии сохранены. Не очищай данные игры. Проверь вход и открой ферму заново.');
        return;
      }
    }
    draft = resume ? pending[0] : null;
    S = restoreState(draft || data.state || freshState(), starOffer.count);
    if (inTelegram) setFishingClock(data.serverTime);
    lakeResult = '';
    S.revision = revision;
    if (resume && draft.saveId) dirty = true;
    else if (resume || !data.state) keepDraft();
    else {
      delete S.pendingSync;
      delete S.saveId;
      if (!cached?.pendingSync || copies.some(item => item.saveId === cached.saveId)) {
        localStorage.setItem(saveKey(), JSON.stringify(S));
      }
    }
    for (const item of copies) {
      if (item.saveId && item.saveId !== draft?.saveId) localStorage.removeItem(pendingPrefix() + item.saveId);
    }
  } catch { return storageError(); }
  checkingServer = false;
  closeModal();
  $('app').style.display = '';
  if (dirty) syncToServer();
  else showReview();
  renderAll();
  if (!dirty && !localStorage.getItem(reviewKey())) toast('☁️ Прогресс загружен с сервера');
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
  const unlocked = legacyPlots(farmer.level);
  const cropKeys = Object.keys(CROPS).filter(k => CROPS[k].unlock <= farmer.level);
  const plots = Array.from({ length: LEGACY_SIZE }, (_, i) => {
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

function refill(at) {
  refillWater(S.water, waterMax(), at);
}
// Only planted crops create work. Jump directly to a refill or a pending visit.
function nextDry(at) {
  return S.plots.findIndex((p,i)=>p && ownsPlot(i) && !p.wateredAt && p.plantedAt<=at && !cropProgress(p,at).ready);
}
function regenWater() {
  if (!canPlay()) return;
  const now=Date.now(), h=S.helper;
  let count=0;
  if (hasHelper() && h.on) {
    if (h.next && h.next <= now && !canStartAction()) return;
    if (!h.next) h.next=now+WATER.step;
    while (h.next<=now) {
      const i=nextDry(h.next);
      if (i<0) { h.next=0; break; }
      refill(h.next);
      if (!rights.bundle && !S.water.n) {
        h.next=Math.max(h.next+1,S.water.t+WATER_REGEN_MS);
        continue;
      }
      if (!rights.bundle) S.water.n--;
      S.plots[i].wateredAt=h.next;
      if (Math.floor(h.next/DAILY_MS)===challengePeriod()) bumpChallenge('water',1);
      count++;
      h.next+=WATER.step;
    }
  }
  refill(now);
  if (count) {
    S.counters.water+=count;
    gainXp(count);
    save(); renderQuests();
  }
}
function toggleHelper() {
  if (!hasHelper()) return;
  regenWater();
  S.helper.on=!S.helper.on;
  S.helper.next=S.helper.on?Date.now()+WATER.step:0;
  save('helper');
}
function renderHelper(now) {
  const el=$('helper');
  el.hidden=!hasHelper();
  $('cottage').hidden=el.hidden;
  if (el.hidden) return;
  const i=S.helper.on && (rights.bundle || S.water.n) ? nextDry(now) : -1;
  const target=i<0?null:$('plot-'+i);
  const x=target?target.offsetLeft+target.offsetWidth*0.12:32;
  const y=target?target.offsetTop+target.offsetHeight*0.36:-40;
  el.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
  el.classList.toggle('busy',i>=0);
  const pouring=i>=0 && S.helper.next>now && S.helper.next-now<850;
  el.classList.toggle('pouring',pouring);
}
function openWater() {
  regenWater();
  let html='<h3>💧 Вода · '+waterLabel()+'</h3><div class="hint">+1 каждые 15 мин до предела. Полив ускоряет рост в '+waterMult()+' раза.</div>';
  if (hasHelper()) html+=zoneRow('Помощник',!S.helper.on?'Отдыхает':!rights.bundle&&!S.water.n?'Ждёт воду':'Поливает по очереди',zoneButton('toggle-helper','',S.helper.on?'Выключить':'Включить'));
  html+='<div class="section-title">Постоянные улучшения</div><div class="hint">Тестовые цены. Оплата отключена.</div>';
  for (const [k,p] of Object.entries(PREMIUM)) {
    const price=priceFor(k,rights);
    html+=zoneRow(p.name,price && price<p.price?'С учётом прошлых покупок':'',price?price+' ⭐':'✓');
  }
  html+=zoneButton('open-shop','','Улучшения');
  showZone(html);
}
const waterLeftMs = () => Math.max(0, WATER_REGEN_MS - (Date.now() - S.water.t));
function useWater() {
  regenWater();
  if (rights.bundle) return true;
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
  return sprite + '-' + (ready ? 4 : stage + 1);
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
function levelNews(level) {
  const news = [];
  if (UNLOCK_TEXT[level]) news.push(UNLOCK_TEXT[level]);
  else {
    for (const tree of Object.values(TREES)) if (tree.unlock===level) news.push(tree.tree);
    for (const r of Object.values(RECIPES)) if (r.unlock===level)
      news.push(r.name + (r.goal>S.sunStep ? ' после поставки №'+r.goal : ''));
  }
  const land = FIELD_EXPANSIONS.find(step=>step.level===level);
  if (land) news.push('Можно купить ещё '+land.prices.length+' грядки');
  return news.join(' · ');
}
function nextUnlock() {
  for (let level=S.level+1;level<=FIELD_EXPANSIONS.at(-1).level;level++) {
    const news = levelNews(level);
    if (news) return 'Ур. '+level+' · '+news;
  }
  if (S.ownedPlots<FIELD_SIZE) return 'Расширение поля · '+S.ownedPlots+' из '+FIELD_SIZE+' грядок';
  if (S.sunStep<SUN_GOALS.length) return 'Поставка · '+SUN_GOALS[S.sunStep].name;
  return '';
}
function gainXp(n) {
  if (n <= 0) return;
  S.xp += n;
  const previousLevel = S.level;
  while (S.xp >= xpToNext(S.level)) {
    S.xp -= xpToNext(S.level);
    S.level++;
    S.coins += 25;
  }
  if (S.level>previousLevel && !replaying) {
    SFX.levelup(); haptic('success');
    if (typeof Workshops !== 'undefined') Workshops.levelUp(previousLevel);
    const root = $('levelup-root');
    const news = [];
    for (let l=previousLevel+1;l<=S.level;l++) if (levelNews(l)) news.push(levelNews(l));
    root.innerHTML = '<div class="levelup-card"><div class="big">⭐ Уровень ' + S.level + '!</div>' +
      '<div class="small">' + (news.join('<br>') || nextUnlock() || 'Так держать!') +
      '<br>Бонус +' + 25*(S.level-previousLevel) + ' 🪙</div></div>';
    root.classList.add('show');
    setTimeout(() => root.classList.remove('show'), 2600);
    renderFarm(); renderAnimals(); renderQuests();
  }
  updateHud();
}
const questProgressValue = track => track.direct ? S.level : (S.counters[track.key] || 0);

function plotOffer(i) {
  const { level, price } = PLOT_OFFERS[i - 2];
  if (S.level < level) return { level, reason: 'Нужен уровень ' + level, reserve: 0 };
  if (i !== S.ownedPlots) return { price, reason: 'Сначала №' + (S.ownedPlots + 1), reserve: 0 };
  // Резерв этапа 1. Для шестой оставляем на все шесть посевов.
  let reserve = 0;
  if (i < STARTER_SIZE) {
    const planted = i === STARTER_SIZE - 1 ? 0 : S.plots.slice(0, FIELD_SIZE).filter(Boolean).length;
    reserve = (i + 1 - planted) * CROPS.wheat.seed;
  }
  if (i>=STARTER_SIZE && S.coins>=price && !canSpend(price)) reserve=CROPS.wheat.seed;
  let reason = '';
  if (i < STARTER_SIZE && !S.counters.harvest) reason = 'Собери урожай';
  else if (S.coins < price + reserve) reason = 'Ещё ' + (price + reserve - S.coins) + ' 🪙';
  return { price, reserve, reason };
}

function ownsPlot(i) {
  return i >= 0 && (i < S.ownedPlots || (i >= FIELD_SIZE && i < S.plots.length));
}

function tapPlot(i) {
  if (!canStartAction()) return;
  regenWater();
  if (!Number.isInteger(i) || i < 0 || i >= S.plots.length) return;
  if (!ownsPlot(i)) {
    const { price, reserve, reason } = plotOffer(i);
    if (reason) {
      toast(reason + (reserve && S.counters.harvest ? ' · оставь ' + reserve + ' 🪙 на посев' : ''));
      return;
    }
    S.coins -= price;
    S.ownedPlots++;
    SFX.coin(); haptic('success');
    toast('Грядка №' + (i + 1) + ' открыта! Осталось ' + S.coins + ' 🪙');
    save('land', i); renderAll();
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
    if (plot.crop === 'wheat') S.wheatCollected++;
    const granted = grantStarter(S);
    bumpChallenge('harvest', 1);
    S.plots[i] = null;
    gainXp(def.xp);
    SFX.harvest(); haptic('medium');
    toast(def.emoji + ' +1 ' + def.name + ' в амбар · +' + def.xp + ' опыта');
    if (granted) {
      renderAnimals();
      toast('🐔 Животноводство открыто! Оставь 1 пшеницу для курицы');
    }
    save('harvest', i); renderPlot(i); renderQuests();
  } else if (!plot.wateredAt) {
    if (!useWater()) return;
    plot.wateredAt = Date.now();
    S.counters.water++;
    bumpChallenge('water', 1);
    gainXp(1);
    SFX.water(); haptic('light');
    toast('💧 Полито! Растёт в ' + waterMult() + ' раза быстрее · вода: ' + waterLabel());
    save('water', i); renderPlot(i); renderQuests();
  } else {
    toast('⏳ ' + CROPS[plot.crop].name + ': ещё ' + fmtTime(p.left));
  }
}
function plantSeed(i, cropKey, own=false) {
  if (!canStartAction()) return;
  if (!ownsPlot(i) || S.plots[i]) return;
  const def = CROPS[cropKey];
  if (S.level < def.unlock) { SFX.error(); toast('🔒 Откроется на уровне ' + def.unlock); return; }
  if (own && (cropKey!=='sunflower' || !S.barn.sowing)) return false;
  if (!own && S.coins < def.seed) { SFX.error(); haptic('warning'); toast('Не хватает монет! Продай урожай в амбаре 📦'); return; }
  regenWater();
  if (hasHelper() && S.helper.on && nextDry(Date.now())<0) S.helper.next=Date.now()+WATER.step;
  if (own) S.barn.sowing--; else S.coins -= def.seed;
  S.plots[i] = { crop: cropKey, plantedAt: Date.now(), wateredAt: null };
  SFX.plant(); haptic('light');
  closeModal(); save('seed', i, cropKey, own); renderPlot(i); updateHud();
}
function feedAnimal(idx, useMix=false) {
  const a = S.animals[idx]; if (!a || a.fedAt) return;
  const def = ANIMALS[a.type];
  const food=useMix ? ALT_FEED[a.type] : def.feed;
  if (!food || !(S.barn[food] > 0)) {
    toast('Нужно: ' + feedInfo(def));
    if (RECIPES[def.feed]) openWorkshop('Кормоцех');
    return;
  }
  S.barn[food]--;
  a.fedAt = Date.now();
  S.counters.feed++;
  bumpChallenge('feed', 1);
  SFX.animal(a.type); haptic('light');
  toast(def.emoji + ' Ням! Продукт будет через ' + fmtTime(def.produce));
  save('feed', idx, useMix); renderAnimals(); updateHud();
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
  save('collect', idx); renderAnimals(); renderQuests();
}
function buyAnimal(type) {
  if (!S.starterClaimed) return showGoal('starter');
  const def = ANIMALS[type];
  if (S.level < def.unlock) { SFX.error(); toast('🔒 Откроется на уровне ' + def.unlock); return; }
  if (S.animals.length >= pastureMax()) { SFX.error(); toast('Пастбище заполнено (' + pastureMax() + ' мест)'); return; }
  if (!canSpend(def.cost)) { SFX.error(); haptic('warning'); toast('Не хватает монет или запаса на посев'); return; }
  S.coins -= def.cost;
  S.animals.push({ type, fedAt: null });
  S.counters.animalsBought++;
  bumpChallenge('animals', 1);
  SFX.animal(type); haptic('success');
  toast(def.emoji + ' ' + def.name + ' теперь живёт на ферме!');
  closeModal(); save('animal', type); renderAnimals(); renderQuests(); updateHud();
}
function askSellAnimal(idx) {
  const a = S.animals[idx]; if (!a) return;
  const def = ANIMALS[a.type];
  const refund = Math.floor(def.cost / 2);
  SFX.click();
  openModal('<h3>💸 Продать животное?</h3>' +
    '<div class="shop-item">' + spriteHTML(def.sprite) +
    '<div class="si-info"><div class="si-name">' + def.emoji + ' ' + def.name + '</div>' +
    '<div class="si-meta">Цена продажи ' + refund + ' 🪙' +
    (a.type === 'chicken' ? ' · Бесплатную курицу дают только один раз.' : '') + '</div></div></div>' +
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
  closeModal(); save('refund', idx); renderAnimals(); updateHud();
}
function sellItem(key, all) {
  const have = S.barn[key] || 0;
  if (!have || !ITEMS[key]?.sell) return;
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
  save('sell', key, all); updateHud(); renderQuests(); openBarn();
}
function warnFeedSale() {
  if (!S.barn.wheat || !S.animals.some(a=>a.type==='chicken' && !a.fedAt) || S.barn.henMix) return sellAll();
  openModal('<h3>Оставить корм?</h3><div class="hint">В амбаре есть пшеница. Если продать всё, для кормления курицы придётся вырастить ещё.</div>' +
    '<button class="btn green wide" data-action="open-barn">Вернуться в амбар</button>' +
    '<button class="btn plain wide" data-action="confirm-sell-all">Всё равно продать всё</button>');
}
function sellAll() {
  let sum = 0, count = 0;
  for (const k of Object.keys(S.barn)) {
    const n = S.barn[k] || 0;
    if (n > 0 && ITEMS[k]?.sell) { sum += sellPrice(k) * n; count += n; S.barn[k] = 0; }
  }
  if (!count) { toast('Амбар пуст 📦'); return; }
  S.coins += sum;
  S.counters.earned += sum;
  bumpChallenge('earn', sum);
  gainXp(count);
  SFX.coin(); haptic('success');
  toast('Продано всё: +' + sum + ' 🪙');
  save('sellAll'); updateHud(); renderQuests(); openBarn();
}
function buyUpgrade(key) {
  regenWater();
  if (key==='tank' && (rights.bundle||rights.tank)) return;
  const u = UPGRADES[key];
  const lvl = S.upgrades[key] || 0;
  if (lvl >= u.max) { toast('Максимальный уровень!'); return; }
  const cost = upgradeCost(key, lvl);
  if (!canSpend(cost)) { SFX.error(); haptic('warning'); toast('Не хватает монет или запаса на посев'); return; }
  S.coins -= cost;
  S.upgrades[key] = lvl + 1;
  SFX.levelup(); haptic('success');
  toast(u.emoji + ' ' + u.name + ' улучшено до ур. ' + (lvl + 1) + '!');
  save('upgrade', key); updateHud(); renderFarm(); openShop();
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
  save('quest', key); updateHud(); renderQuests();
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
  if (!canStartAction()) return;
  if (!dailyReady()) { SFX.error(); toast('⏳ Бонус ещё не готов'); return; }
  const r = dailyReward();
  S.lastDaily = Date.now();
  S.coins += r.coins;
  S.counters.earned += r.coins;
  gainXp(r.xp);
  SFX.coin(); haptic('success');
  toast('🎁 +' + r.coins + ' 🪙 · +' + r.xp + ' опыта');
  save('daily'); updateHud();
  openDaily();
}

function openAchievements() {
  SFX.click();
  let html = '<h3>🏅 Достижения</h3><div class="hint">Забирай бесплатные грядки и монеты!</div>';
  let done = 0;
  ACHIEVEMENTS.forEach(a => {
    const completed = a.check();
    const claimed = !!S.achievementsClaimed[a.id];
    const progress = a.plot ? ' ' + Math.min(S.counters[a.key], a.target) + '/' + a.target : '';
    const reward = a.plot ? '1 бесплатная грядка' : a.reward + ' 🪙';
    if (completed) done++;
    html += '<div class="quest' + (completed ? ' done' : '') + '"' + (claimed ? ' style="opacity:.5"' : '') + '>' +
      '<div class="qinfo"><div class="qname">' + a.emoji + ' ' + a.name + '</div>' +
      '<div class="qmeta">' + a.desc + progress + ' · награда: ' + reward + (claimed ? ' · ✅ получено' : '') + '</div></div>' +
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
  if (a.plot) {
    S.plots.push(null);
    renderFarm();
    toast('🌱 Грядка №' + S.plots.length + ' открыта в конце поля!');
  } else {
    S.coins += a.reward;
    S.counters.earned += a.reward;
    bumpChallenge('earn', a.reward);
    toast(a.emoji + ' ' + a.name + ': +' + a.reward + ' 🪙');
  }
  SFX.coin(); haptic('success');
  save('achievement', id); updateHud();
  openAchievements();
}

function updateHud() {
  regenWater();
  $('achievement-badge').hidden = !ACHIEVEMENTS.some(a => !S.achievementsClaimed[a.id] && a.check());
  renderPinned();
  for (let i = S.ownedPlots; i < FIELD_SIZE; i++) {
    const offer = plotOffer(i);
    if (plotSig[i] !== offer.reason + ':' + offer.reserve) renderPlot(i);
  }
  const coinsEl = $('hud-coins'); if (coinsEl) coinsEl.textContent = S.coins;
  const levelEl = $('hud-level'); if (levelEl) levelEl.textContent = 'ур. ' + S.level;
  const nameEl = $('hud-name'); if (nameEl) nameEl.textContent = S.name;
  const xpEl = $('hud-xp'); if (xpEl) xpEl.style.width = Math.min(100, Math.round(100 * S.xp / xpToNext(S.level))) + '%';
  const muteEl = $('mute-btn'); if (muteEl) muteEl.textContent = S.muted ? '🔇' : '🔊';
  const musicEl = $('music-btn'); if (musicEl) musicEl.classList.toggle('off', !S.music);
  const wEl = $('hud-water');
  if (wEl) {
    $('hint-mult').textContent=waterMult();
    wEl.textContent = '💧 ' + waterLabel();
    wEl.title = !rights.bundle && S.water.n < waterMax() ? '+1 через ' + fmtTime(Math.ceil(waterLeftMs() / 1000)) : 'Полный запас';
  }
  const pc = $('pasture-count'); if (pc) pc.textContent = S.animals.length + '/' + pastureMax();
  const db = $('daily-btn'); if (db) db.classList.toggle('ready', dailyReady());
}
const plotSig = [];
function renderPlot(i) {
  const el = $('plot-' + i); if (!el) return;
  el.hidden = i > S.ownedPlots && i < FIELD_SIZE;
  const canvas = el.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  canvas.dataset.painted = '';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const unlocked = ownsPlot(i);
  const plot = S.plots[i];
  el.classList.toggle('locked', !unlocked);
  let sig, badge = '', bar = '', lvlReq = '';
  if (!unlocked) {
    const { level, price, reserve, reason } = plotOffer(i);
    sig = reason + ':' + reserve;
    FarmSprites.drawSoil(ctx, 0, 0, 1, false);
    lvlReq = level ? '<div class="lvl-req"><strong>🔒 Ур. ' + level + '</strong></div>' :
      '<div class="lvl-req' + (reason ? '' : ' available') + '"><strong>' +
      price + ' 🪙</strong>' + (reason || 'Купить') +
      (reserve ? '<small>+' + reserve + ' на посев</small>' : '') + '</div>';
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
  for (const [action,level] of Object.entries({garden:3,workshop:2,lake:FISHING.unlock,water:2})) {
    document.querySelector('.zones [data-action="'+action+'"]').hidden = S.level < level;
  }
  document.querySelector('.zones').hidden = S.level < 2;
  renderFieldTime(Date.now());
  grid.classList.toggle('sun-gold',S.sunStep>=7);
  const trophies=$('sun-trophies');
  if (trophies.dataset.step!==String(S.sunStep)) {
    trophies.dataset.step=S.sunStep;
    trophies.innerHTML=[[2,'barrel','Бочка'],[5,'scarecrow','Пугало'],[6,'goldDrop','Редкая карта «Золотая капля»']]
      .filter(([step])=>S.sunStep>=step)
      .map(([,sprite,title])=>'<span>'+spriteHTML(sprite)+title+'</span>').join('');
    paintSprites(trophies);
  }
  const count = S.plots.length;
  if (grid.children.length !== count) {
    let html = '';
    for (let i = 0; i < count; i++) {
      html += '<div class="plot" id="plot-' + i + '" data-action="plot" data-idx="' + i + '"><canvas width="64" height="64"></canvas></div>';
    }
    grid.innerHTML = html;
  }
  for (let i = 0; i < count; i++) renderPlot(i);
}
const animalSig = [];
function feedInfo(def) {
  const key = def.feed;
  return ITEMS[key].name + ' ×1 · есть ' + (S.barn[key] || 0) + ' · ' + (RECIPES[key] ? 'Цеха → Кормоцех' : 'Грядки, ур. ' + CROPS[key].unlock);
}
function renderAnimals() {
  const list = $('animal-list');
  let html = S.sunStep>=4 ? '<div class="sun-banner">🌻 🌿 🐾 Солнечное пастбище 🌿 🌻</div>' : '';
  S.animals.forEach((a, idx) => {
    const def = ANIMALS[a.type];
    const p = animalProgress(a, Date.now());
    animalSig[idx] = a.type + ':' + (p.ready ? 'r' : p.fed ? 'f' : 'h');
    let state, action;
    if (!p.fed) { state = feedInfo(def); action = '<button class="btn small" data-action="feed" data-idx="' + idx + '">Кормить</button>'; }
    else if (p.ready) { state = ITEMS[def.item].emoji + ' Готово! Собирай скорее'; action = '<button class="btn small green" data-action="collect" data-idx="' + idx + '">Собрать</button>'; }
    else { state = 'Готовит продукт… ' + fmtTime(p.left); action = ''; }
    const mix=ALT_FEED[a.type];
    if (!p.fed && mix && S.barn[mix]) {
      state+='<br>'+ITEMS[mix].name+' ×1 · есть '+S.barn[mix];
      action='<div class="food-options">'+action+zoneButton('feed-mix',idx,'Смесь')+'</div>';
    }
    html += '<div class="animal-card" id="animal-' + idx + '">' + spriteHTML(def.sprite) +
      '<div class="info"><div class="aname">' + def.emoji + ' ' + def.name +
      ' <button class="sell-x" data-action="sell-animal" data-idx="' + idx + '" title="Продать">💸</button></div>' +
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
function grantStarter(state) {
  if (state.starterClaimed || state.wheatCollected < WHEAT_GOAL) return false;
  state.starterClaimed = true;
  if (state.trackedGoal === 'starter') state.trackedGoal = null;
  state.animals.push({ type: 'chicken', fedAt: null });
  return true;
}

function goalInfo(key) {
  if (typeof key !== 'string') return null;
  if (key === 'starter') return {
    title: 'Собери пшеницу', value: S.wheatCollected, target: WHEAT_GOAL,
    detail: 'Откроется животноводство. Первая курица бесплатно! Оставь 1 пшеницу на корм. Продажа не сбросит счётчик.'
  };
  if (key.startsWith('crop:')) {
    const crop = CROPS[key.slice(5)];
    if (!crop) return null;
    return { title: crop.emoji + ' ' + crop.name, value: S.level, target: crop.unlock,
      detail: 'Откроется на уровне ' + crop.unlock + '. Получай опыт за урожай и продажи.' };
  }
  const track = QUEST_TRACKS.find(t => t.key === key);
  if (!track) return null;
  return { title: track.name, value: questProgressValue(track),
    target: questTarget(track, S.questTiers[key] || 0) };
}

function trackButton(key) {
  return '<button class="btn small plain" data-action="track" data-key="' + key + '">' +
    (S.trackedGoal === key ? 'Убрать' : 'Отслеживать') + '</button>';
}

function goalCard(key) {
  const goal = goalInfo(key);
  if (!goal) return '';
  const shown = Math.min(goal.value, goal.target);
  return '<div class="quest"><div class="qinfo"><div class="qname">' + goal.title +
    ' · ' + (key.startsWith('crop:') ? 'ур. ' : '') + shown + '/' + goal.target +
    (shown === goal.target ? ' ✅' : '') + '</div><div class="bar"><i style="width:' +
    (100 * shown / goal.target) + '%"></i></div></div>' + trackButton(key) + '</div>';
}

function showGoal(key) {
  const goal = goalInfo(key);
  openModal('<h3>🔒 ' + (key === 'starter' ? 'Животноводство' : goal.title) +
    '</h3><div class="hint">' + goal.detail + '</div>' + goalCard(key));
}

let lastCard = '';
function renderPinned() {
  let card = goalCard(S.trackedGoal);
  if (!card && !S.starterClaimed) {
    card = '<div class="starter-tip">🐔 Первая курица · собери пшеницу '+S.wheatCollected+'/'+WHEAT_GOAL+'</div>';
  } else if (!card && !S.counters.egg) {
    const hen = S.animals.find(a=>a.type==='chicken');
    if (hen) card = '<div class="starter-tip">🐔 ' + (hen.fedAt ? 'Первое яйцо забери во вкладке «Животные».' :
      S.barn.wheat || S.barn.henMix ? 'Покорми курицу во вкладке «Животные».' : 'Собери пшеницу и оставь одну для курицы.') + '</div>';
  }
  const el = $('pinned-goal');
  if (lastCard !== card) {
    lastCard = card;
    el.innerHTML = card;
  }
  document.querySelector('[data-tab="animals"] .ico').textContent = S.starterClaimed ? '🐔' : '🔒';
}

function renderQuests() {
  const list = $('quest-list');
  let html = S.starterClaimed ? '' :
    '<div class="hint">🐔 ' + goalInfo('starter').detail + '</div>' + goalCard('starter');
  const upcoming = nextUnlock();
  if (upcoming && S.starterClaimed) html += '<div class="starter-tip">'+upcoming+'</div>';
  html += gardenGoal() + sunGoalCard();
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
    if (track.unlock > S.level) return;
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
      (done ? '<button class="btn small green" data-action="claim" data-key="' + track.key + '">Забрать</button>' : trackButton(track.key)) +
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
  save('challenge'); updateHud(); renderQuests();
}

let friendsCache = null;
async function renderFriends(force) {
  const list = $('friend-list');
  if (!friendsCache || force) {
    $('friends-hint').textContent = '';
    list.innerHTML = '<div class="hint">Загрузка… (если сервер спит — до минуты)</div>';
    try {
      const data = await wakeFetch('/api/leaderboard', { headers: apiHeaders() });
      if (data.demo !== !inTelegram || !data.leaderboard.every(f => Number.isSafeInteger(f.rank) && f.rank > 0)) {
        throw new Error('Места не подтверждены');
      }
      friendsCache = data;
    } catch (e) {
      let myTotalXp = S.xp;
      for (let l = 1; l < S.level; l++) myTotalXp += 50 * l;
      const me = { name: S.name, level: S.level, xp: myTotalXp, coins: S.coins, me: true };
      friendsCache = { offline: true, leaderboard: [me, ...DEMO_FARMERS] };
    }
  }
  const { leaderboard, demo, offline } = friendsCache;
  $('friends-title').textContent = offline ? 'Фермы для примера' : demo ? '🏆 Топ фермеров · демо' : '🏆 Топ фермеров';
  $('friends-hint').textContent = offline
    ? 'Место в рейтинге недоступно.' + (standalone ? '' : ' Попробуй нажать «Обновить».')
    : 'Заходи в гости и поливай грядки друзей: +5 🪙 за помощь!';
  const medals = ['🥇', '🥈', '🥉'];
  let html = '';
  leaderboard.forEach(f => {
    const label = f.isBot ? (offline ? 'Пример · Бот' : 'Бот') : demo ? 'Демо' : '';
    html += '<div class="friend-row' + (f.me ? ' me' : '') + '">' +
      (offline ? '' : '<div class="rank" aria-label="Место ' + f.rank + '">' + (medals[f.rank - 1] || f.rank) + '</div>') +
      '<div class="finfo"><div class="fname">' + (f.me ? 'Вы · ' : '') + (label ? label + ' · ' : '') + escapeHtml(f.name) + '</div>' +
      '<div class="fmeta">ур. ' + f.level + ' · ' + f.coins + ' 🪙 · ' + f.xp + ' опыта</div></div>' +
      (f.me ? '' : '<button class="btn small blue" data-action="visit" data-id="' + escapeHtml(f.id) + '">В гости</button>') +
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
  const owned = Math.max(farm.ownedPlots || legacyPlots(farm.level),
    farm.plots.slice(0, FIELD_SIZE).reduce((n, plot, i) => plot ? i + 1 : n, 0));
  farm.plots.forEach((p, i) => {
    if (i < FIELD_SIZE && i >= Math.max(STARTER_SIZE, owned)) return;
    const unlocked = i < owned || i >= FIELD_SIZE;
    const spriteName = !unlocked ? 'lock' : p ? cropSprite(p.crop, p.stage, p.ready) : 'none';
    const inner = '<canvas width="64" height="64" data-sprite="' + spriteName +
      '" data-soil="' + (p && p.watered ? 'wet' : 'dry') + '"></canvas>';
    const canHelp = p && p.growing && !p.watered && !farm.demo;
    html += '<div class="plot' + (!unlocked ? ' locked' : '') + (canHelp ? ' helpable' : '') + '"' +
      (canHelp ? ' data-action="help" data-id="' + escapeHtml(farm.id) + '" data-idx="' + i +
        '" data-crop="' + escapeHtml(p.crop) + '" data-planted="' + p.plantedAt + '"' : '') + '>' + inner +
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
async function helpWater(targetId, plotIndex, crop, plantedAt) {
  if (standalone || !canStartAction() || !crop || !Number.isFinite(plantedAt)) return;
  regenWater();
  if (!rights.bundle && !S.water.n) {
    toast('💧 Вода кончилась! +1 через ' + fmtTime(Math.ceil(waterLeftMs() / 1000)), 2600);
    return;
  }
  // Сначала подтверждаем собственные действия. При конфликте или смене
  // аккаунта полив из старого окна нельзя переносить на новую версию.
  const request = loadNumber;
  if (dirty) await syncToServer();
  if (request !== loadNumber || dirty || !canStartAction()) return;
  S.pendingHelp = { targetId, plotIndex, crop, plantedAt };
  save();
  return syncToServer();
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
    if (r.result === 'cooldown') {
      toast('🐾 Животное гуляет — погладь попозже');
    } else if (r.result === 'happy') {
      SFX.animal(r.type || 'chicken'); haptic('light');
      toast(PET_MESSAGES[r.type] || '🐾 Довольное животное!');
    } else {
      toast(r.error || 'Не получилось');
    }
  } catch (e) { toast('Нужно подключение к серверу 🌐'); }
}

function cropRow(key, locked) {
  return locked ? '<div class="shop-item locked" data-action="goal" data-key="crop:' + key + '">' :
    '<div class="shop-item">';
}

function openSeedPicker(plotIdx) {
  SFX.click();
  let html = '<h3>🌱 Что посадим?</h3>';
  if (S.barn.sowing && S.level>=CROPS.sunflower.unlock)
    html+=zoneRow('🌻 Свои семена ×'+S.barn.sowing,'Один пакет на грядку, без доплаты',zoneButton('own-seed',plotIdx,'Посадить'));
  for (const key of Object.keys(CROPS).sort((a,b)=>CROPS[a].unlock-CROPS[b].unlock)) {
    const c = CROPS[key];
    if (c.unlock>S.level+1) continue;
    const locked = S.level < c.unlock;
    const poor = S.coins < c.seed;
    const growSec = Math.round(c.grow * (1 - 0.08 * (S.upgrades.fert || 0)));
    html += cropRow(key, locked) + spriteHTML(c.sprite) +
      '<div class="si-info"><div class="si-name">' + c.emoji + ' ' + c.name + '</div>' +
      '<div class="si-meta">⏱ ' + fmtTime(growSec) + ' · продажа ' + sellPrice(key) + ' 🪙 · +' + c.xp + ' опыта' +
      (locked ? '<br>🔒 уровень ' + c.unlock : '') + '</div></div>' +
      (locked ? '<button class="btn small plain">' :
        '<button class="btn small" data-action="seed" data-crop="' + key + '" data-idx="' + plotIdx + '"' +
        (poor ? ' disabled' : '') + '>') + c.seed + ' 🪙</button></div>';
  }
  html += '<div class="hint">💧 Полив ускоряет рост в ' + waterMult() + ' раза. Запас воды: ' + waterLabel() + ' (+1 каждые 15 мин)</div>';
  openModal(html);
  paintSprites($('modal-root'));
}
async function checkStarPlots(attempts = 1) {
  for (let n = 0; n < attempts; n++) {
    if (n) await new Promise(resolve => setTimeout(resolve, 1500));
    const offer = await apiFetch('/api/stars', { headers: apiHeaders() });
    if (offer.count <= starOffer.count) continue;
    starOffer = offer;
    S = restoreState(S, offer.count);
    save();
    renderFarm();
    closeModal();
    toast('🌱 Грядка открыта в конце поля! Куплено ' + offer.count + ' из 3');
    return true;
  }
  return false;
}

async function buyStarPlot() {
  if (buyingPlot || !starOffer.enabled || starOffer.count >= 3 || !tg?.openInvoice) return;
  buyingPlot = true;
  try {
    if (await checkStarPlots()) return;
    const { link } = await apiFetch('/api/stars/invoice', {
      method: 'POST', headers: apiHeaders(), body: JSON.stringify({ count: starOffer.count })
    });
    const status = await new Promise(resolve => tg.openInvoice(link, resolve));
    if (status === 'cancelled') return;
    if (status === 'failed') return toast('Оплата не прошла');
    if (!await checkStarPlots(8)) toast('Ждём подтверждения. Проверь покупку в магазине.', 5000);
  } catch {
    toast('Нет подтверждения. Проверь покупку в магазине.', 5000);
  } finally { buyingPlot = false; }
}

function openShop() {
  SFX.click();
  let html = '<h3>🛒 Магазин</h3><div class="section-title">⬆️ Улучшения</div>';
  for (const key of Object.keys(UPGRADES)) {
    if (key==='tank' && (rights.bundle||rights.tank)) continue;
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
  const canPay = starOffer.enabled && inTelegram && tg.openInvoice;
  html += '<div class="section-title">🌱 Дополнительная земля</div>' +
    '<div class="shop-item"><div class="si-info"><div class="si-name">Грядка навсегда · ' +
    starOffer.count + '/3</div><div class="si-meta">' +
    (starOffer.count === 3 ? 'Все три грядки открыты' :
      'По одной за ' + starOffer.price + ' ⭐ с 1-го уровня. ' +
      (canPay ? 'Появится в конце поля.' : inTelegram ? 'Продажи пока закрыты.' : 'Покупка в Telegram.')) +
    '</div></div>' + (canPay && starOffer.count < 3 ?
      '<button class="btn small" data-action="buy-star-plot">' + starOffer.price + ' ⭐</button>' : '') + '</div>';
  if (canPay && starOffer.count < 3) html += '<button class="btn plain wide" data-action="check-stars">Проверить покупку</button>';
  html += '<div class="section-title">🐾 Животные</div>';
  if (!S.starterClaimed) {
    html += goalCard('starter') + '<div class="hint">' + goalInfo('starter').detail + '</div>';
  }
  for (const key of S.starterClaimed ? Object.keys(ANIMALS) : []) {
    const a = ANIMALS[key];
    const locked = S.level < a.unlock;
    const item = ITEMS[a.item];
    html += '<div class="shop-item' + (locked ? ' locked' : '') + '">' + spriteHTML(a.sprite) +
      '<div class="si-info"><div class="si-name">' + a.emoji + ' ' + a.name + '</div>' +
      '<div class="si-meta">корм ' + feedInfo(a) + ' → ' + item.emoji + ' ' + item.name.toLowerCase() + ' за ' + fmtTime(a.produce) +
      ' · продажа ' + sellPrice(a.item) + ' 🪙<br>Выгода за кормление +' +
      (sellPrice(a.item)-sellPrice(a.feed)) + ' 🪙 по сравнению с продажей корма' +
      (locked ? '<br>🔒 уровень ' + a.unlock : '') + '</div></div>' +
      '<button class="btn small" data-action="buy-animal" data-type="' + key + '"' +
      (locked || S.coins < a.cost || S.animals.length >= pastureMax() ? ' disabled' : '') + '>' + a.cost + ' 🪙</button></div>';
  }
  html += '<div class="section-title">🌱 Семена</div><div class="hint">Семена покупаются при посадке — просто нажми на пустую грядку!</div>';
  for (const key of Object.keys(CROPS)) {
    const c = CROPS[key];
    const locked = S.level < c.unlock;
    html += cropRow(key, locked) + spriteHTML(c.sprite) +
      '<div class="si-info"><div class="si-name">' + c.emoji + ' ' + c.name + '</div>' +
      '<div class="si-meta">семена ' + c.seed + ' 🪙 · ⏱ ' + fmtTime(c.grow) + ' · продажа ' + sellPrice(key) + ' 🪙' +
      (locked ? '<br>🔒 уровень ' + c.unlock : '') + '</div></div></div>';
  }
  openModal(html);
  paintSprites($('modal-root'));
}
// Protect the last wheat seed if a purchase would leave no way to earn.
function canSpend(price) {
  return S.coins>=price && (S.coins-price>=CROPS.wheat.seed || S.plots.some(Boolean) ||
    barnUsed()>0 || Object.keys(S.jobs).length>0 || Object.keys(S.garden).length>0 ||
    S.animals.some(a=>a.fedAt) || eligibleFish(S.gear).length>0);
}
function buyGear(k) {
  const cost = FISHING[k].prices[S.gear[k]];
  if (S.level<FISHING.unlock || S.cast || !cost || !canSpend(cost)) return false;
  S.coins-=cost;
  S.gear[k]++;
  save('gear', k); return true;
}
function castLine() {
  const now=fishingNow(), pool = eligibleFish(S.gear);
  if (!pool.length || S.cast || now<S.castAfter || S.level<FISHING.unlock) return false;
  if (barnUsed()>=barnCap()) { toast('Амбар полон'); return false; }
  // В Telegram и цель, и результат определяет одна и та же серверная игра.
  if (inTelegram) { save('cast'); return true; }
  let pick=Math.random()*pool.reduce((n,k)=>n+FISH[k].weight,0);
  const key=pool.find(k=>(pick-=FISH[k].weight)<0);
  S.cast={key,start:now+1000*FISHING.bite,center:0.25+Math.random()*0.5};
  S.castAfter=now+1000*FISHING.rest;
  save('cast'); return true;
}
// Для текущего заброса в Telegram отсчитываем время от ответа сервера.
// Часы телефона могут спешить. На другие таймеры фермы это не влияет.
let fishingOffset=0;
function setFishingClock(serverTime) {
  fishingOffset=Number.isSafeInteger(serverTime) ? serverTime-Date.now() : 0;
}
const fishingNow = () => Date.now()+fishingOffset;

function gauge(now) {
  const f=S.cast,d=FISH[f.key], t=(now-f.start)/1000;
  const speed=d.speed*(1-FISHING.rodSlow*(S.gear.rod-1));
  const width=d.width*FISHING.zoneScale+FISHING.reelWidth*(S.gear.reel-1);
  // Общая сетка убирает погрешность дробей на обеих точных границах.
  const unit = n => Math.round(n*1e9)/1e9;
  const left=unit(f.center-width/2), right=unit(f.center+width/2);
  const pos=unit(1-Math.abs(1-Math.max(0,t)*speed%2));
  return {pos,left,right,width:unit(right-left),t,hit:t>=0 && t<FISHING.duration && left<=pos && pos<=right};
}
function fishingResult(key,caught) {
  return caught ? 'Улов! '+FISH[key].name+' +1 в Амбар' : 'Ушла рыба · '+FISH[key].name;
}
function strike(frameAt) {
  if (!S.cast || S.actions?.some(([op])=>op==='strike')) return;
  const now=fishingNow(), {key,start}=S.cast;
  // Старые команды без кадра и истечение таймера обрабатываются как прежде.
  // Клиент не передаёт позицию, вид рыбы или признак успеха.
  if (frameAt!==undefined && (!Number.isSafeInteger(frameAt) || frameAt<start ||
      frameAt>=start+1000*FISHING.duration || frameAt>now)) return;
  const p=gauge(frameAt ?? now);
  if (p.t<0) return;
  const record=()=>frameAt===undefined ? save('strike') : save('strike',frameAt);
  if (inTelegram) { record(); return; }
  S.cast=null;
  const caught=p.hit && barnUsed()<barnCap();
  if (caught) {
    S.barn[key]=(S.barn[key]||0)+1;
    gainXp(FISHING.xp);
  }
  record();
  return p.hit && !caught ? 'Амбар полон, рыба отпущена' : fishingResult(key,caught);
}

let fishingFrame, lakeResult='';
const lakeActive = () => $('tab-lake').classList.contains('active');
const fishingPending = () => inTelegram && S.actions?.some(([op])=>op==='cast'||op==='strike');
function moveFloat() {
  const marker=$('float'), button=$('strike');
  if (!marker || !S.cast || !lakeActive()) return;
  const at=fishingNow(), p=gauge(at);
  if (p.t>=FISHING.duration && canPlay()) return finishFishing();
  marker.style.left=p.pos*100+'%';
  // Сохраняем именно выведенный кадр, даже если следующий задержится.
  button.disabled=p.t<0 || p.t>=FISHING.duration || !canPlay();
  button.frameAt=at;
  // Касание может попасть в очередь до отрисовки следующего кадра.
  const frames=button.frames ??= [];
  frames.push({drawn:performance.now(),at,disabled:button.disabled});
  if (frames.length>12) frames.shift();
  const seconds=String(Math.max(0,Math.ceil(FISHING.duration-Math.max(0,p.t))));
  if ($('lake-seconds').textContent!==seconds) $('lake-seconds').textContent=seconds;
  const label=p.t<0?'Поклёвка через '+Math.ceil(-p.t)+' с':button.disabled?'Сохранение…':'Стоп!';
  if (button.textContent!==label) button.textContent=label;
  fishingFrame=requestAnimationFrame(moveFloat);
}
function finishFishing(frameAt) {
  lakeResult=strike(frameAt) || '';
  renderLake();
}
function openLake() {
  if (S.level<FISHING.unlock) return;
  SFX.click();
  $('tab-farm').classList.remove('active');
  $('tab-lake').classList.add('active');
  $('panorama').hidden=true;
  document.querySelector('main').scrollTop=0;
  FarmSprites.drawPond($('lake-view').getContext('2d'),$('lake-ripples').getContext('2d'));
  renderLake();
}
function renderLake() {
  if (!lakeActive()) return;
  if (S.level<FISHING.unlock) return document.querySelector('nav [data-tab="farm"]').click();
  cancelAnimationFrame(fishingFrame);
  const panel=$('lake-panel');
  document.querySelector('[data-action="tackle"]').disabled=!!S.cast || !!fishingPending();
  if (fishingPending()) {
    panel.textContent=S.cast?'Проверяем улов…':'Забрасываем удочку…';
    return;
  }
  if (S.cast) {
    const p=gauge(fishingNow());
    if (p.t>=FISHING.duration && canPlay()) return finishFishing();
    panel.innerHTML='<div>'+FISH[S.cast.key].name+' · <span id="lake-seconds"></span> с на подсечку</div>'+
      '<div class="gauge"><i style="left:'+100*p.left+'%;width:'+100*p.width+'%"></i><b id="float"></b></div>'+
      '<button class="btn wide" data-action="strike" id="strike" disabled>Стоп!</button>'+
      '<div class="hint">Нажми, когда центр бегунка в красной зоне.</div>';
    moveFloat();
    return;
  }
  const equipped=eligibleFish(S.gear).length>0;
  panel.innerHTML='<div role="status">'+(lakeResult || (equipped?'Снасти готовы':'Купи удочку, леску и катушку'))+'</div>'+
    '<button class="btn wide" id="cast" data-action="cast"></button>'+
    '<div class="hint">Бесплатный заброс каждые '+FISHING.rest+' с · Снасти остаются</div>';
  updateCastButton();
}
function updateCastButton() {
  const button=$('cast');
  if (!button) return;
  const wait=Math.ceil((S.castAfter-fishingNow())/1000);
  const reason=!eligibleFish(S.gear).length?'Нужны снасти':barnUsed()>=barnCap()?'Амбар полон':
    wait>0?'До заброса '+wait+' с':'';
  button.disabled=!!reason;
  const label=reason || 'Забросить удочку';
  if (button.textContent!==label) button.textContent=label;
}
function openTackle() {
  if (S.cast || fishingPending()) return;
  const pool=eligibleFish(S.gear);
  let html='<h3 id="tackle">Снасти</h3>';
  for(const k of gearKeys) {
    const d=FISHING[k], cost=d.prices[S.gear[k]];
    html+=zoneRow(d.name+' '+S.gear[k]+'/'+d.prices.length,d.effect, cost?zoneButton('gear',k,cost+' 🪙',!canSpend(cost)):'✓');
  }
  html+='<div class="section-title">Рыба в пруду</div>';
  const total=pool.reduce((s,k)=>s+FISH[k].weight,0);
  for(const [k,d] of Object.entries(FISH)) {
    html+=zoneRow(d.name+' · '+sellPrice(k)+' 🪙',gearKeys.map(g=>FISHING[g].name+' '+d[g]).join(', '),
      pool.includes(k)?Math.round(100*d.weight/total)+'%':'🔒',spriteHTML('fish'));
  }
  showZone(html);
}
function treeAction(k, slot) {
  const d = TREES[k], old = S.garden[k], now = Date.now();
  if (!d || S.level<d.unlock || (k==='peach' && !rights.peach)) return false;
  if (!old) {
    // У старых команд посадки нет номера места.
    const index = slot === undefined ? S.gardenSlots.indexOf(null) : slot;
    if (!Number.isInteger(index) || S.gardenSlots[index] !== null || S.coins < d.cost) return false;
    S.coins -= d.cost;
    S.gardenSlots[index] = k;
    S.garden[k] = fruitCycle(k,1,now,rights.seed);
  } else {
    if (slot !== undefined || old.end>now) return false;
    if (barnUsed()+old.qty>barnCap()) { toast('Нужно свободных мест: '+old.qty); return false; }
    S.garden[k] = fruitCycle(k,old.cycle+1,now,rights.seed);
    S.barn[k] = (S.barn[k]||0)+old.qty;
    gainXp(d.xp);
    toast(d.emoji+' +'+old.qty+(old.qty>d.qty?' · Двойной урожай!':''));
  }
  if (slot === undefined) save('tree', k);
  else save('tree', k, slot);
  return true;
}
function gardenProgress() {
  const trees = Object.values(S.garden);
  const picked = trees.filter(t=>t.cycle>1).length;
  return [trees.length,picked,picked,Number(S.madeFruit)][S.gardenStep];
}
function claimGarden(step) {
  const goal = GARDEN_GOALS[step];
  if (!goal || S.gardenStep!==step || gardenProgress()<goal.target) return false;
  S.gardenStep++;
  S.coins+=goal.coins;
  S.counters.earned+=goal.coins;
  gainXp(goal.xp); save('garden', step);
  return true;
}
function gardenGoal() {
  const g = GARDEN_GOALS[S.gardenStep];
  if (!g || S.level<3) return '';
  const n = Math.min(gardenProgress(),g.target);
  return zoneRow('Сад · '+g.name+' '+n+'/'+g.target, '+'+g.coins+' 🪙 · +'+g.xp+' опыта',
    n===g.target ? zoneButton('garden-claim',S.gardenStep,'Забрать') : '');
}
function openGarden() {
  if (S.level<3) return;
  SFX.click();
  $('tab-farm').classList.remove('active');
  $('tab-garden').classList.add('active');
  $('panorama').hidden = true;
  document.querySelector('main').scrollTop = 0;
  if (!$('garden-spots').children.length) {
    FarmSprites.drawGrove($('garden-ground').getContext('2d'));
    $('garden-spots').innerHTML = S.gardenSlots.map((_,i) =>
      '<button class="garden-spot" data-action="garden-spot" data-slot="'+i+'">'+
      '<canvas width="40" height="40"></canvas><span></span></button>').join('');
  }
  renderGarden();
}
function renderGarden() {
  if (!$('tab-garden').classList.contains('active')) return;
  if (S.level<3) return document.querySelector('nav [data-tab="farm"]').click();
  $('garden-goal').innerHTML = gardenGoal();
  $('garden-hint').textContent = (S.gardenSlots.includes(null) ? 'Нажми «+», чтобы посадить дерево. ' : '') +
    'Нажми на крону с плодами, чтобы собрать урожай.';
  updateGrove(Date.now());
}
function updateGrove(now) {
  // Не заменяем кнопки на каждом тике или при подтверждении сохранения.
  for (const spot of $('garden-spots').children) {
    const key = S.gardenSlots[spot.dataset.slot], t = S.garden[key];
    const ripe = t && t.end<=now;
    const state = !t ? 'empty' : ripe ? 'ripe' : 'growing';
    if (spot.dataset.state!==state || spot.dataset.key!==(key||'')) {
      spot.dataset.state = state;
      spot.dataset.key = key || '';
      FarmSprites.drawOrchardTree(spot.firstElementChild.getContext('2d'),key,ripe);
    }
    if (!t) {
      spot.setAttribute('aria-label','Посадить дерево, место '+(+spot.dataset.slot+1));
      spot.children[1].textContent = '';
      continue;
    }
    const left = Math.ceil((t.end-now)/1000);
    const clock = Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    const label = TREES[key].tree+' '+(ripe ? '×'+t.qty : clock);
    spot.setAttribute('aria-label',ripe ? 'Собрать · '+label : label);
    if (spot.children[1].textContent!==label) spot.children[1].textContent = label;
  }
}
function openTreePicker(slot) {
  let html = '<div id="tree-picker" data-slot="'+slot+'"><h3>Выбери дерево</h3>'+
    '<div class="hint">По одному дереву каждого вида. После сбора плоды вырастут снова.</div>';
  for (const [k,d] of Object.entries(TREES)) {
    const paid = k==='peach' && !rights.peach;
    const price = paid ? PREMIUM.peach.price+' ⭐' : d.cost ? d.cost+' 🪙' : 'Доступно';
    const reason = S.garden[k] ? 'Уже растёт' : S.level<d.unlock ? '🔒 Ур. '+d.unlock :
      paid ? '🔒 Нужна покупка' : S.coins<d.cost ? 'Не хватает '+(d.cost-S.coins)+' 🪙' : '';
    const meta = (d.minutes||(d.min+'–'+d.max))+' мин · ×'+d.qty+'<br>'+sellPrice(k)+' 🪙/шт.'+
      (d.double?'<br>Двойной сбор '+d.double*100+'%':'');
    html += zoneRow(d.tree+' · '+price,meta,zoneButton('tree',k,reason||'Посадить',!!reason),
      '<canvas width="40" height="40" data-tree="'+k+'"></canvas>');
  }
  showZone(html+'</div>');
  for (const canvas of $('tree-picker').querySelectorAll('canvas'))
    FarmSprites.drawOrchardTree(canvas.getContext('2d'),canvas.dataset.tree,true);
}
function tapGardenSpot(spot) {
  const slot = +spot.dataset.slot, key = S.gardenSlots[slot];
  if (!key) return openTreePicker(slot);
  if (!treeAction(key)) return;
  renderGarden();
  renderQuests();
  if (storageFailed) return;
  const burst = document.createElement('span');
  burst.className = 'fruit-burst';
  burst.setAttribute('aria-hidden','true');
  for (let i=0;i<5;i++) {
    const fruit = document.createElement('canvas');
    fruit.width = fruit.height = 9;
    FarmSprites.drawOrchardFruit(fruit.getContext('2d'),key,0,0);
    burst.appendChild(fruit);
  }
  spot.appendChild(burst);
  setTimeout(()=>burst.remove(),800);
}
function stockEnough(inputs) {
  return Object.entries(inputs).every(([k,n])=>(S.barn[k]||0)>=n);
}
function removeStock(inputs) {
  for (const [k,n] of Object.entries(inputs)) S.barn[k]-=n;
}
function millCostReason(level) {
  const d=MILL_LEVELS[level];
  if (!d || level!==S.mill || S.level<CROPS.sunflower.unlock) return 'Закрыто';
  if (!stockEnough(d.inputs)) return 'Нет сырья';
  if (S.coins<d.coins) return 'Мало монет';
  if (S.coins-d.coins<CROPS.wheat.seed && !S.plots.some(Boolean) &&
      barnUsed()===Object.values(d.inputs).reduce((a,b)=>a+b,0)) return 'Оставь 5 🪙';
  return '';
}
function buyMill(level) {
  if (millCostReason(level)) return false;
  const d=MILL_LEVELS[level];
  removeStock(d.inputs);
  S.coins-=d.coins;
  S.mill++;
  save('mill', level);
  return true;
}
function sunDelivery() {
  const goal=SUN_GOALS[S.sunStep], items={};
  if (!goal || S.level<CROPS.sunflower.unlock) return items;
  for (const [k,n] of Object.entries(goal.inputs)) {
    const count=Math.min(S.barn[k]||0,n-(S.donated[k]||0));
    if (count>0) items[k]=count;
  }
  return items;
}
function donateSun(step) {
  if (step!==S.sunStep) return false;
  const items=sunDelivery();
  if (!Object.keys(items).length) return false;
  if (S.coins<CROPS.wheat.seed && !S.plots.some(Boolean) &&
      barnUsed()===Object.values(items).reduce((a,b)=>a+b,0) &&
      !Object.keys(S.jobs).length && !Object.keys(S.garden).length &&
      !S.animals.some(a=>a.fedAt) && !eligibleFish(S.gear).length) {
    toast('Оставь 5 монет на посев'); return false;
  }
  removeStock(items);
  for (const [k,n] of Object.entries(items)) S.donated[k]=(S.donated[k]||0)+n;
  const goal=SUN_GOALS[step];
  if (Object.entries(goal.inputs).every(([k,n])=>S.donated[k]===n)) {
    S.sunStep++;
    S.donated={};
    toast('🌻 Получено: '+goal.reward);
  }
  save('donate', step);
  return true;
}
function batchSeconds(r) {
  return Math.round(r.seconds*(r.station===PRESS && S.mill ? MILL_LEVELS[S.mill-1].speed : 1));
}
function craftReason(key,slot) {
  const r=RECIPES[key];
  if (!r || S.level<r.unlock) return r?'Ур. '+r.unlock:'Закрыто';
  if (!S.mill && (r.inputs.oil || r.inputs.meal)) return 'Нужна маслобойня';
  if (r.goal>S.sunStep) return 'Задание №'+r.goal;
  if (!slotsFor(r.station,S.mill).includes(slot) || S.jobs[slot]) return 'Недоступно';
  if (!stockEnough(r.inputs)) return 'Нет сырья';
  if ((r.fee||0)>S.coins) return 'Мало монет';
  return '';
}
function craft(key,slot=RECIPES[key]?.station) {
  if (craftReason(key,slot)) return false;
  const r=RECIPES[key];
  removeStock(r.inputs);
  S.coins-=r.fee||0;
  S.jobs[slot]={key,end:Date.now()+1000*batchSeconds(r)};
  save('craft', key, slot);
  return true;
}
function takeBatch(key,slot=RECIPES[key]?.station) {
  const r=RECIPES[key], j=S.jobs[slot];
  if (!r || j?.key!==key || j.end>Date.now()) return false;
  const output=batchItems(key);
  if (key==='sowing' && S.barn.sowing>=barnCap()-1) { toast('Сначала используй свои семена'); return false; }
  const size=Object.values(output).reduce((a,b)=>a+b,0);
  if (barnUsed()+size>barnCap()) { toast('Нужно свободных мест: '+size); return false; }
  delete S.jobs[slot];
  for (const [k,n] of Object.entries(output)) S.barn[k]=(S.barn[k]||0)+n;
  S.counters.batches=(S.counters.batches||0)+1;
  if (r.station==='Садовая кухня') S.madeFruit=true;
  gainXp(r.xp);
  save('take', key, slot);
  return true;
}
function zoneButton(action, key, title, disabled=false) {
  return '<button class="btn small green" data-action="'+action+'" data-key="'+key+'"'+(disabled?' disabled':'')+'>'+title+'</button>';
}
function zoneRow(name, meta, button, icon='') {
  return '<div class="shop-item">'+icon+'<div class="si-info"><div class="si-name">'+name+'</div><div class="si-meta">'+meta+'</div></div>'+button+'</div>';
}
function timer(end) {
  return '<span data-end="'+end+'">'+fmtTime(Math.ceil((end-Date.now())/1000))+'</span>';
}
function stockList(items) {
  return Object.entries(items).map(([k,n])=>ITEMS[k].name+' ×'+n).join(' + ');
}
function stockValue(items) {
  return Object.entries(items).reduce((s,[k,n])=>s+n*sellPrice(k),0);
}
function sunGoalCard(inMill=false) {
  if (S.level<CROPS.sunflower.unlock) return '';
  const goal=SUN_GOALS[S.sunStep];
  if (!goal) return '<div class="sun-banner">🌻 Солнечная ферма · выполнено 7/7</div>';
  const items=sunDelivery();
  const status=Object.entries(goal.inputs).map(([k,n])=>
    ITEMS[k].name+' · сдано '+(S.donated[k]||0)+'/'+n+' · есть '+(S.barn[k]||0)).join('<br>');
  const give=Object.keys(items).length;
  return zoneRow('🌻 '+(S.sunStep+1)+'/'+SUN_GOALS.length+' · '+goal.name,
    status+'<br>Награда · '+goal.reward+(inMill && give?'<br>Спишется из Амбара: '+stockList(items):''),
    inMill?zoneButton('sun-give',S.sunStep,'Передать',!give):zoneButton('press','','Перейти'));
}
function openWorkshop(first='') {
  Workshops.open(first);
}
function sourceOf(k) {
  if (FISH[k]) return 'пруд';
  if (k==='meal') return 'отжим масла';
  if (CROPS[k]) return 'грядки, ур. '+CROPS[k].unlock;
  if (TREES[k]) return 'сад, ур. '+TREES[k].unlock;
  if (RECIPES[k]) return RECIPES[k].station;
  return Object.values(ANIMALS).find(a=>a.item===k).name;
}
function showZone(html) {
  const old = document.querySelector('.modal');
  const scroll = old?.scrollTop || 0;
  openModal(html);
  const modal = document.querySelector('.modal');
  if (old) modal.style.animation='none';
  modal.scrollTop = scroll;
  paintSprites($('modal-root'));
}
function updateZones(now) {
  if (lakeActive()) updateCastButton();
  if ($('tab-garden').classList.contains('active')) updateGrove(now);
  for (const [action,items] of [['garden',S.garden],['workshop',S.jobs]]) {
    const ready=Object.values(items).some(t=>t.end<=now);
    document.querySelector('.zones [data-action="'+action+'"]').classList.toggle('ready',ready);
  }
  Workshops.tick(now);
}
function openBarn() {
  const used = barnUsed(), cap = barnCap();
  let html = '<h3>📦 Амбар</h3>' +
    '<div class="hint">Заполнено: ' + used + '/' + cap + '</div>' +
    '<div class="bar barn-bar"><i style="width:' + Math.min(100, Math.round(100 * used / cap)) + '%"></i></div>';
  let any = false, total = 0;
  let group;
  const category = k => ITEMS[k].group || 'Сырьё';
  for (const key of Object.keys(ITEMS).sort((a,b)=>category(a).localeCompare(category(b)))) {
    const n = S.barn[key] || 0;
    if (!n) continue;
    any = true;
    if (group !== category(key)) {
      group = category(key);
      html+='<div class="section-title">'+group+'</div>';
    }
    const it = ITEMS[key];
    if (!it.sell) {
      html+=zoneRow(it.name+' ×'+n,'Посади на пустой грядке. Продать нельзя.','',spriteHTML(it.sprite));
      continue;
    }
    const price = sellPrice(key);
    total += price * n;
    html += '<div class="shop-item">' + spriteHTML(it.sprite) +
      '<div class="si-info"><div class="si-name">' + (RECIPES[key] || key === 'meal' ? '' : it.emoji + ' ') + it.name + ' ×' + n + '</div>' +
      '<div class="si-meta">' + price + ' 🪙 за штуку' + (S.upgrades.market ? ' (рынок +' + (10 * S.upgrades.market) + '%)' : '') + '</div></div>' +
      '<button class="btn small plain" data-action="sell-one" data-key="' + key + '">−1</button>' +
      '<button class="btn small" data-action="sell-item" data-key="' + key + '">Все: ' + (price * n) + ' 🪙</button></div>';
  }
  if (!any) html += '<div class="hint">Пока пусто. Собери урожай с грядок и продукты от животных!</div>';
  else if (total) html += '<button class="btn green wide" data-action="sell-all">💰 Продать всё, включая корм' + (S.barn.sowing?' (кроме посевных семян)':'') + ': +' + total + ' 🪙</button>';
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

function renderFieldTime(now) {
  let ready = 0, soonest = Infinity;
  for (const plot of S.plots) if (plot) {
    const p = cropProgress(plot,now);
    if (p.ready) ready++;
    else soonest = Math.min(soonest,p.left);
  }
  const el = $('field-time');
  const label = ready ? 'К сбору · '+ready : Number.isFinite(soonest) ? 'Сбор через '+fmtTime(soonest) : '';
  if (el.textContent !== label) el.textContent = label;
}
function tick() {
  if (!canPlay()) return;
  const now = Date.now();
  regenWater();
  renderFieldTime(now);
  updateZones(now);
  renderHelper(now);
  rollChallenge();
  for (let i = 0; i < S.plots.length; i++) {
    if (!ownsPlot(i)) continue;
    const plot = S.plots[i];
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
    wEl.textContent = '💧 ' + waterLabel();
    wEl.title = !rights.bundle && S.water.n < waterMax() ? '+1 через ' + fmtTime(Math.ceil(waterLeftMs() / 1000)) : 'Полный запас';
  }
  const db = $('daily-btn');
  if (db) db.classList.toggle('ready', dailyReady());
}
function renderAll() {
  if (!S.starterClaimed && $('tab-animals').classList.contains('active')) {
    document.querySelector('[data-tab="farm"]').click();
  }
  updateHud(); renderFarm(); renderAnimals(); renderQuests(); renderGarden(); renderLake();
  Workshops.refresh();
}

// Сервер запускает те же правила без интерфейса. Восстанавливаем только
// серверную копию. Время кадра используется только для подсечки в этом забросе.
let replaying = false;
function replayActions(input) {
  replaying = true;
  rights = input.rights;
  S = restoreState(input.saved || freshState(), input.paid);
  const noop = () => {};
  toast = closeModal = openModal = openShop = openBarn = openDaily = openAchievements =
    renderAll = updateHud = renderPlot = renderFarm = renderQuests = renderAnimals =
    showGoal = openSeedPicker = openWorkshop = beep = tone = noop;
  let recorded;
  save = (...args) => { if (args.length) recorded = args; };
  const commands = {
    seed:plantSeed, land:tapPlot, harvest:tapPlot, water:tapPlot, helper:toggleHelper,
    feed:feedAnimal, collect:collectAnimal, animal:buyAnimal, refund:sellAnimal,
    sell:sellItem, sellAll, upgrade:buyUpgrade, quest:claimQuest,
    daily:claimDaily, achievement:claimAchievement, challenge:claimChallenge,
    gear:buyGear, cast:castLine, strike, tree:treeAction, garden:claimGarden,
    mill:buyMill, donate:donateSun, craft, take:takeBatch
  };
  const tables = {sell:ITEMS, animal:ANIMALS, upgrade:UPGRADES, tree:TREES, craft:RECIPES, take:RECIPES};
  regenWater();
  for (const action of input.actions) {
    if (!Array.isArray(action) || action.length > 4) return null;
    const [op,key,second,third] = action;
    if (typeof op !== 'string' || !Object.hasOwn(commands,op)) return null;
    if (Object.hasOwn(tables,op) && (typeof key !== 'string' || !Object.hasOwn(tables[op],key))) return null;
    if (['land','harvest','water','seed','collect','feed','refund','garden','mill','donate'].includes(op) &&
        (!Number.isSafeInteger(key) || key < 0)) return null;
    if (op === 'seed' && (typeof second !== 'string' || !Object.hasOwn(CROPS,second) || typeof third !== 'boolean')) return null;
    if (op === 'gear' && !gearKeys.includes(key)) return null;
    if (op === 'quest' && !QUEST_TRACKS.some(t=>t.key===key && (!t.unlock || S.level>=t.unlock))) return null;
    if (op === 'achievement' && !ACHIEVEMENTS.some(a=>a.id===key)) return null;
    if (['sell','feed'].includes(op) && typeof second !== 'boolean') return null;
    if (['craft','take'].includes(op) && !slotsFor(RECIPES[key].station,S.mill).includes(second)) return null;
    if (['collect','feed','refund'].includes(op) && !S.animals[key]) return null;
    if (op === 'take' && S.jobs[second]?.key !== key) return null;
    recorded = null;
    commands[op](...action.slice(1));
    if (JSON.stringify(recorded) !== JSON.stringify(action)) return null;
  }
  return S;
}

// Browser event handlers
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el || !canStartAction()) return;
  regenWater();
  const a = el.dataset.action;
  if (a === 'track') {
    const key = el.dataset.key;
    if (!goalInfo(key)) return;
    S.trackedGoal = S.trackedGoal === key ? null : key;
    closeModal(); save(); renderPinned(); renderQuests();
    toast(S.trackedGoal ? 'Цель на экране фермы' : 'Цель снята');
  }
  else if (a === 'goal') showGoal(el.dataset.key);
  else if (a === 'tab') {
    if (el.dataset.tab === 'animals' && !S.starterClaimed) return showGoal('starter');
    SFX.click();
    if ($('tab-workshop').classList.contains('active')) Workshops.leave();
    if (lakeActive()) {
      cancelAnimationFrame(fishingFrame);
      $('lake-panel').replaceChildren();
      $('panorama').hidden=false;
      document.querySelector('main').scrollTop=0;
    }
    if ($('tab-garden').classList.contains('active')) {
      $('panorama').hidden = false;
      document.querySelector('main').scrollTop = 0;
      $('garden-goal').replaceChildren();
    }
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b === el));
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + el.dataset.tab));
    if (el.dataset.tab === 'animals') renderAnimals();
    if (el.dataset.tab === 'friends') renderFriends();
    if (el.dataset.tab === 'quests') renderQuests();
  }
  else if (a === 'water') openWater();
  else if (a === 'toggle-helper') { toggleHelper(); openWater(); }
  else if (a === 'lake') openLake();
  else if (a === 'lake-back') document.querySelector('nav [data-tab="farm"]').click();
  else if (a === 'tackle') openTackle();
  else if (a === 'gear') { buyGear(el.dataset.key); updateHud(); openTackle(); renderLake(); }
  else if (a === 'cast') { if (castLine()) lakeResult=''; renderLake(); }
  else if (a === 'strike' && !el.disabled && !e.detail) finishFishing(el.frameAt);
  else if (a === 'garden') openGarden();
  else if (a === 'garden-back') document.querySelector('nav [data-tab="farm"]').click();
  else if (a === 'garden-spot') tapGardenSpot(el);
  else if (a === 'tree') {
    const slot = +$('tree-picker').dataset.slot;
    if (!treeAction(el.dataset.key,slot)) return;
    closeModal(); renderGarden(); renderQuests(); updateHud();
  }
  else if (a === 'garden-claim') {
    claimGarden(+el.dataset.key);
    renderGarden();
    renderQuests(); updateHud();
  }
  else if (a === 'workshop') openWorkshop();
  else if (a === 'press') openWorkshop(PRESS);
  else if (a === 'workshop-back') document.querySelector('nav [data-tab="farm"]').click();
  else if (a === 'enter-shop' || a === 'shop-line') Workshops.select(el.dataset.key);
  else if (a === 'mill-buy' || a === 'sun-give') {
    if (Workshops.repeatedTap(e)) return;
    const step=+el.dataset.key;
    if (a==='mill-buy') {
      if (!buyMill(step)) return;
      if (!step) Workshops.built(PRESS);
    } else if (!donateSun(step)) return;
    Workshops.spent(e);
    renderAll();
    if (a==='mill-buy' && !step) openWorkshop();
  }
  else if (a === 'craft' || a === 'batch') {
    const [key,second]=el.dataset.key.split('|');
    const slot=second ? PRESS+' 2' : RECIPES[key].station;
    if (a==='craft' ? !craft(key,slot) : !takeBatch(key,slot)) return;
    updateHud(); renderAnimals(); renderQuests();
    Workshops.refresh(true);
  }
  else if (a === 'plot') tapPlot(+el.dataset.idx);
  else if (a === 'seed') plantSeed(+el.dataset.idx, el.dataset.crop);
  else if (a === 'own-seed') plantSeed(+el.dataset.key,'sunflower',true);
  else if (a === 'feed-mix') feedAnimal(+el.dataset.key,true);
  else if (a === 'feed') feedAnimal(+el.dataset.idx);
  else if (a === 'collect') collectAnimal(+el.dataset.idx);
  else if (a === 'buy-animal') buyAnimal(el.dataset.type);
  else if (a === 'sell-animal') askSellAnimal(+el.dataset.idx);
  else if (a === 'sell-animal-yes') sellAnimal(+el.dataset.idx);
  else if (a === 'buy-upgrade') buyUpgrade(el.dataset.key);
  else if (a === 'sell-item') sellItem(el.dataset.key, true);
  else if (a === 'sell-one') sellItem(el.dataset.key, false);
  else if (a === 'sell-all') warnFeedSale();
  else if (a === 'confirm-sell-all') sellAll();
  else if (a === 'claim') claimQuest(el.dataset.key);
  else if (a === 'claim-challenge') claimChallenge();
  else if (a === 'open-daily') openDaily();
  else if (a === 'claim-daily') claimDaily();
  else if (a === 'open-achievements') openAchievements();
  else if (a === 'claim-achievement') claimAchievement(el.dataset.id);
  else if (a === 'open-shop') openShop();
  else if (a === 'buy-star-plot') buyStarPlot();
  else if (a === 'check-stars') checkStarPlots().then(ok => {
    if (!ok) toast('Новых подтверждённых покупок пока нет');
  }).catch(() => toast('Не удалось проверить покупку'));
  else if (a === 'open-barn') { SFX.click(); openBarn(); }
  else if (a === 'close-modal') { SFX.click(); closeModal(); Workshops.refresh(); }
  else if (a === 'visit') visitFarm(el.dataset.id);
  else if (a === 'help') {
    e.stopPropagation();
    helpWater(el.dataset.id, +el.dataset.idx, el.dataset.crop, +el.dataset.planted);
  }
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
// Мышь и касание срабатывают при нажатии. Для клавиатуры остаётся click.
document.addEventListener('pointerdown', e => {
  const button=e.target.closest('[data-action="strike"]');
  if (!button || button.disabled || e.button!==0 || !e.isPrimary || !canStartAction()) return;
  e.preventDefault();
  const frames=button.frames;
  let i=frames.length-1;
  while (i>0 && frames[i].drawn>e.timeStamp) i--;
  if (!frames[i].disabled) finishFishing(frames[i].at);
});
document.addEventListener('visibilitychange', () => {
  if (!currentSession()) return;
  if (dirty) syncToServer();
  if (document.hidden) Music.stop();
  else Music.start();
});
window.addEventListener('pagehide', syncToServer);
window.addEventListener('online', syncToServer);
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
  paintSprites($('helper'));
  setInterval(tick, 400);
  if (standalone) return loadOffline();
  loadFromServer().then(() => {
    if (checkingServer || !currentSession()) return;
    if (!inTelegram) toast('👋 Демо-режим: играй здесь или открой в Telegram!', 2600);
    else toast('🌻 С возвращением на ферму, ' + S.name + '!');
  });
}
init();
