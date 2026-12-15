'use strict';
function run(risk,portfolio,cycles=100000){
 let checks=0;const ok=(v,m)=>{checks++;if(!v)throw Error(m)},near=(a,b)=>Math.abs(a-b)<1e-12;
 const curve=losses=>{let x=100;return [999,100,...losses.map(l=>{x*=1-l;return x})]};
 const a=risk.describe(curve([...Array(18).fill(0),.1,.2]));
 ok(a.observations===20&&a.entry_interval_excluded,'exclude entry');
 ok(near(a.tail[0].var_fraction,.1)&&near(a.tail[0].es_fraction,.2),'rank and tail');
 ok(a.tail[1].status==='amostra_insuficiente'&&a.tail[1].es_amount===null,'99 unavailable');
 ok(a.loss_observations===2&&near(a.loss_frequency,.1),'frequency');
 ok(near(a.tail[0].es_amount,a.valuation_base*.2),'amount base');
 const b=risk.describe(curve([...Array(19).fill(0),.1,.2]));
 ok(near(b.tail[0].es_fraction,(.2+.05*.1)/1.05),'fractional tail');
 const c=risk.describe(curve([...Array(99).fill(0),.2]));
 ok(c.tail[1].status==='descritivo'&&near(c.tail[1].es_fraction,.2),'99 enough');
 ok(risk.describe(curve(Array(20).fill(-.01))).tail[0].var_fraction<0,'signed gains retained');
 ok(risk.describe(curve(Array(19).fill(0))).tail[0].var_fraction===null,'95 unavailable');
 ok(!a.approved&&!a.predictive&&!a.real_money,'not predictive');
 ok(portfolio.correlation(Array(7).fill(.1),[1,2,3,4,5,6,7])===null,'constant decimal');
 ok(near(portfolio.correlation([1e200,2e200,3e200],[1e200,2e200,3e200]),1),'large values');
 ok(near(portfolio.correlation([1e-200,2e-200,3e-200],[3e-200,2e-200,1e-200]),-1),'tiny values');
 let failed=false;try{risk.describe([1,0,1])}catch{failed=true}ok(failed,'invalid curve');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const l=.05+(i%500)/10000,h=l+.1,n=20+i%20;
  const r=risk.describe(curve([...Array(n-2).fill(0),l,h]));
  const m=n*.05;
  ok(near(r.tail[0].var_fraction,l)&&near(r.tail[0].es_fraction,(h+(m-1)*l)/m),'tail with changing sample');
  ok(r.tail[1].status==='amostra_insuficiente'&&portfolio.correlation(Array(3+i%9).fill((i+1)/999),Array.from({length:3+i%9},(_,j)=>j))===null,'small sample and constant correlation');
 }
 return {cycles,checks,fixed,failures:0,scope:'perdas empíricas e correlações sintéticas'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/historical-risk.cjs'),require('../src/portfolio.cjs')),null,2));
