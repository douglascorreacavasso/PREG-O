'use strict';
function run(r,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)},reject=(fn,m)=>{let failed=false;try{fn()}catch{failed=true}ok(failed,m)};
 const doc={sha256:'a'.repeat(64),tables:{schema:'pregao-table-candidates-v1',truncated:true,rows:[{page:1,line:2,label:'Receita',raw_line:'Receita   1.234   —',cells:[{column:11,raw:'1.234',kind:'number',pt:'1234',en:'1.234',ambiguous:true},{column:19,raw:'—',kind:'missing',pt:null,en:null,ambiguous:false}]}]}};
 const s=r.create(doc),input={mode:'pt',account:'Receita',period:'2025',unit:'BRL',currency:'BRL',scale:'1000',note:''};
 ok(s.snapshot().pending_cells===2,'pending');
 reject(()=>s.set('1:2:11',{...input,account:''}),'context required');
 const a=s.set('1:2:11',input);ok(a.value==='1234'&&a.context.scale==='1000','unscaled exact');
 a.context.scale='1';ok(s.get('1:2:11').context.scale==='1000','copy decision');
 reject(()=>s.set('1:2:11',{...input,mode:'manual',value:'12.5'}),'manual reason');
 reject(()=>s.set('1:2:11',{...input,mode:'manual',value:'1e3',note:'Conferido'}),'no exponent');
 reject(()=>s.set('1:2:19',input),'missing not zero');
 s.set('1:2:19',{mode:'missing',note:'Traço original'});
 ok(s.snapshot().reviewed_cells===2&&s.snapshot().approved===false&&s.snapshot().truncated,'no approval');
 s.set('1:2:11',{...input,mode:'manual',value:'-10.2500',note:'Conferido no original'});
 ok(s.snapshot().cells[0].decision.value==='-10.25'&&s.snapshot().cells[0].raw==='1.234','original retained');
 s.reset('1:2:11');ok(s.snapshot().pending_cells===1,'undo');
 reject(()=>s.set('9:9:9',input),'unknown cell');
 ok(r.decimal('-0.000')==='0','negative zero');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const n=String(i*7919),frac=String(i%100).padStart(2,'0'),raw=n+'.'+frac+'000';
  const expected=n+(frac==='00'?'':'.'+frac.replace(/0$/,''));
  const v=s.set('1:2:11',{...input,mode:'manual',value:raw,note:'fixture'});
  ok(v.value===expected&&s.get('1:2:11').value===expected,'exact correction');
  ok(s.snapshot().cells[0].raw==='1.234'&&!s.snapshot().approved,'preserve evidence');
 }
 return {cycles,checks,fixed,failures:0,scope:'correções decimais e estados de revisão sintéticos, sem navegador'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../UI/pdf-review.js')),null,2));
