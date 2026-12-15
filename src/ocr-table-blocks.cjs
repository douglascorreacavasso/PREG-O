'use strict';
const {align}=require('./ocr-columns.cjs'),{detect}=require('./ocr-year-headers.cjs'),{detectUnits}=require('./ocr-units.cjs');
// Blocos verticais candidatos. Nunca transfere um cabeçalho entre blocos.
function partition(lines,rows){
 const heights=rows.flatMap(r=>r.cells.map(c=>c.box_px[3]-c.box_px[1])).sort((a,b)=>a-b);
 const gap=Math.max(18,3*(heights[Math.floor(heights.length/2)]||10));
 const ordered=rows.map((r,i)=>({r,i})).sort((a,b)=>a.r.box_px[1]-b.r.box_px[1]||a.i-b.i);
 const chunks=[];
 for(const entry of ordered){
  const previous=chunks.at(-1),p=previous?.items.at(-1)?.r;
  let reason='inicio';
  if(p){
   const bottom=p.box_px[3],top=entry.r.box_px[1];
   const header=lines.some(l=>l.words.length>=2&&l.words.every(w=>w.b[1]>=bottom&&w.b[3]<=top&&/^(?:19|20)\d{2}$/.test(w.text)));
   reason=header?'cabecalho_intermediario':top-bottom>=gap?'lacuna_vertical':null;
  }
  if(reason)chunks.push({reason,items:[entry]});else previous.items.push(entry);
 }
 const blocks=chunks.map((c,i)=>{
  const rs=c.items.map(e=>e.r),top=Math.min(...rs.map(r=>r.box_px[1])),bottom=Math.max(...rs.map(r=>r.box_px[3]));
  const lower=i?Math.max(...chunks[i-1].items.map(e=>e.r.box_px[3])):0;
  const eligible=lines.filter(l=>l.words.every(w=>w.b[1]>=lower&&w.b[3]<=top));
  const column_alignment=align(rs),year_headers=detect(eligible,rs,column_alignment);
  return {id:i+1,reason:c.reason,row_indices:c.items.map(e=>e.i),vertical_range_px:[top,bottom],column_alignment,year_headers,unit_candidates:detectUnits(eligible,top),requires_review:true,approved:false};
 });
 return {schema:'pregao-ocr-table-blocks-v1',gap_threshold_px:gap,blocks,requires_review:true,approved:false};
}
module.exports={partition};
