'use strict';
// Canal binário fixo entre Plenário e Lente. Nunca aceita caminhos ou URLs do usuário.
const {ApiError,VERSION}=require('./routes.cjs');
const {MAX_BYTES}=require('./lente-pdf.cjs');
const MAX_RESPONSE=8*1024*1024;
const {createHash}=require('node:crypto');
function validateResult(data){
 if(!data||data.schema!=='pregao-lente-pdf-v1'||!(/^[a-f0-9]{64}$/.test(data.sha256))||data.document_id!=='sha256:'+data.sha256||data.requires_review!==true||data.approved!==false||data.real_money!==false||data.ocr_performed!==false||!Array.isArray(data.pages)||data.page_count!==data.pages.length||data.pages.length<1||data.pages.length>30||!data.pages.every((p,i)=>p.page===i+1&&typeof p.text==='string'&&p.requires_review===true&&p.status===(p.text.trim()?'texto_extraido':'sem_texto_extraivel')))throw new ApiError(503,'resposta documental incompatível');
 const expected=require('./pdf-tables.cjs').candidates(data.pages);
 if(JSON.stringify(expected)!==JSON.stringify(data.tables))throw new ApiError(503,'candidatos tabulares incompatíveis');
 return data;
}
async function forward(bytes,token,port){
 try{
  const r=await fetch('http://127.0.0.1:'+port+'/v1/pdf/extract',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/pdf'},body:bytes,signal:AbortSignal.timeout(38000),redirect:'error'});
  if(!r.body)throw Error('resposta ausente');
  let size=0;const chunks=[];for await(const chunk of r.body){size+=chunk.byteLength;if(size>MAX_RESPONSE)throw Error('resposta excessiva');chunks.push(Buffer.from(chunk))}
  const v=JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if(v.api_version!==VERSION||v.service!=='lente')throw Error('contrato incompatível');
  if(!r.ok)throw new ApiError([400,413,415,422,429,503].includes(r.status)?r.status:503,typeof v.error==='string'?v.error.slice(0,250):'Lente indisponível');
  const result=validateResult(v.data);
  if(result.sha256!==createHash('sha256').update(bytes).digest('hex'))throw new ApiError(503,'hash do PDF divergente');
  return result;
 }catch(e){if(e instanceof ApiError)throw e;throw new ApiError(503,'Lente indisponível ou tempo de leitura excedido')}
}
function contentType(req){
 if((req.headers['content-type']||'').split(';')[0].trim().toLowerCase()!=='application/pdf')throw new ApiError(415,'PDF obrigatório');
 if(Number(req.headers['content-length'])>MAX_BYTES)throw new ApiError(413,'PDF acima de 10 MiB');
}
module.exports={forward,validateResult,contentType,MAX_BYTES};
