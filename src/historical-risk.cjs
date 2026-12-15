'use strict';
// Sentinela: distribuição empírica de perdas de fechamento a fechamento.
// Exclui o intervalo capital inicial -> primeiro fechamento (entrada e taxa).
function check(b,m){if(!b)throw TypeError(m)}
function describe(equity){
 check(Array.isArray(equity)&&equity.length>=3&&equity.length<=2001&&equity.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>0),'curva patrimonial inválida');
 const close=equity.slice(1),losses=close.slice(1).map((v,i)=>1-v/close[i]);
 check(losses.every(Number.isFinite),'perda fora da faixa numérica');
 const n=losses.length,sorted=[...losses].sort((a,b)=>b-a),last=close.at(-1);
 const tail=[95,99].map(confidence=>{
  const percent=100-confidence,massUnits=n*percent;
  const base={confidence,minimum_observations:Math.ceil(100/percent),tail_observations_equivalent:massUnits/100};
  if(massUnits<100)return {...base,status:'amostra_insuficiente',var_fraction:null,es_fraction:null,var_amount:null,es_amount:null};
  // Quantil empírico de perdas (nearest rank) e média da cauda superior,
  // incluindo a fração da observação de fronteira para ES.
  const rank=Math.ceil(n*confidence/100),v=sorted[n-rank];
  const full=Math.floor(massUnits/100),partial=massUnits%100;
  const es=sorted.slice(0,full).reduce((s,x)=>s+x*(100/massUnits),0)+(partial?sorted[full]*(partial/massUnits):0);
  const va=v*last,ea=es*last;
  check([v,es,va,ea].every(Number.isFinite),'medida fora da faixa numérica');
  return {...base,status:'descritivo',var_fraction:v,es_fraction:es,var_amount:va,es_amount:ea};
 });
 const negative=losses.filter(x=>x>0).length;
 return {schema:'pregao-historical-tail-risk-v1',observations:n,loss_observations:negative,loss_frequency:negative/n,worst_loss_fraction:sorted[0],
  tail,valuation_base:last,method:'nearest_rank_and_fractional_empirical_tail',horizon:'close_to_close_one_bar',entry_interval_excluded:true,predictive:false,approved:false,real_money:false};
}
module.exports={describe};
