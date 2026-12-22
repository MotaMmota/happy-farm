'use strict';
const PREMIUM = {
  peach: {name:'Персиковое дерево', price:25},
  tank: {name:'Запас до 50', price:25},
  helper: {name:'Помощник', price:50},
  bundle: {name:'Помощник и безлимит', price:100}
};
function priceFor(k, owned) {
  if (!Object.hasOwn(PREMIUM,k) || owned[k] || (owned.bundle && k!=='peach')) return 0;
  if (k!=='bundle') return PREMIUM[k].price;
  return PREMIUM.bundle.price-(owned.tank?PREMIUM.tank.price:0)-(owned.helper?PREMIUM.helper.price:0);
}
if (typeof module!=='undefined') module.exports={PREMIUM,priceFor};
