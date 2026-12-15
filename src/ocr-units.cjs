'use strict';
// Declarações explícitas de moeda/escala, nunca inferência pelo tamanho dos números.
const {normalize}=require('./ocr-accounts.cjs');
const declarations=new Map();
for(const [currency,names] of [['BRL',['reais','brl','r$']],['USD',['dólares americanos','usd','us$']],['EUR',['euros','eur','€']]]){
 for(const name of names){
  for(const [scale,prefix] of [[1,'em '],[1000,'em milhares de '],[1000000,'em milhões de '],[1000000000,'em bilhões de ']])
   declarations.set(normalize(prefix+name),{currency,scale});
 }
}
for(const [currency,name] of [['BRL','brazilian reais'],['USD','us dollars'],['EUR','euros']]){
 for(const [scale,prefix] of [[1,'in '],[1000,'in thousands of '],[1000000,'in millions of '],[1000000000,'in billions of ']])
  declarations.set(normalize(prefix+name),{currency,scale});
}
function detectUnits(lines,top){
 const candidates=[];
 for(const l of lines){
  const ws=[...l.words].sort((a,b)=>a.b[0]-b.b[0]||a.i-b.i);
  if(!ws.length||ws.length>12||ws.some(w=>w.confidence<70||w.b[3]>top))continue;
  const bottom=Math.max(...ws.map(w=>w.b[3])),height=Math.max(...ws.map(w=>w.h));
  if(top-bottom>8*height)continue;
  if(ws.some((w,i)=>i>0&&(w.b[0]<ws[i-1].b[2]||w.b[0]-ws[i-1].b[2]>2*height)))continue;
  const raw=ws.map(w=>w.text).join(' '),match=declarations.get(normalize(raw));
  if(!match)continue;
  candidates.push({...match,raw,word_indices:ws.map(w=>w.i),box_px:[Math.min(...ws.map(w=>w.b[0])),Math.min(...ws.map(w=>w.b[1])),Math.max(...ws.map(w=>w.b[2])),bottom],min_confidence:Math.min(...ws.map(w=>w.confidence)),requires_review:true});
 }
 const keys=new Set(candidates.map(c=>c.currency+':'+c.scale));
 return {schema:'pregao-ocr-unit-candidates-v1',candidates,selected:keys.size===1?0:null,status:keys.size>1?'conflito':keys.size===1?'declaracao_explicita':'indefinido',requires_review:true,approved:false};
}
module.exports={detectUnits};
