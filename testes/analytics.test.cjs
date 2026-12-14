'use strict';
function run(a,core,cycles=100000){
 let checks=0;const ok=(v,label)=>{checks++;if(!v)throw Error(label)};
 const near=(x,y)=>Math.abs(x-y)<1e-10;
 ok(JSON.stringify(a.sma([1,2,3,4],2))===JSON.stringify([null,1.5,2.5,3.5]),'SMA');
 ok(a.rsi([1,2,3,4],2).at(-1)===100,'alta RSI');
 ok(a.rsi([4,3,2,1],2).at(-1)===0,'queda RSI');
 ok(a.rsi([2,2,2,2],2).at(-1)===50,'RSI constante');
 ok(a.metrics([100,110,121]).volatility_per_bar<1e-10,'retorno constante');
 const flat=a.bootstrap([100,100,100],{paths:10,horizon:3});ok(flat.p05===0&&flat.p95===0&&flat.negative_fraction===0,'flat');
 const b1=a.bootstrap([100,90,110,105],{paths:50,horizon:5,seed:42});
 ok(JSON.stringify(b1)===JSON.stringify(a.bootstrap([100,90,110,105],{paths:50,horizon:5,seed:42})),'seed');
 ok(b1.p05<=b1.median&&b1.median<=b1.p95&&!b1.predictive,'quantis');
 const fixed=checks;let seed=20261213;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<cycles;i++){
  const p=1+rand()*10000,q=1+rand()*10000,r=1+rand()*10000;
  const values=[p,q,r],s=a.sma(values,2),v=a.rsi(values,2);
  ok(s[0]===null&&near(s[1],(p+q)/2)&&near(s[2],(q+r)/2),'SMA propriedade');
  ok(v[0]===null&&v[1]===null&&v[2]>=0&&v[2]<=100,'RSI limites');
  const m=a.metrics(values);ok(m.volatility_per_bar>=0&&Number.isFinite(m.volatility_per_bar),'volatilidade');
 }
 return {cycles,checks,fixed,failures:0,scope:'indicadores e estatística sintética; sem previsão'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/analytics.cjs'),require('../src/pregao-core.cjs')),null,2));
