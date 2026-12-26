'use strict';
const {Pool} = require('pg');
const {useLedger} = require('./stars');
const {rightsFor} = require('./entitlements');

// Одна строка на ферму. Игровая запись не может заменить чеки или права.
const schema = `
  CREATE TABLE IF NOT EXISTS happy_farm_accounts (
    account_id text PRIMARY KEY,
    position_id bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
    profile jsonb CHECK (jsonb_typeof(profile) = 'object'),
    stars jsonb CHECK (jsonb_typeof(stars) = 'object'),
    grants jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(grants) = 'array')
  );
  CREATE TABLE IF NOT EXISTS happy_farm_recovery (
    account_id text PRIMARY KEY,
    ticket text NOT NULL UNIQUE,
    source_revision bigint NOT NULL,
    source_time bigint NOT NULL,
    fingerprint text NOT NULL,
    candidate jsonb NOT NULL,
    submitted_at timestamptz NOT NULL DEFAULT now(),
    restored_at timestamptz
  )`;
const saveProfile = `
  INSERT INTO happy_farm_accounts (account_id, profile) VALUES ($1,$2)
  ON CONFLICT (account_id) DO UPDATE SET profile = excluded.profile`;
const saveStars = `
  INSERT INTO happy_farm_accounts (account_id, stars) VALUES ($1,$2)
  ON CONFLICT (account_id) DO UPDATE SET stars = excluded.stars`;

function open(address, bots, deferBot) {
  const url = new URL(address);
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('Invalid database scheme');
  if (!['127.0.0.1','localhost','[::1]'].includes(url.hostname)) {
    url.searchParams.set('sslmode','verify-full');
  }
  const pool = new Pool({connectionString:url.href, max:5, connectionTimeoutMillis:10000,
    idleTimeoutMillis:15000, statement_timeout:10000, application_name:'happy-farm'});
  pool.on('error', () => console.error('PostgreSQL connection interrupted'));

  async function transaction(fn) {
    const client = await pool.connect();
    let discard = false;
    try {
      await client.query('BEGIN');
      const value = await fn(client);
      await client.query('COMMIT');
      return value;
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch { discard = true; }
      throw error;
    } finally { client.release(discard); }
  }

  // Два запуска при деплое не должны заново создавать фермы или менять порядок рейтинга.
  const ready = transaction(async db => {
    await db.query('SELECT pg_advisory_xact_lock(43217, 0)');
    await db.query(schema);
    for (const [id,bot] of Object.entries(bots)) {
      await db.query('INSERT INTO happy_farm_accounts (account_id,profile) VALUES ($1,$2) ON CONFLICT DO NOTHING',[id,bot]);
    }
  });

  async function run({ids,leaderboard,write,bots:withBots}, action) {
    await ready;
    const keys = [...new Set([...ids,...(withBots ? Object.keys(bots) : [])])].sort();
    return transaction(async db => {
      // Блокировки работают и для первого сохранения, когда строки ещё нет.
      // Два встречных полива всегда захватывают фермы в одном порядке.
      if (write || withBots) {
        const locks = write ? keys : Object.keys(bots);
        await db.query(`SELECT pg_advisory_xact_lock(43218, lock_id)
          FROM (SELECT DISTINCT hashtext(k) AS lock_id FROM unnest($1::text[]) AS t(k) ORDER BY 1) s`,[locks]);
      }
      const result = leaderboard ? await db.query(`
        SELECT account_id, CASE WHEN account_id LIKE 'bot-%' THEN profile ELSE
          jsonb_build_object('name',profile->'name','state',jsonb_build_object(
            'level',profile#>'{state,level}','xp',profile#>'{state,xp}','coins',profile#>'{state,coins}'))
          END AS profile
        FROM happy_farm_accounts WHERE profile IS NOT NULL AND
          (account_id LIKE 'bot-%' OR account_id LIKE $1) ORDER BY position_id`,[leaderboard+'%'])
        : await db.query('SELECT account_id,profile,stars,grants FROM happy_farm_accounts WHERE account_id = ANY($1::text[])',[keys]);
      const players = Object.create(null), receipts = Object.create(null), grants = Object.create(null);
      for (const row of result.rows) {
        if (row.profile) players[row.account_id] = row.profile;
        if (row.stars) receipts[row.account_id] = row.stars;
        if (row.grants) grants[row.account_id] = row.grants;
      }
      const changed = new Map();
      let snapshot;
      const store = {
        players,
        // Заявка не меняет ферму, рейтинг или чеки. Через API её нельзя одобрить.
        async requestRecovery(id, ticket, revision, time, fingerprint, candidate) {
          if (!write || keys.length !== 1 || keys[0] !== id || !/^tg-\d+$/.test(id)) return null;
          const result = await db.query(`
            INSERT INTO happy_farm_recovery (account_id,ticket,source_revision,source_time,fingerprint,candidate)
            SELECT $1,$2,$3,$4,$5,$6 WHERE NOT EXISTS
              (SELECT 1 FROM happy_farm_accounts WHERE account_id=$1)
            ON CONFLICT (account_id) DO NOTHING RETURNING ticket`,
            [id,ticket,revision,time,fingerprint,candidate]);
          if (result.rowCount) return result.rows[0].ticket;
          const old = await db.query(`
            SELECT ticket FROM happy_farm_recovery
            WHERE account_id=$1 AND fingerprint=$2 AND restored_at IS NULL`,[id,fingerprint]);
          return old.rows[0]?.ticket;
        },
        stars:useLedger(receipts,deferBot,(id,record)=>changed.set(id,record)),
        entitlements:{rights:id=>rightsFor(grants[id] || [],id)},
        persist(next=players) { snapshot = next; }
      };
      const response = await action(store);
      if (snapshot) {
        // При чтении рейтинга сохраняются только изменения у ботов.
        for (const id of write ? keys : Object.keys(bots)) {
          if (snapshot[id]) await db.query(saveProfile,[id,snapshot[id]]);
        }
      }
      for (const [id,record] of changed) {
        if (!write || !keys.includes(id)) throw new Error('Unexpected receipt owner');
        await db.query(saveStars,[id,record]);
      }
      return response;
    });
  }

  return {ready, run, close:()=>pool.end()};
}

module.exports = {open};
