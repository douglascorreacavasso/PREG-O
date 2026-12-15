'use strict';
// Sentinela: carteira estática, sem ordens, alavancagem, vendas a descoberto ou recomendação.
function check(ok,msg){if(!ok)throw new TypeError(msg)}
const finite=x=>typeof x==='number'&&Number.isFinite(x);
function allocation(raw){
 check(Array.isArray(raw)&&raw.length>=2&&raw.length<=5,'carteira exige 2 a 5 ativos');
 const seen=new Set();
 const positions=raw.map(x=>{
  check(x&&typeof x.instrument==='string'&&x.instrument.length>0&&x.instrument.length<=128&&!seen.has(x.instrument)&&finite(x.weight)&&x.weight>=0&&x.weight<=1,'posição inválida');
  seen.add(x.instrument);return {instrument:x.instrument,weight:x.weight};
 });
 const sum=positions.reduce((s,x)=>s+x.weight,0);
 check(Math.abs(sum-1)<=1e-9,'pesos devem totalizar 100%');
 return positions.map(x=>({...x,weight:x.weight/sum}));
}
function correlation(x,y){
 check(x.length===y.length&&x.length>=2&&x.every(finite)&&y.every(finite),'séries incompatíveis');
 // Constância deve ser testada antes da média: arredondamento pode gerar variância espúria.
 if(x.every(v=>v===x[0])||y.every(v=>v===y[0]))return null;
 const sx=x.reduce((m,v)=>Math.max(m,Math.abs(v)),0),sy=y.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
 const X=x.map(v=>v/sx),Y=y.map(v=>v/sy),n=x.length,mx=X.reduce((s,v)=>s+v/n,0),my=Y.reduce((s,v)=>s+v/n,0);
 let xx=0,yy=0,xy=0;
 for(let i=0;i<n;i++){const a=X[i]-mx,b=Y[i]-my;xx+=a*a;yy+=b*b;xy+=a*b}
 check([xx,yy,xy].every(finite),'variância inválida');
 if(xx===0||yy===0)return null;
 return Math.max(-1,Math.min(1,(xy/Math.sqrt(xx))/Math.sqrt(yy)));
}
function evaluate(core,series,config,rules){
 const positions=allocation(config.positions),initial=config.initial_cash;
 check(finite(initial)&&initial>0&&initial<=10000000,'capital inválido');
 check(Array.isArray(series)&&series.length===positions.length,'séries ausentes');
 const data=positions.map(p=>{
  const rows=series.find(s=>s.instrument===p.instrument)?.rows;
  check(Array.isArray(rows)&&rows.length<=2000,'histórico inválido');
  const validated=rows.map(core.makeBar);
  check(validated.every(b=>b.synthetic&&b.instrument===p.instrument&&b.source===config.source),'origem incompatível');
  const snapshot=core.asOf(validated,{instrument:p.instrument,source:config.source,at:config.as_of});
  const bars=snapshot.map(b=>{
   const first=core.asOf(validated,{instrument:p.instrument,source:config.source,at:b.close_at}).find(x=>x.open_at===b.open_at);
   check(first,'barra contemporânea ausente');return first;
  });
  check(bars.length>=3,'histórico insuficiente');
  check(bars.every((b,i)=>i===0||bars[i-1].close_at<b.open_at),'barras sobrepostas');
  return {...p,bars};
 });
 const reference=data[0].bars;
 // Não alinhar por posição sem verificar timestamps; sem preencher lacunas silenciosamente.
 check(data.every(s=>s.bars.length===reference.length&&s.bars.every((b,i)=>b.open_at===reference[i].open_at&&b.close_at===reference[i].close_at)),'calendários divergentes; alinhe as séries');
 const rate=core.costAt(rules,reference[0].open_at).bps/10000;
 const holdings=data.map(s=>{
  const amount=initial*s.weight,qty=(amount/s.bars[0].open)/(1+rate);
  check(finite(qty)&&qty>=0,'quantidade inválida');
  return {...s,qty,fee:qty*s.bars[0].open*rate};
 });
 const equity=[initial,...reference.map((_,i)=>holdings.reduce((sum,s)=>sum+s.qty*s.bars[i].close,0))];
 check(equity.every(v=>finite(v)&&v>0),'patrimônio inválido');
 const final=equity.at(-1),assets=holdings.map(s=>({instrument:s.instrument,initial_weight:s.weight,final_weight:s.qty*s.bars.at(-1).close/final,value:s.qty*s.bars.at(-1).close,fee:s.fee}));
 const returns=data.map(s=>s.bars.slice(1).map((b,i)=>b.close/s.bars[i].close-1));
 const matrix=returns.map(x=>returns.map(y=>correlation(x,y)));
 const hhi=assets.reduce((sum,a)=>sum+a.final_weight**2,0);
 const stress=[-.10,-.20,-.30].map(shock=>({shock,loss:final*shock,stressed_equity:final*(1+shock)}));
 const isolated=assets.map(a=>({instrument:a.instrument,shock:-.20,loss:-.20*a.value,stressed_equity:final-.20*a.value}));
 const comparison=config.rebalance_every===undefined?null:require('./rebalance.cjs').compare(core,holdings,reference,initial,rules,config.rebalance_every);
 return {comparison,historical_risk:require('./historical-risk.cjs').describe(equity),kind:'carteira_estatica_sintetica',approved:false,real_money:false,initial_cash:initial,final_equity:final,return_fraction:final/initial-1,max_drawdown:core.drawdown(equity),fees:assets.reduce((s,a)=>s+a.fee,0),assets,correlation:{instruments:assets.map(a=>a.instrument),observations:reference.length-1,matrix},concentration:{hhi,effective_positions:1/hhi,max_weight:Math.max(...assets.map(a=>a.final_weight))},stress,isolated,equity,mark_to_market:true,taxes_included:false};
}
module.exports={allocation,correlation,evaluate};
