const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createStars } = require('../stars');

async function test() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'farm-stars-'));
  const bot = async (method, body) => ({ method, ...body });
  const stars = createStars(dir, bot);
  const id = 'tg-51';
  assert.equal(await stars.invoice('dev-demo', 0), null);
  assert.equal(await createStars(dir, null).invoice(id, 0), null);
  for (let i = 0; i < 3; i++) {
    const bill = await stars.invoice(id, i);
    assert.equal(bill.method, 'createInvoiceLink');
    assert.equal(bill.currency, 'XTR');
    assert.equal(bill.prices[0].amount, 25);
    assert.equal((await stars.invoice(id, i)).payload, bill.payload);
    const item = { currency: 'XTR', total_amount: 25, invoice_payload: bill.payload };
    const from = { id: 51 };
    const check = changes => stars.update({ pre_checkout_query: { ...item, from, id: 'first', ...changes } });
    assert.equal((await check({ from: { id: 52 } })).ok, false);
    assert.equal((await check({ total_amount: 1 })).ok, false);
    assert.equal((await check({ currency: 'USD' })).ok, false);
    assert.equal((await check()).ok, true);
    assert.equal((await check({ id: 'second' })).ok, false);
    assert.equal(stars.count(id), i);
    const pay = charge => stars.update({ message: { from, successful_payment: {
      ...item, telegram_payment_charge_id: charge
    } } });
    await pay('receipt-' + i);
    await pay('receipt-' + i);
    assert.equal((await pay('duplicate-' + i)).method, 'refundStarPayment');
    assert.equal((await check()).ok, false);
    assert.equal(await stars.invoice(id, i), null);
    assert.equal(createStars(dir, null).count(id), i + 1);
  }
  assert.equal(await stars.invoice(id, 3), null);
  assert.equal(stars.count('tg-52'), 0);
  console.log('Stars OK');
}
test().catch(error => { console.error(error); process.exitCode = 1; });
