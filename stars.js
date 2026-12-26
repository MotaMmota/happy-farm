'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PRICE = 25, LIMIT = 3;

// File adapter for local runs. Hosted receipts use a database transaction.
function createStars(directory, callBot) {
  const file = path.join(directory, 'stars.json');
  const ledger = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  return useLedger(ledger, callBot, (id, record) => {
    const next = { ...ledger, [id]: record };
    fs.writeFileSync(file + '.tmp', JSON.stringify(next), { mode: 0o600, flush: true });
    fs.renameSync(file + '.tmp', file);
  });
}
function useLedger(ledger, callBot, saveRecord) {
  function commit(id, record) {
    saveRecord(id, record);
    ledger[id] = record;
  }
  const count = id => ledger[id]?.receipts.length || 0;
  function offer(id) {
    return { count: count(id), price: PRICE, enabled: !!callBot && /^tg-\d+$/.test(id) };
  }
  async function invoice(id, expected) {
    if (!offer(id).enabled || expected !== count(id) || expected >= LIMIT) return null;
    const record = ledger[id] || { receipts: [] };
    if (!record.payload) {
      commit(id, { ...record, payload: 'plot:' + crypto.randomBytes(24).toString('hex') });
    }
    return callBot('createInvoiceLink', {
      title: 'Грядка за звёзды ' + (expected + 1) + ' из 3',
      description: 'Одна постоянная грядка на вашей ферме. Разовая покупка.',
      currency: 'XTR', prices: [{ label: 'Грядка', amount: PRICE }],
      payload: ledger[id].payload, provider_token: ''
    });
  }
  async function update(event) {
    const query = event.pre_checkout_query;
    const payment = event.message?.successful_payment;
    const item = query || payment;
    if (!item || !item.invoice_payload?.startsWith('plot:')) return;
    const user = (query || event.message).from.id;
    const id = 'tg-' + user;
    const record = ledger[id];
    const valid = record && record.payload === item.invoice_payload &&
      item.currency === 'XTR' && item.total_amount === PRICE && count(id) < LIMIT;
    if (query) {
      const ok = !!valid && (record.query === query.id || !(record.until > Date.now()));
      if (ok) commit(id, { ...record, query: query.id, until: Date.now() + 120000 });
      return callBot('answerPreCheckoutQuery', { pre_checkout_query_id: query.id, ok,
        ...(!ok && { error_message: 'Покупка уже обрабатывается или счёт устарел. Откройте магазин заново.' }) });
    }
    const charge = payment.telegram_payment_charge_id;
    if (!charge) throw new Error('Missing receipt');
    if (record?.receipts.some(r => r.charge === charge)) return;
    if (!valid) {
      // A late second charge for the same slot must not buy the next one.
      if (record?.receipts.some(r => r.payload === item.invoice_payload)) {
        return callBot('refundStarPayment', { user_id: user, telegram_payment_charge_id: charge });
      }
      throw new Error('Unmatched plot payment');
    }
    commit(id, { receipts: [...record.receipts, { charge, payload: record.payload, amount: PRICE }] });
  }
  return { offer, invoice, update, count };
}
module.exports = { createStars, useLedger };
