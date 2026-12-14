'use strict';
// Provador: medidas descritivas e cenários sintéticos. Sem previsão de mercado.
function check(ok,msg){if(!ok)throw new TypeError(msg)}
const pos=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
function sma(values,n){
 check(Array.isArray(values)&&values.every(pos)&&Number.isInteger(n)&&n>=2&&n<=250,'série/período inválido');
 return values.map((_,i)=>{if(i<n-1)return null;const v=values.slice(i-n+1,i+1).reduce((sum,x)=>sum+x/n,0);check(pos(v),'média inválida');return v});
}
function rsi(values,n=14){
 check(Array.isArray(values)&&values.every(pos)&&Number.isInteger(n)&&n>=2&&n<=250,'série/período inválido');
 let gain=0,loss=0;
 return values.map((x,i)=>{
  if(!i)return null;
  const delta=x-values[i-1],g=Math.max(0,delta),l=Math.max(0,-delta);
  if(i<=n){gain+=g/n;loss+=l/n;if(i<n)return null}
  else {gain=gain*(n-1)/n+g/n;loss=loss*(n-1)/n+l/n}
  check(Number.isFinite(gain)&&Number.isFinite(loss),'RSI inválido');
  if(gain===0&&loss===0)return 50;
  if(loss===0)return 100;if(gain===0)return 0;
  return 100-100/(1+gain/loss);
 });
}
function metrics(equity){
 check(Array.isArray(equity)&&equity.length>=2&&equity.every(pos),'curva inválida');
 const returns=equity.slice(1).map((x,i)=>x/equity[i]-1);
 check(returns.every(Number.isFinite),'retorno inválido');
 const mean=returns.reduce((s,x)=>s+x/returns.length,0);
 const variance=returns.length>1?returns.reduce((s,x)=>s+(x-mean)**2/(returns.length-1),0):0;
 check(Number.isFinite(variance),'variância inválida');
 return {observations:returns.length,mean_per_bar:mean,volatility_per_bar:Math.sqrt(variance)};
}
function benchmark(bars,initial,period,costAt,rules){
 check(Array.isArray(bars)&&bars.length>period&&pos(initial)&&Number.isInteger(period)&&period>=2,'benchmark inválido');
 const start=bars[period],rate=costAt(rules,start.open_at).bps/10000,qty=(initial/start.open)/(1+rate);
 check(pos(qty),'quantidade inválida');
 const equity=[initial,...bars.map((b,i)=>i<period?initial:qty*b.close)];
 check(equity.every(pos),'curva benchmark inválida');
 return {kind:'manter_posicao_ficticia',start_at:start.open_at,fees:qty*start.open*rate,equity,final_equity:equity.at(-1),return_fraction:equity.at(-1)/initial-1,mark_to_market:true,taxes_included:false};
}
function quantile(sorted,p){const i=(sorted.length-1)*p,l=Math.floor(i),h=Math.ceil(i);return sorted[l]+(sorted[h]-sorted[l])*(i-l)}
function bootstrap(equity,{paths=500,horizon=20,seed=20261213}={}){
 metrics(equity);check(Number.isInteger(paths)&&paths>=10&&paths<=2000&&Number.isInteger(horizon)&&horizon>=1&&horizon<=120&&Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff,'parâmetro inválido');
 const ratios=equity.slice(1).map((v,i)=>v/equity[i]);check(ratios.every(pos),'razão inválida');
 let state=seed;const final=[];let losses=0;
 for(let i=0;i<paths;i++){
  let v=1;for(let j=0;j<horizon;j++){state=(Math.imul(state,1664525)+1013904223)>>>0;v*=ratios[Math.floor(state/4294967296*ratios.length)];check(pos(v),'cenário fora da faixa numérica')}
  final.push(v-1);if(v<1)losses++;
 }
 final.sort((a,b)=>a-b);
 return {kind:'reamostragem_iid_sintetica',paths,horizon,seed,p05:quantile(final,.05),median:quantile(final,.5),p95:quantile(final,.95),negative_fraction:losses/paths,predictive:false};
}
module.exports={sma,rsi,metrics,benchmark,bootstrap};
