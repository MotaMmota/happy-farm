const assert=require('node:assert/strict');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const {ledger}=require('../entitlements');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'farm-rights-'));
const shop=ledger(tmp);
for (const [i,keys] of [[],['tank'],['helper'],['tank','helper']].entries()) {
  const id='tg-'+i;
  for (const key of [...keys,'bundle','peach']) {
    const order=shop.prepare(id,key);
    if (key==='bundle') assert.equal(order.total_amount,[100,75,50,25][i]);
    assert.ok(!shop.confirm({pre_checkout_query:order}));
    const paid={...order,telegram_payment_charge_id:id+key};
    const msg={message:{from:{id:i},successful_payment:paid}};
    for(const override of [{currency:'USD'},{total_amount:1},{invoice_payload:'other'}])
      assert.ok(!shop.confirm({message:{from:{id:i},successful_payment:{...paid,...override}}}));
    assert.ok(!shop.confirm({message:{...msg.message,from:{id:99}}}));
    assert.ok(shop.confirm(msg));
    assert.ok(!shop.confirm(msg));
    assert.ok(!ledger(tmp).confirm(msg));
    assert.ok(!shop.prepare(id,key));
    assert.deepEqual(shop.rights(id),ledger(tmp).rights(id));
  }
  assert.ok(!shop.prepare(id,'helper'));
}
console.log('6. Receipts, duplicates, bundle discounts and restart OK');
