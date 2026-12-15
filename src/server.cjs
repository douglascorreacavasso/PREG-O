'use strict';
const http=require('node:http'),crypto=require('node:crypto'),path=require('node:path'),fs=require('node:fs');
const {PORTS,VERSION,ApiError,makeRouter}=require('./routes.cjs');
const core=require('./pregao-core.cjs');
const MAX=256*1024, RESPONSE_MAX=4*1024*1024;
function validToken(token){return typeof token==='string'&&/^[a-f0-9]{64}$/.test(token)}
function authorized(header,token){if(typeof header!=='string'||!/^Bearer [a-f0-9]{64}$/.test(header))return false;return crypto.timingSafeEqual(Buffer.from(header),Buffer.from('Bearer '+token))}
function readBody(req,limit,binary=false){
 return new Promise((resolve,reject)=>{
   let size=0,chunks=[],done=false;
   req.on('data',chunk=>{if(done)return;size+=chunk.length;if(size>limit){done=true;chunks=[];reject(new ApiError(413,'corpo muito grande'));req.resume()}else chunks.push(chunk)});
   req.on('end',()=>{if(!done){done=true;resolve(binary?Buffer.concat(chunks):Buffer.concat(chunks).toString('utf8'))}});
   req.on('error',()=>{if(!done){done=true;reject(new ApiError(400,'leitura interrompida'))}});
   req.on('aborted',()=>{if(!done){done=true;reject(new ApiError(400,'requisição interrompida'))}});
 });
}
function makePeer(token,ports=PORTS){
 return async(role,route,data)=>{
   if(!Object.hasOwn(ports,role)||!route.startsWith('/v1/'))throw new ApiError(503,'destino inválido');
   try{
     const r=await fetch('http://127.0.0.1:'+ports[role]+route,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(4000),redirect:'error'});
     if(!r.ok||!r.body)throw Error('resposta inválida');
     let size=0;const chunks=[];for await(const chunk of r.body){size+=chunk.byteLength;if(size>RESPONSE_MAX)throw Error('resposta excessiva');chunks.push(Buffer.from(chunk))}
     const v=JSON.parse(Buffer.concat(chunks).toString('utf8'));
     if(v.api_version!==VERSION||v.service!==role||!Object.hasOwn(v,'data'))throw Error('contrato incompatível');
     return v.data;
   }catch(e){throw new ApiError(503,'serviço dependente indisponível: '+role)}
 };
}
function createServer(role,{token,store,peer,port=PORTS[role],uiToken=null,lentePort=PORTS.lente}){
 if(!validToken(token))throw Error('PREGAO_TOKEN deve conter 64 caracteres hexadecimais');
 const call=peer||makePeer(token),dispatch=makeRouter(role,{core,store,peer:call});
 const uiEnabled=role==='plenario'&&validToken(uiToken)&&uiToken!==token;
 const assets={'/ui/':['index.html','text/html; charset=utf-8'],'/ui/app.js':['app.js','text/javascript; charset=utf-8'],'/ui/style.css':['style.css','text/css; charset=utf-8'],'/ui/financial-chart.js':['financial-chart.js','text/javascript; charset=utf-8'],'/ui/pdf-review.js':['pdf-review.js','text/javascript; charset=utf-8'],'/ui/review-library.js':['review-library.js','text/javascript; charset=utf-8'],'/ui/extraction-compare.js':['extraction-compare.js','text/javascript; charset=utf-8']};
 let demoBusy=false,pdfBusy=false;
 const server=http.createServer({requestTimeout:8000,headersTimeout:5000,maxHeaderSize:8192},async(req,res)=>{
   const send=(status,data)=>{if(res.destroyed||res.writableEnded)return;const json=JSON.stringify(data);res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(json)};
   try{
     if(req.headers.host!=='127.0.0.1:'+server.address().port)throw new ApiError(403,'host não permitido');
     if(uiEnabled&&req.method==='GET'&&Object.hasOwn(assets,req.url)){
       const [file,type]=assets[req.url];const bytes=fs.readFileSync(path.join(__dirname,'..','UI',file));
       res.writeHead(200,{'content-type':type,'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"});
       return res.end(bytes);
     }
     if(uiEnabled&&req.method==='POST'&&req.url==='/ui/pdf/ocr'){
       if(req.headers.origin!=='http://127.0.0.1:'+server.address().port)throw new ApiError(403,'origem inválida');
       if(!authorized(req.headers.authorization,uiToken))throw new ApiError(401,'sessão de interface inválida');
       const pdf=require('./pdf-http.cjs'),ocr=require('./ocr-http.cjs');pdf.contentType(req);const opt=ocr.options(req);
       if(pdfBusy)throw new ApiError(429,'leitura em andamento');
       pdfBusy=true;req.setTimeout(195000);
       try{const bytes=await readBody(req,pdf.MAX_BYTES,true);return send(200,await ocr.forward(bytes,token,lentePort,opt))}
       finally{pdfBusy=false;req.setTimeout(10000)}
     }
     if(uiEnabled&&req.method==='POST'&&req.url==='/ui/pdf'){
       if(req.headers.origin!=='http://127.0.0.1:'+server.address().port)throw new ApiError(403,'origem inválida');
       if(!authorized(req.headers.authorization,uiToken))throw new ApiError(401,'sessão de interface inválida');
       const pdf=require('./pdf-http.cjs');pdf.contentType(req);
       if(pdfBusy)throw new ApiError(429,'leitura em andamento');
       pdfBusy=true;req.setTimeout(45000);
       try{const bytes=await readBody(req,pdf.MAX_BYTES,true);return send(200,await pdf.forward(bytes,token,lentePort))}
       finally{pdfBusy=false;req.setTimeout(10000)}
     }
     if(uiEnabled&&req.method==='POST'&&req.url==='/ui/demo'){
       if(req.headers.origin!=='http://127.0.0.1:'+server.address().port)throw new ApiError(403,'origem inválida');
       if(!authorized(req.headers.authorization,uiToken))throw new ApiError(401,'sessão de interface inválida');
       if((req.headers['content-type']||'').split(';')[0].trim().toLowerCase()!=='application/json')throw new ApiError(415,'JSON obrigatório');
       if(Number(req.headers['content-length'])>4096)throw new ApiError(413,'corpo muito grande');
       let data;try{data=JSON.parse(await readBody(req,4096))}catch(e){if(e instanceof ApiError)throw e;throw new ApiError(400,'JSON inválido')}
       if(demoBusy)throw new ApiError(429,'estudo em andamento');
       demoBusy=true;try{const result=await require('./demo.cjs').runDemo(call,data);return send(200,result)}finally{demoBusy=false}
     }
     if(req.headers.origin)throw new ApiError(403,'origem de navegador não permitida');
     if(!authorized(req.headers.authorization,token))throw new ApiError(401,'não autorizado');
     if(role==='lente'&&req.method==='POST'&&req.url==='/v1/pdf/ocr'){
       const pdf=require('./pdf-http.cjs'),ocr=require('./ocr-http.cjs');pdf.contentType(req);const opt=ocr.options(req);
       if(pdfBusy)throw new ApiError(429,'leitura em andamento');
       pdfBusy=true;req.setTimeout(195000);
       try{const bytes=await readBody(req,pdf.MAX_BYTES,true);return send(200,{api_version:VERSION,service:role,data:await ocr.extract(bytes,opt)})}
       finally{pdfBusy=false;req.setTimeout(10000)}
     }
     if(role==='lente'&&req.method==='POST'&&req.url==='/v1/pdf/extract'){
       const pdf=require('./pdf-http.cjs');pdf.contentType(req);
       if(pdfBusy)throw new ApiError(429,'leitura em andamento');
       pdfBusy=true;req.setTimeout(45000);
       try{
         const bytes=await readBody(req,pdf.MAX_BYTES,true);
         let result;try{result=await require('./lente-pdf.cjs').extractBytes(bytes)}
         catch(e){throw new ApiError(e instanceof TypeError?400:e.code==='PDF_DEPENDENCY'?503:422,e.code==='PDF_DEPENDENCY'?e.message:'PDF inválido, criptografado ou acima dos limites de leitura')}
         return send(200,{api_version:VERSION,service:role,data:result});
       }finally{pdfBusy=false;req.setTimeout(10000)}
     }
     let data={};
     if(req.method==='POST'){
       if(Number(req.headers['content-length'])>MAX)throw new ApiError(413,'corpo muito grande');
       if((req.headers['content-type']||'').split(';')[0].trim().toLowerCase()!=='application/json')throw new ApiError(415,'JSON obrigatório');
       try{data=JSON.parse(await readBody(req,MAX))}catch(e){if(e instanceof ApiError)throw e;throw new ApiError(400,'JSON inválido')}
     }
     const result=await dispatch(req.method,req.url,data);
     send(200,result);
   }catch(e){const status=e instanceof ApiError?e.status:e instanceof TypeError?400:500;send(status,{api_version:VERSION,service:role,error:status===500?'falha interna':e.message})}
 });
 server.maxConnections=32;
 server.setTimeout(10000,s=>s.destroy());
 return {server,listen:()=>new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.removeListener('error',reject);resolve(server.address().port)})}),close:()=>new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()))};
}
if(require.main===module){
 const role=process.argv[2],token=process.env.PREGAO_TOKEN;
 if(!Object.hasOwn(PORTS,role)||!validToken(token)){console.error('Informe serviço válido e PREGAO_TOKEN');process.exit(2)}
 let store;
 if(['atalaia','sentinela'].includes(role)){
   const dir=process.env.PREGAO_DATA_DIR;if(!dir){console.error('PREGAO_DATA_DIR obrigatório');process.exit(2)}
   fs.mkdirSync(dir,{recursive:true,mode:0o700});
   const storage=require('./storage.cjs');store=(role==='atalaia'?storage.openAtalaia:storage.openSentinela)(path.join(dir,role+'.sqlite'));
 }
 const app=createServer(role,{token,store,uiToken:process.env.PREGAO_UI_TOKEN||null});
 app.listen().then(p=>console.log(role+' em 127.0.0.1:'+p)).catch(e=>{console.error(e.message);store?.close();process.exitCode=1});
 let stopping=false;const stop=async()=>{if(stopping)return;stopping=true;try{await app.close()}finally{store?.close()}};
 process.on('SIGINT',stop);process.on('SIGTERM',stop);
 if(process.send){process.on('message',m=>{if(m==='shutdown')stop().finally(()=>process.disconnect?.())});process.on('disconnect',stop)}
}
module.exports={createServer,makePeer};
