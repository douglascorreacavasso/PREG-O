'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {extract}=require('../src/lente-pdf.cjs');
// PDF genuíno mínimo, gerado em tempo de teste: duas páginas com texto e uma vazia.
function pdf(){
 const stream=s=>'<< /Length '+Buffer.byteLength(s)+' >>\nstream\n'+s+'\nendstream';
 const page=n=>'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents '+n+' 0 R >>';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [4 0 R 6 0 R 8 0 R] /Count 3 >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',page(5),stream('BT /F1 12 Tf 50 700 Td (Receita 1000) Tj ET'),page(7),stream(''),page(9),stream('BT /F1 12 Tf 50 700 Td (Lucro 100) Tj ET')];
 let s='%PDF-1.4\n',offsets=[0];objects.forEach((obj,i)=>{offsets.push(Buffer.byteLength(s));s+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});
 const xref=Buffer.byteLength(s);s+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return Buffer.from(s);
}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pregao-pdf-test-'));
try{
 const p=path.join(dir,'- exemplo de balanco.pdf'),bytes=pdf();fs.writeFileSync(p,bytes);
 const r=extract(p);assert.equal(r.page_count,3);assert.equal(r.sha256,crypto.createHash('sha256').update(bytes).digest('hex'));assert.match(r.pages[0].text,/Receita 1000/);assert.equal(r.pages[1].status,'sem_texto_extraivel');assert.match(r.pages[2].text,/Lucro 100/);assert.ok(r.pages.every(x=>x.requires_review));assert.equal(r.approved,false);assert.equal(r.ocr_performed,false);assert.deepEqual(extract(p),r);
 const bad=path.join(dir,'bad.pdf');fs.writeFileSync(bad,'not a PDF');assert.throws(()=>extract(bad),/PDF inválido/);fs.writeFileSync(bad,'%PDF-1.4\ninvalid');assert.throws(()=>extract(bad));assert.throws(()=>extract(dir));
 console.log('Lente PDF: 12 verificações reais aprovadas (Poppler, 3 páginas, hash, erros e repetição)');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
