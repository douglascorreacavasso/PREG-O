'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createServer}=require('../src/server.cjs');
function pdf(){
 const stream=s=>'<< /Length '+Buffer.byteLength(s)+' >>\nstream\n'+s+'\nendstream';
 const page=n=>'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents '+n+' 0 R >>';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [4 0 R 6 0 R 8 0 R] /Count 3 >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',page(5),stream('BT /F1 12 Tf 50 700 Td (Receita 1000) Tj ET BT /F1 12 Tf 50 650 Td (Receita liquida) Tj ET BT /F1 12 Tf 280 650 Td (1.234) Tj ET BT /F1 12 Tf 400 650 Td (900,00) Tj ET'),page(7),stream(''),page(9),stream('BT /F1 12 Tf 50 700 Td (Lucro 100) Tj ET')];
 let s='%PDF-1.4\n',offsets=[0];objects.forEach((obj,i)=>{offsets.push(Buffer.byteLength(s));s+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'});
 const xref=Buffer.byteLength(s);s+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return Buffer.from(s);
}

async function main(){
 const token='a'.repeat(64),uiToken='b'.repeat(64),bytes=pdf();
 const lente=createServer('lente',{token,port:0});let plenario,checks=0;
 const equal=(a,b)=>{assert.equal(a,b);checks++};
 try{
  const port=await lente.listen();plenario=createServer('plenario',{token,uiToken,lentePort:port,port:0});
  const origin='http://127.0.0.1:'+await plenario.listen(),headers={origin,authorization:'Bearer '+uiToken,'content-type':'application/pdf'};
  const send=(body=bytes,extra={})=>fetch(origin+'/ui/pdf',{method:'POST',headers:{...headers,...extra},body});
  equal((await send(bytes,{origin:'http://example.invalid'})).status,403);
  equal((await send(bytes,{authorization:'Bearer '+token})).status,401);
  equal((await send(bytes,{'content-type':'application/json'})).status,415);
  equal((await send(Buffer.from('invalid'))).status,400);
  const response=await send();equal(response.status,200);
  const data=await response.json();equal(data.page_count,3);equal(data.sha256,crypto.createHash('sha256').update(bytes).digest('hex'));
  assert.match(data.pages[0].text,/Receita 1000/);checks++;equal(data.pages[1].status,'sem_texto_extraivel');equal(data.requires_review,true);equal(data.approved,false);const candidate=data.tables.rows.find(r=>r.label==='Receita liquida');assert.ok(candidate);checks++;equal(candidate.cells[0].ambiguous,true);equal(candidate.cells[0].pt,'1234');equal(candidate.cells[1].pt,'900');equal(data.tables.approved,false);
  equal((await fetch('http://127.0.0.1:'+port+'/v1/pdf/extract',{method:'POST',headers:{authorization:'Bearer '+uiToken,'content-type':'application/pdf'},body:bytes})).status,401);
  const health=await fetch('http://127.0.0.1:'+port+'/health',{headers:{authorization:'Bearer '+token}});equal(health.status,200);
  equal((await send(Buffer.alloc(10*1024*1024+1))).status,413);
  const retry=await send();equal(retry.status,200);assert.deepEqual(await retry.json(),data);checks++;
  console.log('Lente HTTP: '+checks+' asserções reais aprovadas');
 }finally{if(plenario)await plenario.close();await lente.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
