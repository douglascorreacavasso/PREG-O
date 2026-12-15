'use strict';
// Diagnóstico aritmético de evidências OCR. Não autentica balanços nem aprova dados.
// BigInt em escala decimal comum, sem arredondamento binário ou conversão de moeda.
const RULES=Object.freeze([
 {id:'balanco',fields:['assets','liabilities','equity'],label:'Ativo = passivo exigível + patrimônio líquido',kind:'eq'},
 {id:'ativo_circulante',fields:['current_assets','assets'],label:'Ativo circulante ≤ ativo total',kind:'le'},
 {id:'passivo_circulante',fields:['current_liabilities','liabilities'],label:'Passivo circulante ≤ passivo exigível total',kind:'le'},
 {id:'caixa',fields:['cash','current_assets'],label:'Caixa e equivalentes ≤ ativo circulante',kind:'le'},
 {id:'divida',fields:['gross_debt','liabilities'],label:'Dívida bruta ≤ passivo exigível total (hipótese de mesmo escopo)',kind:'le'}
]);
function decimal(s){
 if(typeof s!=='string'||s.length>64||! /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s))return null;
 const negative=s[0]==='-',v=negative?s.slice(1):s,[a,b='']=v.split('.');
 return {n:BigInt(a+b)*(negative?-1n:1n),places:b.length};
}
function format(n,p){
 const sign=n<0n?'-':'',v=(n<0n?-n:n).toString().padStart(p+1,'0');
 if(!p)return sign+v;
 const tail=v.slice(-p).replace(/0+$/,'');
 return sign+v.slice(0,-p)+(tail?'.'+tail:'');
}
function difference(ds,kind){
 const places=Math.max(...ds.map(d=>d.places)),v=ds.map(d=>d.n*10n**BigInt(places-d.places));
 const diff=kind==='eq'?v[0]-v[1]-v[2]:v[0]-v[1];
 return {difference:format(diff,places),status:(kind==='eq'?diff===0n:diff<=0n)?'consistente':'divergencia'};
}
function choose(cell){
 if(!cell||cell.kind!=='number'||cell.confidence<70||cell.ambiguous||cell.pt!==null&&cell.en!==null&&cell.pt!==cell.en)return null;
 const value=cell.pt??cell.en;
 const d=decimal(value);return d?{value,d,word_index:cell.word_index,raw:cell.raw,box_px:[...cell.box_px]}:null;
}
function inspect(rows,blocks,accounts){
 const results=[];
 const byRow=new Map(accounts.entries.map(a=>[a.row_index,a]));
 for(const block of blocks){
  const h=block.year_headers,u=block.unit_candidates;
  const header=h.selected===null?null:h.candidates[h.selected],unit=u.selected===null?null:u.candidates[u.selected];
  const years=new Map((header?.assignments||[]).map(a=>[a.column,a.year]));
  for(const col of block.column_alignment.columns){
   const cells=new Map();
   block.row_indices.forEach((ri,i)=>{
    const a=byRow.get(ri);if(a?.status!=='alias_exato')return;
    const indices=block.column_alignment.assignments[i].flatMap((id,j)=>id===col.id?[j]:[]);
    if(indices.length===1){const c=choose(rows[ri].cells[indices[0]]);if(c)cells.set(a.field,{...c,row_index:ri,field:a.field})}
   });
   for(const rule of RULES){
    const evidence=rule.fields.map(f=>cells.get(f)).filter(Boolean);
    if(!evidence.length)continue;
    const year=years.get(col.id)??null;
    let status='nao_avaliado',reason=null,diff=null;
    if(!year||!unit)reason='ano_ou_unidade_indefinidos';
    else if(evidence.length!==rule.fields.length)reason='dados_ausentes_ambiguos_ou_baixa_confianca';
    else if(evidence.some(e=>e.field!=='equity'&&e.d.n<0n))reason='sinal_incompativel';
    else {const r=difference(evidence.map(e=>e.d),rule.kind);status=r.status;diff=r.difference}
    results.push({block:block.id,column:col.id,year,currency:unit?.currency??null,scale:unit?.scale??null,rule:rule.id,label:rule.label,status,reason,difference:diff,
      evidence:evidence.map(({d,...e})=>e),requires_review:true,approved:false});
   }
  }
 }
 return {schema:'pregao-ocr-accounting-checks-v1',checks:results,requires_review:true,approved:false,
  consistent:results.filter(r=>r.status==='consistente').length,divergent:results.filter(r=>r.status==='divergencia').length,not_evaluated:results.filter(r=>r.status==='nao_avaliado').length};
}
module.exports={inspect,decimal,difference,RULES};
