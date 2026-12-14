'use strict';
function run(c,cycles=100000){
 let checks=0;const ok=(b,m)=>{checks++;if(!b)throw Error(m)},reject=(fn,m)=>{let failed=false;try{fn()}catch{failed=true}ok(failed,m)};
 const hash='a'.repeat(64),opt=c.options('1','eng'),fixture={schema:'pregao-ocrota-page-v1',document_sha256:hash,page:1,page_count:2,language:'eng',ocrota_commit:c.COMMIT,ocrota_module_blob:c.BLOB,approved:false,real_money:false,requires_review:true,ocr_performed:true,raster_size_px:[2200,2200],status:'texto_ocr_nao_revisado',words:[{text:'1000',confidence:99,box_px:[1,2,20,30],requires_review:true}]};
 ok(c.validate(fixture,hash,opt)===fixture,'valid');
 reject(()=>c.validate({...fixture,document_sha256:'b'.repeat(64)},hash,opt),'hash');
 reject(()=>c.validate({...fixture,approved:true},hash,opt),'approval');
 reject(()=>c.validate({...fixture,page:2},hash,opt),'page');
 reject(()=>c.options('01','eng'),'noncanonical page');
 reject(()=>c.options('1','--help'),'language');
 const fixed=checks;
 for(let i=0;i<cycles;i++){
  const x=i%2199,y=Math.floor(i/2199)%2199;
  const word={...fixture.words[0],box_px:[x,y,x+1,y+1],confidence:i%101};
  ok(c.validate({...fixture,words:[word]},hash,opt).words[0].box_px[0]===x,'valid coordinates');
  reject(()=>c.validate({...fixture,words:[{...word,box_px:[x,y,2201,y+1]}]},hash,opt),'outside');
 }
 return {cycles,checks,fixed,failures:0,scope:'contrato sintético OCR, não execução de Tesseract'};
}
module.exports=run;
if(require.main===module)console.log(JSON.stringify(run(require('../src/ocr-contract.cjs')),null,2));
