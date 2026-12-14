'use strict';
function run(r,portfolio,core,fixture,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const a=r.rebalance([70,30],[.5,.5],0);ok(a.targets[0]===50&&a.targets[1]===50&&a.fees===0,'zero cost');
 const b=r.rebalance([70,30],[.5,.5],.01);ok(Math.abs(b.fees-.4)<1e-10&&Math.abs(b.targets[0]-49.8)<1e-10,'analytic');
 const c=r.rebalance([50,50],[.5,.5],.01);ok(c.fees<1e-10,'no unnecessary cost');
 const bars=fixture(),series=[{instrument:'FICT3',rows:bars},{instrument:'MODE4',rows:bars.map((b,i)=>{const f=1+i/100;return {...b,instrument:'MODE4',open:b.open*f,high:b.high*f,low:b.low*f,close:b.close*f}})}];
 const cfg={positions:[{instrument:'FICT3',weight:.5},{instrument:'MODE4',weight:.5}],initial_cash:10000,source:'pregao-demo-v1',as_of:'2026-04-01T00:00:00.000Z',rebalance_every:10};
 const rules=[{id:'fixture',kind:'illustrative',from:'2000-01-01T00:00:00.000Z',until:'2100-01-01T00:00:00.000Z',bps:10}];
 const p=portfolio.evaluate(core,series,cfg,rules),q=p.comparison;
 ok(q.events.length===5&&q.equity.length===p.equity.length,'schedule');
 ok(q.fees>=p.fees&&!q.approved,'costs/veto');
 ok(q.events.every((e,i)=>e.at===bars[(i+1)*10].open_at),'opening execution');
 const fixed=checks;let seed=20261214;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<cycles;i++){
  const values=[rand()*100000+1,rand()*100000+1,rand()*100000+1],x=rand(),y=rand()*(1-x),w=[x,y,1-x-y],rate=rand()*.02;
  const z=r.rebalance(values,w,rate),old=values.reduce((s,x)=>s+x,0),n=z.targets.reduce((s,x)=>s+x,0);
  ok(Math.abs(n+z.fees-old)<old*1e-10,'conservation');
  ok(z.targets.every((t,j)=>Math.abs(t/n-w[j])<1e-10),'allocation');
  ok(Math.abs(z.fees-rate*z.targets.reduce((s,t,j)=>s+Math.abs(t-values[j]),0))<old*1e-10,'fees');
 }
 return {cycles,checks,fixed,failures:0,scope:'rebalanceamento sintético, conservação e custos'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/rebalance.cjs'),require('../src/portfolio.cjs'),require('../src/pregao-core.cjs'),require('../src/demo.cjs').fixture),null,2));
