'use strict';
// Dados exclusivamente fictícios, com timestamps fixos e origem declarada.
function fixture(){
 const bars=[];
 for(let d=1;d<=60;d++){
  const p=100+Math.sin(d/4)*8+d*.12,close=p+Math.cos(d/3);
  const iso=h=>new Date(Date.UTC(2026,0,d,h)).toISOString();
  bars.push({instrument:'FICT3',source:'pregao-demo-v1',license:'synthetic',open_at:iso(10),close_at:iso(17),known_at:iso(17),collected_at:iso(17),open:p,high:Math.max(p,close)+1,low:Math.min(p,close)-1,close,volume:1000+d*10,synthetic:true});
 }
 return bars;
}
function config(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!['period','initial_cash','walk_forward','portfolio','rebalance_every','fundamentals'].includes(k)))throw new TypeError('configuração inválida');
 const {period,initial_cash}=raw;
 if(raw.fundamentals!==undefined&&typeof raw.fundamentals!=='boolean')throw new TypeError('fundamentals inválido');
 if(raw.rebalance_every!==undefined&&(!raw.portfolio||![5,10,20].includes(raw.rebalance_every)))throw new TypeError('rebalanceamento exige carteira e intervalo 5, 10 ou 20');
 if(raw.portfolio!==undefined){
  const p=raw.portfolio;
  if(!Array.isArray(p)||p.length!==3||p.some(w=>typeof w!=='number'||!Number.isFinite(w)||w<0||w>100)||Math.abs(p.reduce((s,w)=>s+w,0)-100)>1e-9)throw new TypeError('pesos da carteira devem totalizar 100%');
 }
 if(raw.walk_forward!==undefined&&typeof raw.walk_forward!=='boolean')throw new TypeError('walk_forward inválido');
 if(!Number.isInteger(period)||period<2||period>40||typeof initial_cash!=='number'||!Number.isFinite(initial_cash)||initial_cash<100||initial_cash>10000000)throw new TypeError('período 2–40; patrimônio fictício 100–10000000');
 return {instrument:'FICT3',source:'pregao-demo-v1',as_of:'2026-04-01T00:00:00.000Z',period,initial_cash};
}
async function runDemo(peer,raw){
 const cfg=config(raw),bars=fixture();
 for(const b of bars)await peer('atalaia','/v1/bars/put',b);
 const proof=await peer('plenario','/v1/study',cfg);
 if(proof.approved!==false||proof.real_money!==false||proof.proof?.verdict?.approved!==false)throw Error('resultado incompatível com modo de estudo');
 const validation=raw.walk_forward===true?await peer('plenario','/v1/validate',{instrument:cfg.instrument,source:cfg.source,as_of:cfg.as_of,initial_cash:cfg.initial_cash}):null;
 if(validation&&validation.approved!==false)throw Error('validação incompatível');
 let portfolio=null;
 if(raw.portfolio!==undefined){
  const symbols=['FICT3','MODE4','EXMP11'];
  for(let j=1;j<symbols.length;j++){
   for(let i=0;i<bars.length;i++){
    const b=bars[i],factor=j===1?0.7+0.05*Math.cos(i/5):1.3+0.08*Math.sin(i/7);
    await peer('atalaia','/v1/bars/put',{...b,instrument:symbols[j],open:b.open*factor,high:b.high*factor,low:b.low*factor,close:b.close*factor});
   }
  }
  portfolio=await peer('plenario','/v1/portfolio',{positions:symbols.map((instrument,i)=>({instrument,weight:raw.portfolio[i]/100})),source:cfg.source,as_of:cfg.as_of,initial_cash:cfg.initial_cash,...(raw.rebalance_every===undefined?{}:{rebalance_every:raw.rebalance_every})});
  if(portfolio.approved!==false||portfolio.real_money!==false||portfolio.verdict?.approved!==false)throw Error('carteira incompatível');
 }
 const fundamentals=raw.fundamentals===true?await peer('plenario','/v1/fundamental/compare',{documents:require('./fundamentals.cjs').fixtures(),as_of:cfg.as_of}):null;
 if(fundamentals&&(fundamentals.approved!==false||fundamentals.verdict?.approved!==false))throw Error('análise incompatível');
 let fundamental_history=null;
 if(fundamentals){
  const old=require('./fundamental-history.cjs').fixtures();
  for(const raw of old){
   const evidence=await peer('lente','/v1/fundamental/parse',raw);
   if(!evidence.synthetic||!evidence.requires_review)throw Error('evidência incompatível');
   await peer('atalaia','/v1/fundamental/put',raw);
  }
  fundamental_history=await Promise.all(old.map(x=>peer('plenario','/v1/fundamental/history',{instrument:x.instrument,source:x.source,as_of:cfg.as_of})));
  if(fundamental_history.some(x=>x.approved!==false||x.verdict?.approved!==false))throw Error('histórico incompatível');
 }
 return {study:proof,validation,portfolio,fundamentals,fundamental_history,series:bars.map(b=>({date:b.close_at,close:b.close})),synthetic:true};
}
module.exports={fixture,config,runDemo};
