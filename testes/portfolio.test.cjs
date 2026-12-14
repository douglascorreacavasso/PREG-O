'use strict';
function run(p,core,fixture,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const rejects=(fn,m)=>{let threw=false;try{fn()}catch{threw=true}ok(threw,m)};
 const bars=fixture(),series=[{instrument:'FICT3',rows:bars},{instrument:'MODE4',rows:bars.map(b=>({...b,instrument:'MODE4',open:b.open*2,high:b.high*2,low:b.low*2,close:b.close*2}))}];
 const cfg={positions:[{instrument:'FICT3',weight:.4},{instrument:'MODE4',weight:.6}],initial_cash:10000,source:'pregao-demo-v1',as_of:'2026-04-01T00:00:00.000Z'};
 const rules=[{id:'fixture',kind:'illustrative',from:'2000-01-01T00:00:00.000Z',until:'2100-01-01T00:00:00.000Z',bps:10}];
 const v=p.evaluate(core,series,cfg,rules);
 ok(Math.abs(v.correlation.matrix[0][1]-1)<1e-12,'correlation');
 ok(Math.abs(v.concentration.hhi-.52)<1e-12,'HHI');
 ok(Math.abs(v.assets.reduce((s,a)=>s+a.final_weight,0)-1)<1e-12,'weights');
 ok(Math.abs(v.fees-10000/1.001*.001)<1e-8,'fees');
 ok(v.stress.every(s=>Math.abs(s.stressed_equity-v.final_equity-s.loss)<1e-8),'stress');
 ok(!v.approved&&!v.real_money,'no approval');
 ok(p.correlation([1,1,1],[2,3,4])===null,'undefined constant');
 ok(Math.abs(p.correlation([1,2,3],[3,2,1])+1)<1e-12,'inverse');
 rejects(()=>p.evaluate(core,[series[0],{...series[1],rows:series[1].rows.slice(1)}],cfg,rules),'calendar gap');
 rejects(()=>p.evaluate(core,[series[0],{...series[1],rows:series[1].rows.map(b=>({...b,synthetic:false}))}],cfg,rules),'real data');
 rejects(()=>p.allocation([{instrument:'A',weight:.5},{instrument:'A',weight:.5}]),'duplicate');
 const fixed=checks;let seed=20261213;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<cycles;i++){
  const a=rand(),b=rand()*(1-a),c=1-a-b,w=p.allocation([{instrument:'A',weight:a},{instrument:'B',weight:b},{instrument:'C',weight:c}]);
  ok(Math.abs(w.reduce((s,x)=>s+x.weight,0)-1)<1e-12&&w.every(x=>x.weight>=0),'normalized');
  const x=[rand(),rand(),rand(),rand()],y=x.map(t=>2*t+1);
  ok(Math.abs(p.correlation(x,y)-1)<1e-10,'linear correlation');
 }
 return {cycles,checks,fixed,failures:0,scope:'pesos e correlações sintéticos; carteira completa e rejeições em fixture'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/portfolio.cjs'),require('../src/pregao-core.cjs'),require('../src/demo.cjs').fixture),null,2));
