'use strict';
// Comparação local de duas extrações do MESMO PDF, nunca de fontes independentes.
// Sem geometria compartilhada com pdftotext: não deduz posição de coluna ou exercício.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PregaoExtractionCompare=factory()})(typeof globalThis==='object'?globalThis:this,function(){
 function norm(s){
  if(typeof s!=='string'||s.length>1024||/[\x00-\x1f\x7f]/.test(s))return null;
  return s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim().replace(/ +/g,' ')||null;
 }
 function values(c){
  if(!c||!['number','percent'].includes(c.kind))return [];
  return [...new Set([c.pt,c.en].filter(v=>typeof v==='string'&&/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(v)))];
 }
 function compareCell(d,o){
  if(d.kind==='missing'||o.kind==='missing')return 'ausencia';
  if(o.confidence<70||!Number.isFinite(o.confidence))return 'baixa_confianca';
  if(d.kind!==o.kind)return 'tipo_divergente';
  const a=values(d),b=values(o);
  if(a.length!==1||b.length!==1||d.ambiguous||o.ambiguous)return 'ambiguo';
  return a[0]===b[0]?'concordancia':'divergencia';
 }
 function compare(doc,ocr){
  if(!doc||!ocr||!/^[a-f0-9]{64}$/.test(doc.sha256)||doc.sha256!==ocr.document_sha256||!Number.isInteger(ocr.page)||ocr.page<1||ocr.page>30||!Array.isArray(doc.pages)||!doc.pages.some(p=>p.page===ocr.page))throw TypeError('Documento ou página divergente');
  const d=doc.tables,o=ocr.row_candidates;
  if(d?.schema!=='pregao-table-candidates-v1'||o?.schema!=='pregao-ocr-row-candidates-v1'||o.page!==ocr.page||!Array.isArray(d.rows)||d.rows.length>300||!Array.isArray(o.rows)||o.rows.length>100)throw TypeError('Extrações incompatíveis');
  const digital=d.rows.filter(r=>r.page===ocr.page),scan=o.rows;
  if(digital.length>100||scan.some(r=>r.page!==ocr.page)||[...digital,...scan].some(r=>!Array.isArray(r.cells)||r.cells.length<1||r.cells.length>12))throw TypeError('Linhas incompatíveis');
  const index=rows=>{const m=new Map();rows.forEach((r,i)=>{const k=norm(r.label);if(!k)return;const a=m.get(k)||[];a.push(i);m.set(k,a)});return m};
  const di=index(digital),oi=index(scan),seen=new Set(),rows=[];
  const wrap=(r,isOCR)=>r?{label:r.label,line:isOCR?null:r.line,cells:r.cells.map(c=>({raw:c.raw,kind:c.kind,pt:c.pt,en:c.en,ambiguous:c.ambiguous,...(isOCR?{word_index:c.word_index,box_px:[...c.box_px],confidence:c.confidence}:{column:c.column})}))}:null;
  digital.forEach((r,i)=>{
   const key=norm(r.label),a=di.get(key)||[],b=oi.get(key)||[];
   const item={digital:wrap(r,false),ocr:null,ocr_row_index:null,status:'sem_par_ocr',cells:[],requires_review:true};
   if(a.length!==1||b.length>1){item.status='rotulo_ambiguo'}
   else if(b.length===1){
    const j=b[0],s=scan[j];seen.add(j);item.ocr=wrap(s,true);item.ocr_row_index=j;
    // Mesmo número de células não comprova o mesmo período. Compara somente
    // sequência visível, explicitamente marcada como ordinal, não contábil.
    if(d.truncated||o.truncated)item.status='extracao_truncada';
    else if(r.cells.length!==s.cells.length)item.status='quantidade_divergente';
    else {
     item.cells=r.cells.map((c,k)=>({ordinal:k+1,status:compareCell(c,s.cells[k]),digital:item.digital.cells[k],ocr:item.ocr.cells[k],requires_review:true}));
     item.status=item.cells.some(c=>['divergencia','tipo_divergente'].includes(c.status))?'divergencia_ordinal':item.cells.every(c=>c.status==='concordancia')?'concordancia_ordinal':'inconclusivo';
    }
   }
   rows.push(item);
  });
  scan.forEach((r,j)=>{if(!seen.has(j)){
   const key=norm(r.label),amb=(oi.get(key)||[]).length>1||(di.get(key)||[]).length>1;
   rows.push({digital:null,ocr:wrap(r,true),ocr_row_index:j,status:amb?'rotulo_ambiguo':'sem_par_digital',cells:[],requires_review:true});
  }});
  const counts={};for(const r of rows)counts[r.status]=(counts[r.status]||0)+1;
  return {schema:'pregao-extraction-comparison-v1',document_sha256:doc.sha256,page:ocr.page,rows,counts,requires_review:true,approved:false,real_money:false,alignment:'ordinal_sem_periodo_validado',same_document:true};
 }
 return {compare};
});
