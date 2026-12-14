'use strict';
// Pure contract: OCR evidence never becomes financial data.
const COMMIT='3199d908faea114f4d661224f3417d84523038f3',BLOB='6dddd281bf35326f5acbc843ad920f5780df68fe';
function check(b,m){if(!b)throw new TypeError(m)}
function options(page,lang){
 check(typeof page==='string'&&/^(?:[1-9]|[12][0-9]|30)$/.test(page)&&['por','eng','por+eng'].includes(lang),'Página ou idioma inválido.');
 return {page:Number(page),lang};
}
function validate(r,hash,opt){
 check(r&&r.schema==='pregao-ocrota-page-v1'&&typeof hash==='string'&&/^[a-f0-9]{64}$/.test(hash)&&r.document_sha256===hash&&r.page===opt.page&&r.language===opt.lang&&r.ocrota_commit===COMMIT&&r.ocrota_module_blob===BLOB,'Identidade OCR divergente.');
 check(r.approved===false&&r.real_money===false&&r.requires_review===true&&r.ocr_performed===true,'Estado OCR incompatível.');
 check(Number.isInteger(r.page_count)&&r.page_count>=r.page&&r.page_count<=30&&Array.isArray(r.raster_size_px)&&r.raster_size_px.length===2&&r.raster_size_px.every(x=>Number.isInteger(x)&&x>0&&x<=2200),'Dimensões OCR inválidas.');
 const [w,h]=r.raster_size_px;
 check(Array.isArray(r.words)&&r.words.length<=5000&&r.status===(r.words.length?'texto_ocr_nao_revisado':'sem_palavras_reconhecidas'),'Palavras OCR inválidas.');
 for(const a of r.words){
  check(a&&typeof a.text==='string'&&a.text.trim()&&a.text.length<=1024&&typeof a.confidence==='number'&&Number.isFinite(a.confidence)&&a.confidence>=0&&a.confidence<=100&&a.requires_review===true&&Array.isArray(a.box_px)&&a.box_px.length===4&&a.box_px.every(Number.isInteger),'Palavra OCR inválida.');
  const [x,y,X,Y]=a.box_px;check(x>=0&&y>=0&&X>x&&Y>y&&X<=w&&Y<=h,'Caixa OCR fora da página.');
 }
 return r;
}
module.exports={options,validate,COMMIT,BLOB};
