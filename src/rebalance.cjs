'use strict';
function check(ok,msg){if(!ok)throw new TypeError(msg)}
const valid=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
function rebalance(values,weights,rate){
 check(Array.isArray(values)&&Array.isArray(weights)&&values.length===weights.length&&values.length>=2&&values.length<=5&&values.every(valid)&&weights.every(valid)&&valid(rate)&&rate<1,'rebalanceamento inválido');
 const total=values.reduce((s,x)=>s+x,0),sum=weights.reduce((s,x)=>s+x,0);
 check(total>0&&Number.isFinite(total)&&Math.abs(sum-1)<1e-9,'capital ou pesos inválidos');
 const w=weights.map(x=>x/sum);
 // Solve E + fee(E) = starting marked equity, in normalized units.
 const old=values.map(x=>x/total),turn=e=>w.reduce((s,x,i)=>s+Math.abs(e*x-old[i]),0);
 let lo=0,hi=1;
 for(let i=0;i<60;i++){const mid=(lo+hi)/2;if(mid+rate*turn(mid)>1)hi=mid;else lo=mid}
 const e=lo,targets=w.map(x=>x*e*total),traded=turn(e)*total,fees=traded*rate;
 check(targets.every(valid)&&[fees,traded].every(valid)&&Math.abs(targets.reduce((s,x)=>s+x,0)+fees-total)<=Math.max(total*1e-12,Number.MIN_VALUE),'conservação patrimonial inválida');
 return {targets,traded,fees,turnover_fraction:traded/total};
}
function compare(core,holdings,reference,initial,rules,interval){
 check([5,10,20].includes(interval),'intervalo deve ser 5, 10 ou 20 barras');
 let units=holdings.map(s=>s.qty),fees=holdings.reduce((s,x)=>s+x.fee,0),turnover=0;
 const weights=holdings.map(s=>s.weight),events=[],equity=[initial];
 for(let i=0;i<reference.length;i++){
  if(i>0&&i%interval===0){
   const prices=holdings.map(s=>s.bars[i].open),values=units.map((u,j)=>u*prices[j]),rate=core.costAt(rules,reference[i].open_at).bps/10000;
   const r=rebalance(values,weights,rate);units=r.targets.map((x,j)=>x/prices[j]);
   fees+=r.fees;turnover+=r.traded;
   events.push({at:reference[i].open_at,fees:r.fees,traded:r.traded,turnover_fraction:r.turnover_fraction});
  }
  const value=units.reduce((s,u,j)=>s+u*holdings[j].bars[i].close,0);check(valid(value)&&value>0,'curva inválida');equity.push(value);
 }
 const final=equity.at(-1);
 check([fees,turnover,final/initial].every(valid),'resultado inválido');
 return {kind:'rebalanceamento_periodico_sintetico',historical_risk:require('./historical-risk.cjs').describe(equity),interval_bars:interval,equity,final_equity:final,return_fraction:final/initial-1,max_drawdown:core.drawdown(equity),fees,traded_value:turnover,events,approved:false,taxes_included:false};
}
module.exports={rebalance,compare};
