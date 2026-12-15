'use strict';
function run(a,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const row=(label,min_confidence=95)=>({label,min_confidence,label_word_indices:[0,1]});
 const scan=(rows,blocks=[{row_indices:rows.map((_,i)=>i)}])=>a.classify(rows,blocks);
 const labels=[' RECEITA  LÍQUIDA ','Net income','Ativo circulante','Passivo total','EBITDA ajustado','Caixa','Lucro bruto','Patrimônio líquido inicial'];
 let r=scan(labels.map(x=>row(x)));
 ok(r.entries.map(e=>e.field||'-').join(',')==='revenue,net_income,current_assets,-,-,-,-,opening_equity','conservative aliases');
 ok(r.matched===4&&!r.approved&&r.requires_review,'review only');
 ok(r.entries[0].label===labels[0]&&r.entries[0].label_word_indices.join(',')==='0,1','evidence');
 ok(scan([row('Ativo total',69)]).entries[0].status==='confianca_baixa','confidence');
 ok(scan([row('Ativo total'),row('Total assets')]).entries.every(e=>e.status==='conta_repetida_no_bloco'),'duplicates');
 ok(scan([row('Ativo total'),row('Total assets')],[{row_indices:[0]},{row_indices:[1]}]).matched===2,'separate blocks');
 ok(scan([row('Receita líquida de juros')]).matched===0,'no partial matches');
 ok(scan([row('Receita\nlíquida')]).matched===0,'no control chars');
 ok(scan([row('Caixa e equivalentes de caixa')]).entries[0].field==='cash','explicit cash');
 ok(scan([]).entries.length===0,'empty');
 let fail=false;try{scan([row('Ativo total')],[{row_indices:[0,0]}])}catch{fail=true}ok(fail,'duplicate coverage');
 const fixed=checks;
 const pairs=Object.entries(a.definitions).flatMap(([field,names])=>names.map(name=>[field,name]));
 for(let i=0;i<cycles;i++){
  const [field,name]=pairs[i%pairs.length],label=(i%2?name.toUpperCase():name.normalize('NFD').replace(/\p{M}/gu,'')).replace(/ /g,' '.repeat(1+i%4));
  const v=scan([row(' '+label+' ',70+i%31),row(label+' ajustado')]);
  ok(v.entries[0].field===field&&v.entries[0].status==='alias_exato','exact normalized alias');
  ok(v.entries[1].field===null&&!v.entries[0].approved&&v.requires_review,'no fuzzy or approval');
 }
 return {cycles,checks,fixed,failures:0,scope:'aliases e rótulos sintéticos, não acurácia de classificação contábil real'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/ocr-accounts.cjs')),null,2));
