'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {createServer}=require('../src/server.cjs');
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pregao-ocr-test-')),file=path.join(dir,'scan.pdf');
 let lente,plenario;
 try{
  execFileSync(process.env.PREGAO_PYTHON||'python',['-c',"from PIL import Image,ImageDraw,ImageFont; import sys; i=Image.new('RGB',(1500,900),'white'); d=ImageDraw.Draw(i); d.text((80,160),'RECEITA 1000',font=ImageFont.truetype('DejaVuSans.ttf',82),fill='black'); i.save(sys.argv[1],'PDF',resolution=150)",file]);
  const bytes=fs.readFileSync(file),token='a'.repeat(64),uiToken='b'.repeat(64);
  lente=createServer('lente',{token,port:0});const port=await lente.listen();
  plenario=createServer('plenario',{token,uiToken,lentePort:port,port:0});const origin='http://127.0.0.1:'+await plenario.listen();
  const headers={origin,authorization:'Bearer '+uiToken,'content-type':'application/pdf','x-pregao-page':'1','x-pregao-language':'eng'};
  const send=(h={})=>fetch(origin+'/ui/pdf/ocr',{method:'POST',headers:{...headers,...h},body:bytes});
  assert.equal((await send({origin:'https://example.invalid'})).status,403);
  assert.equal((await send({authorization:'Bearer '+token})).status,401);
  assert.equal((await send({'x-pregao-page':'31'})).status,400);
  assert.equal((await send({'x-pregao-language':'--help'})).status,400);
  const r=await send();assert.equal(r.status,200);const result=await r.json();
  assert.equal(result.document_sha256,createHash('sha256').update(bytes).digest('hex'));
  assert.match(result.words.map(w=>w.text).join(' '),/RECEITA\s+1000/i);
  assert.equal(result.approved,false);assert.equal(result.ocr_performed,true);
  assert.equal((await send({'x-pregao-page':'2'})).status,422);
  const preview=Buffer.from(result.preview.base64,'base64');
  assert.equal(result.preview.mime,'image/jpeg');
  assert.equal(preview.length,result.preview.bytes);
  assert.equal(createHash('sha256').update(preview).digest('hex'),result.preview.sha256);
  assert.ok(preview[0]===255&&preview[1]===216&&preview.at(-2)===255&&preview.at(-1)===217);
  assert.throws(()=>require('../src/ocr-http.cjs').verifyPreview({...result,preview:{...result.preview,sha256:'0'.repeat(64)}}),/integridade/);
  assert.equal(result.row_candidates.schema,'pregao-ocr-row-candidates-v1');
  assert.equal(result.row_candidates.approved,false);
  assert.deepEqual(result.row_candidates,require('../src/ocr-tables.cjs').reconstruct(result));
  console.log('OCR HTTP: 18 asserções, incluindo prévia e contrato de linhas candidatas.');
 }finally{if(plenario)await plenario.close();if(lente)await lente.close();fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});
