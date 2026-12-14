'use strict';
// Agrupa bordas direitas de células em colunas candidatas. Não deduz períodos.
// Mantém cada célula original; ausência de observação não equivale a zero.
function align(rows){
 if(!Array.isArray(rows)||rows.length>100)throw TypeError('linhas inválidas');
 const all=rows.flatMap((r,row)=>r.cells.map((c,cell)=>({row,cell,x:c.box_px[2],h:c.box_px[3]-c.box_px[1]})));
 const heights=all.map(c=>c.h).sort((a,b)=>a-b);
 const tolerance=Math.max(3,Math.min(20,Math.round((heights[Math.floor(heights.length/2)]||10)*.35)));
 const groups=[];
 for(const e of all.sort((a,b)=>a.x-b.x||a.row-b.row||a.cell-b.cell)){
  const last=groups.at(-1);
  if(last&&e.x-last.min<=tolerance){last.items.push(e);last.max=e.x}
  else groups.push({min:e.x,max:e.x,items:[e]});
 }
 // Se grupos adjacentes quase se tocam, sua fronteira depende da âncora:
 // nenhum dos dois é confiável para uma atribuição automática.
 const accepted=groups.filter((g,i)=>{
  const support=new Set(g.items.map(e=>e.row));
  return support.size>=2&&support.size===g.items.length&&
   (!i||g.min-groups[i-1].max>tolerance)&&
   (i===groups.length-1||groups[i+1].min-g.max>tolerance);
 });
 const overflow=accepted.length>12,cols=overflow?[]:accepted;
 const assignments=rows.map(r=>r.cells.map(()=>null));
 const candidates=cols.map((g,i)=>{
  const id=i+1;
  for(const e of g.items)assignments[e.row][e.cell]=id;
  return {id,right_edge_px:Math.round((g.min+g.max)/2),range_px:[g.min,g.max],support_rows:g.items.length,requires_review:true};
 });
 return {schema:'pregao-ocr-columns-v1',tolerance_px:tolerance,columns:candidates,assignments,
  unassigned:assignments.flat().filter(x=>x===null).length,overflow,requires_review:true,approved:false};
}
module.exports={align};
