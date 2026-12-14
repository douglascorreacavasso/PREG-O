'use strict';
function run(t,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const w=(text,x,y,W=35,H=20,confidence=95)=>({text,box_px:[x,y,x+W,y+H],confidence});
 const page=words=>({page:1,raster_size_px:[2200,2200],words});
 const fixture=page([w('Receita',20,20,70),w('líquida',100,21,65),w('1.234',240,20),w('900,00',370,20,60),w('Lucro',20,70,50),w('(10,00)',240,70,60,20,60),w('—',370,70)]);
 const r=t.reconstruct(fixture);
 ok(r.rows.length===2&&r.rows[0].label==='Receita líquida','two rows');
 ok(r.rows[0].cells[0].ambiguous&&r.rows[0].cells[0].pt==='1234'&&r.rows[0].cells[0].word_index===2,'ambiguous source');
 ok(r.rows[1].cells[0].pt==='-10'&&r.rows[1].cells[1].kind==='missing'&&r.rows[1].min_confidence===60,'negative and missing');
 ok(r.requires_review&&!r.approved&&r.rows.every(x=>x.requires_review),'review');
 ok(t.reconstruct(page([w('Texto',20,20,50),w('123',72,20)])).rows.length===0,'no tabular gap');
 ok(t.reconstruct(page([w('Receita',20,20,50),w('123',240,60)])).rows.length===0,'different lines');
 ok(t.reconstruct(page([w('Receita',20,20,50),w('123',240,20),w('456',245,20)])).rows.length===0,'overlap');
 ok(t.reconstruct(page([w('2025',20,20),w('2024',240,20)])).rows.length===0,'numeric header');
 ok(t.reconstruct(page([w('Receita',20,20),w('1',100,20),w('mil',160,20),w('2',240,20)])).rows.length===0,'mixed prefix');
 const cap=t.reconstruct(page(Array.from({length:110},(_,i)=>[w('R',10,5+i*19,10,10),w('10',100,5+i*19,10,10)]).flat()));
 ok(cap.rows.length===100&&cap.truncated,'cap');
 let rejected=false;try{t.reconstruct(page([w('X',2190,10)]))}catch{rejected=true}ok(rejected,'bounds');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const x=i%300,y=Math.floor(i/300)%400,h=10+i%17,j=i%3,n=String(i+1);
  const a=w('Receita',x,y,60,h),b=w(n,x+100,y+j,50,h,80),c=w('Lucro',x,y+3*h,50,h),d=w('10',x+100,y+3*h,35,h);
  const rows=t.reconstruct(page(i%2?[b,d,a,c]:[a,c,b,d])).rows;
  ok(rows.length===2&&rows[0].label==='Receita'&&rows[0].cells[0].pt===n&&rows[1].label==='Lucro','geometry and numeric evidence');
  ok(rows[0].cells[0].box_px.join(',')===b.box_px.join(',')&&rows[0].cells[0].confidence===80,'preserve box');
 }
 return {cycles,checks,fixed,failures:0,scope:'coordenadas OCR sintéticas, não acurácia em balanços reais'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/ocr-tables.cjs')),null,2));
