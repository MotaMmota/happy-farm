// node tests/pet.cjs (Node 18+). Только loopback, временные профили и виртуальное время.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { once } = require('node:events');
const { createRequire } = require('node:module');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const source = read('server.js');
const listen = source.indexOf('server.listen(');
assert.ok(listen > 0, 'Не удалось отделить запуск сервера от обработчиков');
const serverCode = source.slice(0, listen);
const clientCode = read('public/economy.js') + '\n' +
  read('public/game.js').split("document.addEventListener('click'")[0];

async function checkClient() {
  const events = [];
  const app = vm.runInNewContext(clientCode + `
    S.wheatCollected = WHEAT_GOAL;
    grantStarter(S);
    SFX.animal = type => events.push(type);
    toast = text => events.push(text);
    haptic = kind => events.push(kind);
    save = () => events.push('save');
    ({
      snapshot: () => JSON.stringify(S),
      pet(reply) {
        apiFetch = async () => reply;
        return petAnimal('dev-owner', 0);
      }
    })
  `, { events, setTimeout() {} });
  const before = app.snapshot();
  await app.pet({ result: 'happy', type: 'goat' });
  assert.deepEqual(events.slice(0, 2), ['goat', 'light']);
  assert.match(events[2], /Коза/);
  await app.pet({ result: 'followed', type: 'goat' });
  assert.equal(app.snapshot(), before);
  assert.ok(!events.includes('save'));
  console.log('OK: reaction, sound and stale followed response');
}

async function checkFarms(size) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'farm-pet-'));
  const disk = () => JSON.parse(fs.readFileSync(path.join(tmp, 'data', 'players.json'), 'utf8'));
  let now = 1800000000000;
  let server, base;
  async function start() {
    // Используем настоящий HTTP-обработчик, исключая стандартный запуск на всех интерфейсах.
    server = vm.runInNewContext('Math.random = () => 0.01;\n' + serverCode + '\nserver', {
      __dirname: tmp, require: createRequire(path.join(root, 'server.js')),
      process: { env: {} }, Date: { now: () => now }, URL, console
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    base = 'http://127.0.0.1:' + server.address().port;
  }
  async function stop() {
    if (!server?.listening) return;
    await new Promise(resolve => server.close(resolve));
  }
  async function api(uid, route, body, status = 200) {
    const response = await fetch(base + '/api/' + route + '?uid=' + uid, {
      method: body ? 'POST' : 'GET', headers: { Connection: 'close' }, body: JSON.stringify(body)
    });
    assert.equal(response.status, status, route);
    return response.json();
  }
  const pet = (animalIndex, targetId = 'dev-owner') =>
    api(targetId === 'dev-guest' ? 'owner' : 'guest', 'pet', { targetId, animalIndex });
  async function checkPet(id, index) {
    const expected = disk();
    const animal = expected[id].state.animals[index];
    animal.lastPetAt = now;
    assert.deepEqual(await pet(index, id), { result: 'happy', type: animal.type });
    assert.deepEqual(await pet(index, id), { result: 'cooldown' });
    // Сравниваем профили целиком, включая владельцев, порядок, fedAt и все ресурсы.
    assert.deepEqual(disk(), expected);
  }
  try {
    await start();
    const starter = { ownedPlots: 6, starterClaimed: true, wheatCollected: 4, level: 7 };
    const animals = [{ type: 'chicken', fedAt: null }, { type: 'goat', fedAt: now - 12000 }];
    await api('owner', 'sync', { revision: 0, state: { ...starter, animals,
      plots: [{ crop: 'wheat', plantedAt: now }] } });
    await api('guest', 'sync', { revision: 0, state: { ...starter,
      upgrades: { barn: Math.max(0, size - 6) },
      animals: Array.from({ length: size }, () => ({ type: 'chicken', fedAt: now - 1000 })) } });
    const tab = await api('owner', 'state');
    const guest = await api('guest', 'state');
    assert.equal(guest.state.animals.length, size);
    const visit = () => api('guest', 'farm/dev-owner');
    assert.deepEqual((await visit()).animals, ['chicken', 'goat']);
    // Имитируем отказ записи. Неудачная попытка не запускает паузу в памяти.
    const blocked = path.join(tmp, 'data', 'players.json.tmp');
    fs.mkdirSync(blocked);
    try {
      await api('guest', 'pet', { targetId:'dev-owner', animalIndex:0 }, 500);
      assert.deepEqual(await api('owner', 'state'), tab);
    } finally { fs.rmdirSync(blocked); }
    await checkPet('dev-owner', 0);
    await checkPet('dev-owner', 1);
    assert.deepEqual((await visit()).animals, ['chicken', 'goat']);
    assert.equal((await api('guest', 'farm/bot-zina')).isBot, true);
    await checkPet('bot-zina', 0);

    // Хозяин открыл вкладку до визита и сохранился после него.
    const expected = disk();
    await api('owner', 'sync', tab);
    await api('owner', 'sync', tab, 409);
    await api('guest', 'sync', guest);
    await stop();
    await start();
    for (const id of ['owner', 'guest']) {
      const { state } = await api(id, 'state');
      assert.deepEqual(state.animals, expected['dev-' + id].state.animals, id);
    }
    now += 299999;
    assert.equal((await pet(0)).result, 'cooldown');
    assert.equal((await pet(1)).result, 'cooldown');
    now++;
    await checkPet('dev-owner', 0);
    await checkPet('dev-owner', 1);
    const seed = await api('owner', 'state');
    const action = { owner:'demo:dev-guest', revision:(await api('guest','state')).revision,
      targetId:'dev-owner', plotIndex:0, crop:'wheat', plantedAt:seed.state.plots[0].plantedAt };
    const ripe = await api('guest', 'help', { ...action, saveId:'1'.repeat(32) });
    assert.equal(ripe.ok, false);
    assert.match(ripe.error, /не нужен/);
    seed.state.plots[0] = { crop:'wheat', plantedAt:now };
    await api('owner', 'sync', seed);
    const water = await api('guest', 'help', { ...action, plantedAt:now, saveId:'2'.repeat(32) });
    assert.equal(water.ok, true);
    assert.equal(water.reward, 5);
    assert.equal((await visit()).plots[0].watered, true);
    assert.equal((await api('guest', 'state')).state.coins, guest.state.coins + 5);
    // Обратный визит к фермеру с единственной стартовой курицей.
    if (size === 1) await checkPet('dev-guest', 0);
    // У нового животного на месте проданного нет чужой паузы, даже если тип совпал.
    const replacement = await api('owner', 'state');
    replacement.state.animals[1] = { type: 'goat', fedAt: null };
    replacement.state.counters.animalsBought++;
    await api('owner', 'sync', replacement);
    await checkPet('dev-owner', 1);
    console.log('OK: pasture ' + size + ', chicken, fed goat, bot, tab, restart, 5 min, watering');
  } finally {
    await stop();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

async function main() {
  await checkClient();
  for (const size of [1, 6, 8, 11]) await checkFarms(size);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
