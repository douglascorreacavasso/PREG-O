'use strict';
// Walk-forward experimental: janela expansiva, candidatos e regra fixos antes do teste.
const CANDIDATES=Object.freeze([3,5,9,14]);
function check(v,msg){if(!v)throw new TypeError(msg)}
function plan(n){
 check(Number.isInteger(n)&&n>=48&&n<=2000,'walk-forward exige 48–2000 barras');
 const first=Math.floor(n/2),step=Math.floor((n-first)/3);
 return Array.from({length:3},(_,i)=>({train_end:first+i*step,test_start:first+i*step,test_end:i===2?n:first+(i+1)*step}));
}
function evaluate(core,records,cfg,rules){
 const rows=core.asOf(records,{instrument:cfg.instrument,source:cfg.source,at:cfg.as_of});
 const folds=plan(rows.length),attempts=[],sensitivity=[];
 const run=(end,start,period,activeRules=rules)=>{
  const cutoff=rows[end-1].close_at;
  const result=core.simulate(records,{...cfg,period,as_of:cutoff,evaluation_start_at:rows[start].open_at},activeRules);
  return {period,return_fraction:result.return_fraction,max_drawdown:result.max_drawdown,fees:result.fees,baseline_return:result.baseline.return_fraction,trades:result.trades.map(t=>({signal_at:t.signal_at,execution_at:t.execution_at}))};
 };
 const results=folds.map((f,index)=>{
  const train=CANDIDATES.map(period=>run(f.train_end,14,period));
  for(const t of train)attempts.push({fold:index+1,phase:'train',...t});
  const selected=[...train].sort((a,b)=>b.return_fraction-a.return_fraction||a.period-b.period)[0];
  const test=run(f.test_end,f.test_start,selected.period);
  attempts.push({fold:index+1,phase:'test',...test});
  // Custos +/-20% relativos; não alterar seleção em função dos resultados de teste.
  for(const factor of [0.8,1.2]){
   const changed=rules.map(r=>({...r,bps:r.bps*factor}));
   const stress=run(f.test_end,f.test_start,selected.period,changed);
   sensitivity.push({fold:index+1,cost_factor:factor,period:selected.period,return_fraction:stress.return_fraction,max_drawdown:stress.max_drawdown,fees:stress.fees,baseline_return:stress.baseline_return});
  }
  return {fold:index+1,train_until:rows[f.train_end-1].close_at,test_from:rows[f.test_start].open_at,test_until:rows[f.test_end-1].close_at,selected_period:selected.period,training_return:selected.return_fraction,test_return:test.return_fraction,test_drawdown:test.max_drawdown,baseline_return:test.baseline_return,fees:test.fees};
 });
 return {kind:'walk_forward_sintetico',candidates:[...CANDIDATES],folds:results,attempts,attempt_count:attempts.length,training_attempts:12,test_attempts:3,sensitivity,sensitivity_attempts:sensitivity.length,total_evaluations:attempts.length+sensitivity.length,approved:false,independent_holdout:false,prospective:false,notes:'Janelas de teste consecutivas sem sobreposição; treino expansivo, capital reiniciado em cada teste, sem tributação. Não constitui prova prospectiva nem holdout final intocado.'};
}
module.exports={plan,evaluate,CANDIDATES};
