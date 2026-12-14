'use strict';
function run(t,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const word=(text,x,y,W=40,confidence=95)=>({text,box_px:[x,y,x+W,y+20],confidence});
 const page=words=>({page:1,raster_size_px:[2200,2200],words});
 const rows=(x=0,y=80)=>[word('Receita',10+x,y,70),word('1000',200+x,y),word('900',360+x,y),word('Lucro',10+x,y+40,50),word('100',200+x,y+40),word('80',360+x,y+40)];
 const years=(x=0,y=40,a='2025',b='2024',conf=95)=>[word(a,200+x,y,40,conf),word(b,360+x,y,40,conf)];
 const scan=words=>t.reconstruct(page(words)).year_headers;
 const h=scan([...years(),...rows()]);
 ok(h.selected===0&&h.candidates[0].assignments.map(a=>a.year).join(',')==='2025,2024','years');
 ok(h.candidates[0].assignments[0].word_index===0&&!h.approved&&h.requires_review,'source');
 ok(scan(rows()).selected===null,'no header');
 ok(scan([...years(0,40,'2025','2025'),...rows()]).selected===null,'duplicate year');
 ok(scan([...years(0,40,'2025','2024',60),...rows()]).selected===null,'low confidence');
 ok(scan([...years(0,40,'31/12/2025','2024'),...rows()]).selected===null,'date not year');
 ok(scan([...years(30),...rows()]).selected===null,'misalignment');
 ok(scan([...years(0,10),...years(0,40),...rows()]).selected===null,'multiple headers');
 ok(scan([...years(0,0),...rows(0,300)]).selected===null,'distance');
 ok(scan([...rows(),...years(0,160)]).selected===null,'below rows');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const x=i%400,y=80+i%200,a=String(2000+i%26),b=String(1990+i%10);
  const words=[...years(x,y-40,a,b),...rows(x,y)];
  const r=scan(i%2?words.reverse():words);
  ok(r.selected===0&&r.candidates[0].assignments.map(a=>a.year).join(',')===a+','+b,'translated header');
  ok(r.candidates[0].assignments.every(a=>a.requires_review)&&!r.approved,'review');
 }
 return {cycles,checks,fixed,failures:0,scope:'cabeçalhos sintéticos, sem medição em demonstrativos reais'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/ocr-tables.cjs')),null,2));
