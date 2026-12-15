'use strict';
// Geometria heurística, nunca uma tabela financeira validada.
const {token}=require('./pdf-tables.cjs');
const {align}=require('./ocr-columns.cjs');
const {detect}=require('./ocr-year-headers.cjs');
const {partition}=require('./ocr-table-blocks.cjs');
const {classify}=require('./ocr-accounts.cjs');
const {inspect}=require('./ocr-accounting-checks.cjs');
const MAX_ROWS=100,MAX_COLS=12;
function reconstruct(r){
 if(!r||!Array.isArray(r.words)||r.words.length>5000||!Array.isArray(r.raster_size_px)||r.raster_size_px.length!==2)throw TypeError('OCR inválido');
 const [width,height]=r.raster_size_px;
 if(![width,height].every(n=>Number.isInteger(n)&&n>0&&n<=2200))throw TypeError('Dimensões inválidas');
 const words=r.words.map((w,i)=>{
  const b=w.box_px;
  if(!Array.isArray(b)||b.length!==4||!b.every(Number.isInteger)||b[0]<0||b[1]<0||b[2]<=b[0]||b[3]<=b[1]||b[2]>width||b[3]>height||typeof w.text!=='string'||!w.text.trim()||!Number.isFinite(w.confidence)||w.confidence<0||w.confidence>100)throw TypeError('Palavra inválida');
  return {i,text:w.text,confidence:w.confidence,b,h:b[3]-b[1],cy:(b[1]+b[3])/2};
 }).sort((a,b)=>a.cy-b.cy||a.b[0]-b.b[0]||a.i-b.i);
 const lines=[];
 // Âncora fixa: impede encadear palavras de linhas diferentes por sobreposição transitiva.
 for(const w of words){
  let best=null,dist=Infinity;
  for(const l of lines){
   const a=l.anchor,overlap=Math.min(a.b[3],w.b[3])-Math.max(a.b[1],w.b[1]),delta=Math.abs(a.cy-w.cy);
   if(overlap>=.55*Math.min(a.h,w.h)&&delta<=.4*Math.max(a.h,w.h)&&delta<dist){best=l;dist=delta}
  }
  if(best)best.words.push(w);else lines.push({anchor:w,words:[w]});
 }
 const rows=[];let truncated=false,skipped=0;
 for(const l of lines){
  const ws=l.words.sort((a,b)=>a.b[0]-b.b[0]||a.i-b.i);
  let start=ws.length;while(start>0&&token(ws[start-1].text))start--;
  // Exige prefixo textual e sufixo numérico contíguo; sem adivinhar sinais separados.
  if(start===0||start===ws.length)continue;
  const labels=ws.slice(0,start),tail=ws.slice(start);
  const label=labels.map(w=>w.text).join(' ');
  if(!/\p{L}/u.test(label)||labels.some(w=>token(w.text)!==null)||!tail.some(w=>token(w.text).kind!=='missing'))continue;
  if(tail.length>MAX_COLS||rows.length>=MAX_ROWS){truncated=true;continue}
  const typical=ws.map(w=>w.h).sort((a,b)=>a-b)[Math.floor(ws.length/2)];
  // Não junta tokens encostados ou sobrepostos, nem texto corrido sem lacuna tabular.
  if(ws.some((w,i)=>i>0&&w.b[0]<ws[i-1].b[2])||tail[0].b[0]-labels.at(-1).b[2]<typical*.65||tail.some((w,i)=>i>0&&w.b[0]-tail[i-1].b[2]<typical*.35)){skipped++;continue}
  const cells=tail.map(w=>({...token(w.text),word_index:w.i,box_px:[...w.b],confidence:w.confidence,requires_review:true}));
  const bounds=[Math.min(...ws.map(w=>w.b[0])),Math.min(...ws.map(w=>w.b[1])),Math.max(...ws.map(w=>w.b[2])),Math.max(...ws.map(w=>w.b[3]))];
  rows.push({page:r.page,label,label_word_indices:labels.map(w=>w.i),box_px:bounds,cells,min_confidence:Math.min(...ws.map(w=>w.confidence)),requires_review:true});
 }
 const column_alignment=align(rows),table_blocks=partition(lines,rows),year_headers=detect(lines,rows,column_alignment);
 // Retain prior page-wide diagnostics; refuse page-wide year assignment across blocks.
 if(table_blocks.blocks.length>1)year_headers.selected=null;
 const account_candidates=classify(rows,table_blocks.blocks);
 return {schema:'pregao-ocr-row-candidates-v1',page:r.page,rows,column_alignment,year_headers,table_blocks,account_candidates,accounting_checks:inspect(rows,table_blocks.blocks,account_candidates),skipped_geometry:skipped,truncated,requires_review:true,approved:false};
}
module.exports={reconstruct};
