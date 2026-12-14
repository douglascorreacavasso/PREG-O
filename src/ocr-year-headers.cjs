'use strict';
// Identifica somente cabeçalhos candidatos de exercícios, sem afirmar período contábil.
function detect(lines,rows,alignment){
 const result={schema:'pregao-ocr-year-headers-v1',candidates:[],selected:null,requires_review:true,approved:false};
 if(rows.length<2||alignment.columns.length<2||alignment.overflow)return result;
 const first=Math.min(...rows.map(r=>r.box_px[1]));
 const used=new Set(rows.flatMap(r=>[...r.label_word_indices,...r.cells.map(c=>c.word_index)]));
 const tol=alignment.tolerance_px;
 for(const line of lines){
  const ws=line.words;
  if(ws.length<2||ws.some(w=>used.has(w.i)||w.b[3]>first||w.confidence<70))continue;
  const bottom=Math.max(...ws.map(w=>w.b[3]));
  const h=Math.max(...ws.map(w=>w.h));
  if(first-bottom>6*h)continue;
  // Apenas anos explícitos em uma linha exclusiva de anos; não interpretar datas,
  // títulos, números de notas, valores de contas ou intervalos como exercícios.
  if(ws.some(w=>!/^(?:19|20)\d{2}$/.test(w.text)))continue;
  if(ws.length!==alignment.columns.length||new Set(ws.map(w=>w.text)).size!==ws.length)continue;
  const assignments=[];
  for(const w of ws){
   const choices=alignment.columns.filter(c=>w.b[2]>=c.range_px[0]-tol&&w.b[2]<=c.range_px[1]+tol);
   if(choices.length!==1)break;
   assignments.push({column:choices[0].id,year:w.text,word_index:w.i,box_px:[...w.b],confidence:w.confidence,requires_review:true});
  }
  if(assignments.length!==ws.length||new Set(assignments.map(x=>x.column)).size!==ws.length)continue;
  assignments.sort((a,b)=>a.column-b.column);
  result.candidates.push({bottom_px:bottom,assignments,requires_review:true});
 }
 // Mais de um cabeçalho possível: não escolher arbitrariamente.
 if(result.candidates.length===1&&!rows.some(r=>r.box_px[1]<first))result.selected=0;
 return result;
}
module.exports={detect};
