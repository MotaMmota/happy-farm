// Неделя, 12 минут в сутки. Не записывает отчёты и не меняет игру.
'use strict';
const assert=require('node:assert/strict');
const run=require('./play.cjs');
const play=require('./strategies.cjs');
function week(style,seed,baseline,visits) {
  const r=run(play,style,seed,[],'after',{baseline,visits}).at(-1);
  assert.equal(r.active,7*720);
  return {xp:r.xp+25*r.level*(r.level-1),commands:r.actions};
}
function pair(style,seed,baseline) {
  const two=week(style,seed,baseline,2),four=week(style,seed,baseline,4);
  const gap=Math.round((four.xp/two.xp-1)*1000)/10;
  return {two,four,gap};
}
for(const style of ['calm','profit','chain']) {
  for(const seed of [17,49,103]) {
    const before=pair(style,seed,true),after=pair(style,seed,false);
    console.log(JSON.stringify({style,seed,before,after}));
    assert.ok(Math.abs(after.gap)<Math.abs(before.gap));
  }
}
