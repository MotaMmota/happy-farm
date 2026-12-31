// Снимок для сравнения до и после изменений интерфейса. Только виртуальные часы и память.
'use strict';
const run=require('./play.cjs');
const result=run(function(){
  const {advance,reload}=setup(73);
  const rows=[];
  const snapshot=()=>JSON.stringify([S.barn,S.coins,S.jobs,S.xp,S.counters.batches]);
  function denied(action){
    const before=snapshot();
    assert.equal(action(),false);
    assert.equal(snapshot(),before);
  }
  for(const [key,r] of Object.entries(RECIPES)){
    for(const mill of r.station===PRESS?[1,2,3]:[1]){
      for(const slot of slotsFor(r.station,mill)){
        S={...freshState(),muted:true,level:r.unlock-1,mill,sunStep:7,barn:{...r.inputs},coins:100};
        const start=()=>craft(key,slot), take=()=>takeBatch(key,slot);
        denied(start);
        S.level++;
        if(r.goal){S.sunStep=r.goal-1; denied(start); S.sunStep++;}
        if(r.station===PRESS || r.inputs.meal || r.inputs.oil){
          S.mill=0; denied(start); S.mill=mill;
        }
        for(const k of Object.keys(r.inputs)){
          S.barn[k]--; denied(start); S.barn[k]++;
        }
        if(r.fee){S.coins=r.fee-1; denied(start); S.coins=100;}
        const seconds=Math.round(r.seconds*(mill>1?0.8:1));
        const end=Date.now()+seconds*1000;
        assert.ok(start());
        assert.equal(S.coins,100-(r.fee||0));
        assert.equal(barnUsed(),0);
        denied(start); denied(take);
        advance(seconds-0.001); reload();
        assert.equal(S.jobs[slot].end,end);
        denied(take);
        advance(0.001);
        assert.equal(Date.now(),end);
        S.barn={wheat:barnCap()}; denied(take);
        S.barn={}; advance(86400); reload(); denied(start);
        assert.ok(take()); denied(take); reload(); denied(take);
        assert.equal(Object.keys(S.jobs).length,0);
        assert.equal(S.counters.batches,1);
        assert.equal(S.xp,r.xp);
        assert.deepEqual(S.barn,{[key]:r.qty,...r.extra});
        rows.push({key,slot,mill,recipe:r,seconds,coins:S.coins,barn:S.barn,xp:S.xp});
      }
    }
  }
  S={...freshState(),muted:true,level:16,mill:3,sunStep:7,starPlots:2,barn:{}};
  const parallel=['flour','bread','oil','kernels','soup','juice','cheese','cowFeed'];
  for(const key of parallel){
    const r=RECIPES[key];
    S.barn={...r.inputs};
    assert.ok(craft(key,key==='kernels'?PRESS+' 2':r.station));
  }
  const jobs=JSON.stringify(Object.entries(S.jobs).sort());
  advance(70); reload();
  assert.equal(S.starPlots,2);
  assert.equal(JSON.stringify(Object.entries(S.jobs).sort()),jobs);
  assert.ok(takeBatch('juice')); denied(()=>takeBatch('soup'));
  S.barn.apple=2; assert.ok(craft('juice'));
  advance(3600); reload();
  for(const [slot,j] of Object.entries(S.jobs)) assert.ok(takeBatch(j.key,slot));
  assert.equal(S.counters.batches,9);
  return rows;
});
console.log(JSON.stringify(result,null,2));
