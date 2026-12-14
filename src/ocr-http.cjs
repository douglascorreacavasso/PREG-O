'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{createHash}=require('node:crypto'),{execFile}=require('node:child_process');
const run=require('node:util').promisify(execFile);
const {ApiError,VERSION}=require('./routes.cjs'),{MAX_BYTES}=require('./lente-pdf.cjs'),contract=require('./ocr-contract.cjs');
const MAX_RESPONSE=8*1024*1024;
const reconstruct=require('./ocr-tables.cjs').reconstruct;
const digest=b=>createHash('sha256').update(b).digest('hex');
function verifyPreview(r){
 const p=r.preview;
 if(!p||p.mime!=='image/jpeg'||typeof p.base64!=='string'||p.base64.length>2796204||!Number.isInteger(p.bytes)||p.bytes<4||p.bytes>2*1024*1024)throw Error('prévia inválida');
 const b=Buffer.from(p.base64,'base64');
 if(b.length!==p.bytes||b.toString('base64')!==p.base64||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217||digest(b)!==p.sha256)throw Error('integridade da prévia divergente');
 return r;
}
function options(req){try{return contract.options(req.headers['x-pregao-page'],req.headers['x-pregao-language'])}catch(e){throw new ApiError(400,e.message)}}
async function extract(bytes,opt){
 if(!Buffer.isBuffer(bytes)||bytes.length>MAX_BYTES||bytes.subarray(0,5).toString('ascii')!=='%PDF-')throw new ApiError(400,'PDF inválido.');
 if(!process.env.PREGAO_OCROTA_DIR)throw new ApiError(503,'Configure PREGAO_OCROTA_DIR e as dependências locais do OCROTA.');
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'pregao-ocr-http-'));
 try{
  const file=path.join(dir,'document.pdf');await fs.writeFile(file,bytes,{mode:0o600});
  let out;
  try{out=await run(process.env.PREGAO_PYTHON||'python',[path.join(__dirname,'lente_ocrota.py'),file,'--page',String(opt.page),'--lang',opt.lang,'--ocrota-dir',path.resolve(process.env.PREGAO_OCROTA_DIR),'--preview'],{timeout:175000,maxBuffer:MAX_RESPONSE,killSignal:'SIGKILL',windowsHide:true,env:{...process.env,TMPDIR:dir,TEMP:dir,TMP:dir}})}
  catch(e){throw new ApiError(e.code==='ENOENT'?503:422,e.code==='ENOENT'?'Python local indisponível.':'OCR não concluído. Confira página, versão OCROTA, Python, Poppler e idiomas do Tesseract.')}
  try{const result=verifyPreview(contract.validate(JSON.parse(out.stdout),digest(bytes),opt));return {...result,row_candidates:reconstruct(result)}}catch{throw new ApiError(503,'Resposta OCR incompatível.')}
 }finally{await fs.rm(dir,{recursive:true,force:true})}
}
async function forward(bytes,token,port,opt){
 try{
  const r=await fetch('http://127.0.0.1:'+port+'/v1/pdf/ocr',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/pdf','x-pregao-page':String(opt.page),'x-pregao-language':opt.lang},body:bytes,signal:AbortSignal.timeout(185000),redirect:'error'});
  if(!r.body)throw Error('resposta ausente');
  let size=0;const chunks=[];for await(const c of r.body){size+=c.byteLength;if(size>MAX_RESPONSE)throw Error('resposta excessiva');chunks.push(Buffer.from(c))}
  const v=JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if(v.api_version!==VERSION||v.service!=='lente')throw Error('contrato incompatível');
  if(!r.ok)throw new ApiError([400,413,415,422,429,503].includes(r.status)?r.status:503,typeof v.error==='string'?v.error.slice(0,250):'Lente indisponível');
  const result=verifyPreview(contract.validate(v.data,digest(bytes),opt));
  const rows=reconstruct(result);if(JSON.stringify(rows)!==JSON.stringify(result.row_candidates))throw Error('linhas OCR divergentes');return result;
 }catch(e){if(e instanceof ApiError)throw e;throw new ApiError(503,'OCR indisponível ou resposta incompatível.')}
}
module.exports={options,extract,forward,verifyPreview};
