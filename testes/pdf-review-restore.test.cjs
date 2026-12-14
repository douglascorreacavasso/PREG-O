'use strict';
function run(r,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)},reject=(fn,m)=>{let fail=false;try{fn()}catch{fail=true}ok(fail,m)};
 const doc={sha256:'a'.repeat(64),tables:{schema:'pregao-table-candidates-v1',truncated:false,rows:[{page:1,line:2,label:'Receita',raw_line:'Receita   1.234   —',cells:[{column:11,raw:'1.234',kind:'number',pt:'1234',en:'1.234',ambiguous:true},{column:19,raw:'—',kind:'missing',pt:null,en:null,ambiguous:false}]}]}};
 const s=r.create(doc),id='1:2:11',input={mode:'pt',account:'Receita',period:'2025',unit:'BRL',currency:'BRL',scale:'1000',note:''};
 s.set(id,input);const copy=()=>JSON.parse(JSON.stringify(s.snapshot()));
 ok(JSON.stringify(r.restore(doc,copy()).snapshot())===JSON.stringify(s.snapshot()),'round trip');
 reject(()=>r.restore({...doc,sha256:'b'.repeat(64)},copy()),'different PDF');
 const altered=copy();altered.cells[0].raw='99';reject(()=>r.restore(doc,altered),'altered evidence');
 const forged=copy();forged.cells[0].decision.value='99';reject(()=>r.restore(doc,forged),'forged alternative');
 const repeated=copy();repeated.cells[1]=repeated.cells[0];reject(()=>r.restore(doc,repeated),'duplicate cell');
 const count=copy();count.reviewed_cells=0;reject(()=>r.restore(doc,count),'count');
 const approved=copy();approved.approved=true;reject(()=>r.restore(doc,approved),'approval');
 const leak=s.snapshot();leak.cells[0].decision.value='99';ok(s.get(id).value==='1234','snapshot copy');
 const missing=copy();missing.cells[1].decision={...missing.cells[0].decision};reject(()=>r.restore(doc,missing),'missing cell');
 const reorder=copy();reorder.cells.reverse();ok(r.restore(doc,reorder).get(id).value==='1234','order');
 ok(s.get(id).value==='1234','failed restores preserve active state');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  s.set(id,{...input,mode:'manual',value:String(i)+'.25',note:'fixture'});
  const saved=copy(),restored=r.restore(doc,saved);
  ok(restored.get(id).value===String(i)+'.25'&&restored.snapshot().approved===false,'restore value');
  saved.cells[0].column=12;reject(()=>r.restore(doc,saved),'altered coordinates');
 }
 return {cycles,checks,fixed,failures:0,scope:'restauração de revisões sintéticas, integridade das evidências e rejeição de coordenadas alteradas'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../UI/pdf-review.js')),null,2));
