'use strict';
(function(root){
 function check(b,m){if(!b)throw new TypeError(m)}
 const field=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\x00-\x1f\x7f]/.test(v);
 function key(row,cell){return [row.page,row.line,cell.column].join(':')}
 function decimal(v){
  check(typeof v==='string'&&v.length<=64&&/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(v),'Use decimal com ponto, sem separador de milhar, expoente ou símbolo.');
  const [whole,frac]=v.split('.'),f=(frac||'').replace(/0+$/,'');
  return whole==='-0'&&!f?'0':whole+(f?'.'+f:'');
 }
 function create(document){
  check(document&&typeof document.sha256==='string'&&/^[a-f0-9]{64}$/.test(document.sha256)&&document.tables?.schema==='pregao-table-candidates-v1','documento inválido');
  const entries=new Map(),decisions=new Map();
  for(const row of document.tables.rows){
   for(const cell of row.cells){
    const id=key(row,cell);
    check(!entries.has(id),'posição duplicada');
    entries.set(id,{id,page:row.page,line:row.line,column:cell.column,label:row.label,raw_line:row.raw_line,raw:cell.raw,kind:cell.kind,pt:cell.pt,en:cell.en,ambiguous:cell.ambiguous});
   }
  }
  function set(id,input){
   const e=entries.get(id);check(e,'célula inexistente');
   const mode=input.mode;
   check(['pt','en','manual','missing','reject'].includes(mode),'Escolha uma decisão explícita.');
   let value=null,context=null;
   const note=(input.note||'').trim();
   check(typeof input.note==='string'&&input.note.length<=500&&!/[\x00-\x1f\x7f]/.test(input.note),'Observação inválida.');
   if(['manual','reject','missing'].includes(mode))check(field(note,500),'Informe a justificativa.');
   if(mode==='missing')check(e.kind==='missing','Somente marcador de ausência pode ser mantido como ausente; rejeite outra célula se necessário.');
   if(['pt','en','manual'].includes(mode)){
    check(e.kind!=='missing','Marcador de ausência não pode virar valor numérico.');
    value=mode==='manual'?decimal(input.value):e[mode];
    check(value!==null,'Alternativa incompatível com o texto.');
    check(field(input.account,120)&&field(input.period,120)&&field(input.unit,80),'Preencha conta/rótulo, período e unidade.');
    check(typeof input.currency==='string'&&/^(?:[A-Z]{3}|NA)$/.test(input.currency),'Informe código de moeda ou NA.');
    check(['1','1000','1000000','1000000000','NA'].includes(input.scale),'Selecione a escala explicitamente.');
    if(e.kind==='percent')check(input.currency==='NA'&&input.scale==='NA','Percentual não usa moeda nem escala monetária.');
    context={account:input.account.trim(),period:input.period.trim(),unit:input.unit.trim(),currency:input.currency,scale:input.scale};
   }
   const decision={mode,value,context,note,status:'revisado_pelo_usuario',requires_review:true};
   decisions.set(id,decision);return decision;
  }
  function snapshot(){
   const cells=[...entries.values()].map(e=>({...e,decision:decisions.has(e.id)?JSON.parse(JSON.stringify(decisions.get(e.id))):null}));
   return {schema:'pregao-pdf-review-v1',document_sha256:document.sha256,source_type:'pdf_local_nao_verificado',truncated:document.tables.truncated===true,total_cells:cells.length,reviewed_cells:decisions.size,pending_cells:cells.length-decisions.size,cells,requires_review:true,approved:false,real_money:false};
  }
  return {entries:()=>[...entries.values()].map(e=>({...e})),get:id=>decisions.has(id)?JSON.parse(JSON.stringify(decisions.get(id))):null,set:(id,input)=>JSON.parse(JSON.stringify(set(id,input))),reset:id=>decisions.delete(id),snapshot};
 }
 // Restore into a fresh state; never modify the active review on failure.
 function restore(document,saved){
  const state=create(document),base=state.snapshot();
  check(saved&&saved.schema===base.schema&&saved.document_sha256===base.document_sha256,'Arquivo de revisão pertence a outro PDF ou formato.');
  check(saved.source_type===base.source_type&&saved.requires_review===true&&saved.approved===false&&saved.real_money===false&&saved.truncated===base.truncated,'Metadados incompatíveis.');
  check(Array.isArray(saved.cells)&&saved.cells.length===base.cells.length&&saved.total_cells===base.total_cells,'Conjunto de células incompatível.');
  // Compare exact evidence, independent of JSON property order.
  const fields=['id','page','line','column','label','raw_line','raw','kind','pt','en','ambiguous'];
  const same=(a,b,keys)=>a&&b&&keys.every(k=>Object.hasOwn(a,k)&&a[k]===b[k]);
  const originals=new Map(base.cells.map(c=>[c.id,c])),seen=new Set();
  for(const c of saved.cells){
   const original=originals.get(c?.id);
   check(original&&!seen.has(c.id)&&same(c,original,fields),'Evidência original divergente ou duplicada.');
   seen.add(c.id);
   if(c.decision===null)continue;
   const d=c.decision;
   check(d&&typeof d==='object'&&d.status==='revisado_pelo_usuario'&&d.requires_review===true,'Decisão incompatível.');
   const applied=state.set(c.id,{mode:d.mode,value:d.value,note:d.note,...(d.context||{})});
   check(same(d,applied,['mode','value','note','status','requires_review']),'Valor da revisão incompatível.');
   check(applied.context===null?d.context===null:same(d.context,applied.context,['account','period','unit','currency','scale']),'Contexto divergente.');
  }
  const result=state.snapshot();
  check(saved.reviewed_cells===result.reviewed_cells&&saved.pending_cells===result.pending_cells,'Contagem de revisão divergente.');
  return state;
 }
 const api={create,restore,key,decimal};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PregaoPdfReview=api;
})(typeof globalThis!=='undefined'?globalThis:this);
