'use strict';
// Not exposed by HTTP. Only the isolated demo/test harness supplies synthetic messages.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const {priceFor}=require('./public/premium');
function rightsFor(records,id) {
  const owned={};
  for (const r of records) if (r.id===id) {
    owned[r.key]=true;
    if (r.key==='peach') owned.seed=r.seed;
  }
  return owned;
}
function ledger(directory) {
  const file=path.join(directory,'entitlements.json');
  let records=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[];
  const pending=new Map();
  const rights=id=>rightsFor(records,id);
  function prepare(id,key) {
    const amount=priceFor(key,rights(id));
    if (!amount) return null;
    const payload=crypto.randomUUID();
    pending.set(payload,{id,key,amount});
    return {invoice_payload:payload,total_amount:amount,currency:'XTR'};
  }
  function confirm(event) {
    const m=event.message, p=m?.successful_payment, charge=p?.telegram_payment_charge_id;
    if (!charge || records.some(r=>r.charge===charge)) return false;
    const order=pending.get(p.invoice_payload);
    if (!order || order.id!=='tg-'+m.from?.id || p.currency!=='XTR' ||
        p.total_amount!==order.amount || priceFor(order.key,rights(order.id))!==order.amount) return false;
    const next=records.concat({...order, charge, seed:crypto.randomBytes(4).readUInt32LE()});
    fs.writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600,flush:true});
    fs.renameSync(file+'.tmp',file);
    pending.delete(p.invoice_payload);
    records=next;
    return true;
  }
  return {prepare,confirm,rights};
}
module.exports={ledger,rightsFor};
