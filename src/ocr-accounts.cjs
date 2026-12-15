'use strict';
// Dicionário conservador de aliases explícitos. Nenhuma inferência de valor,
// escopo de consolidação, moeda, exercício ou unidade. Não é um plano de contas.
const definitions=Object.freeze({
 revenue:['receita líquida','receita líquida de vendas','receita líquida de vendas e serviços','receita líquida de serviços','net revenue','net sales'],
 net_income:['lucro líquido','prejuízo líquido','lucro líquido do exercício','prejuízo líquido do exercício','lucro líquido do período','prejuízo líquido do período','net income','net loss','net profit'],
 assets:['ativo total','total do ativo','total de ativos','total assets'],
 liabilities:['passivo exigível total','total do passivo exigível','total liabilities'],
 equity:['patrimônio líquido','total do patrimônio líquido','total equity'],
 current_assets:['ativo circulante','total do ativo circulante','current assets','total current assets'],
 current_liabilities:['passivo circulante','total do passivo circulante','current liabilities','total current liabilities'],
 gross_debt:['dívida bruta','endividamento bruto','gross debt'],
 cash:['caixa e equivalentes de caixa','cash and cash equivalents'],
 ebitda:['ebitda','lajida'],
 opening_equity:['patrimônio líquido inicial','patrimônio líquido no início do exercício','opening equity']
});
function normalize(s){
 if(typeof s!=='string'||s.length>1024||/[\x00-\x1f\x7f]/.test(s))return null;
 return s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/ +/g,' ');
}
const aliases=new Map();
for(const [field,names] of Object.entries(definitions))for(const name of names){
 const key=normalize(name);if(aliases.has(key))throw Error('alias duplicado');aliases.set(key,field);
}
function classify(rows,blocks){
 if(!Array.isArray(rows)||rows.length>100||!Array.isArray(blocks))throw TypeError('linhas ou blocos inválidos');
 const entries=rows.map((r,i)=>{
  const key=normalize(r.label),field=aliases.get(key)||null;
  return {row_index:i,label:r.label,label_word_indices:[...r.label_word_indices],field,
   status:field?(r.min_confidence>=70?'alias_exato':'confianca_baixa'):'sem_alias',
   requires_review:true,approved:false};
 });
 const covered=new Set();
 for(const b of blocks){
  const counts=new Map();
  for(const i of b.row_indices){
   if(!Number.isInteger(i)||i<0||i>=rows.length||covered.has(i))throw TypeError('índice de bloco inválido');
   covered.add(i);
   const e=entries[i];if(e.field)counts.set(e.field,(counts.get(e.field)||0)+1);
  }
  for(const i of b.row_indices){
   const e=entries[i];if(e.field&&counts.get(e.field)>1)e.status='conta_repetida_no_bloco';
  }
 }
 if(covered.size!==rows.length)throw TypeError('linhas sem bloco');
 return {schema:'pregao-ocr-account-candidates-v1',dictionary_version:1,entries,
  matched:entries.filter(e=>e.status==='alias_exato').length,requires_review:true,approved:false};
}
module.exports={classify,normalize,definitions};
