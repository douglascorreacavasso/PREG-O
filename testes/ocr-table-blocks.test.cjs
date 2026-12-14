'use strict';
function run(t,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)};
 const w=(text,x,y,W=40)=>({text,box_px:[x,y,x+W,y+20],confidence:95});
 const header=(x,y,a,b)=>[w(a,x+200,y),w(b,x+360,y)];
 const rows=(x,y)=>[w('Receita',x+10,y,70),w('1000',x+200,y),w('900',x+360,y),w('Lucro',x+10,y+40,50),w('100',x+200,y+40),w('80',x+360,y+40)];
 const scan=words=>t.reconstruct({page:1,raster_size_px:[2200,2200],words});
 const years=b=>b.year_headers.selected===null?null:b.year_headers.candidates[b.year_headers.selected].assignments.map(a=>a.year).join(',');
 const first=[...header(0,20,'2025','2024'),...rows(0,60)];
 let r=scan([...first,...header(0,145,'2023','2022'),...rows(0,180)]);
 ok(r.table_blocks.blocks.length===2&&r.table_blocks.blocks[1].reason==='cabecalho_intermediario','intermediate header');
 ok(years(r.table_blocks.blocks[0])==='2025,2024'&&years(r.table_blocks.blocks[1])==='2023,2022','distinct years');
 ok(r.year_headers.selected===null,'no page-wide assignment');
 ok(r.table_blocks.blocks.flatMap(b=>b.row_indices).join(',')==='0,1,2,3','preserve row indices');
 r=scan([...first,...rows(0,400)]);
 ok(r.table_blocks.blocks.length===2&&r.table_blocks.blocks[1].reason==='lacuna_vertical','vertical gap');
 ok(years(r.table_blocks.blocks[1])===null,'no borrowed header');
 ok(scan(first).table_blocks.blocks.length===1,'single block');
 ok(scan([]).table_blocks.blocks.length===0,'empty');
 ok(!r.table_blocks.approved&&r.table_blocks.blocks.every(b=>b.requires_review),'not approved');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const x=i%400,y=30+i%200,shift=i%2?0:80;
  const a=[...header(x,y,'2025','2024'),...rows(x,y+40),...header(x+shift,y+125,'2023','2022'),...rows(x+shift,y+160)];
  const r=scan(i%2?a.reverse():a),b=r.table_blocks.blocks;
  ok(b.length===2&&years(b[0])==='2025,2024'&&years(b[1])==='2023,2022','independent headers and columns');
  ok(r.year_headers.selected===null&&b.flatMap(x=>x.row_indices).length===r.rows.length,'no cross-block association');
 }
 return {cycles,checks,fixed,failures:0,scope:'blocos verticais e cabeçalhos sintéticos'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/ocr-tables.cjs')),null,2));
