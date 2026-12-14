'use strict';
const script="(async()=>{\n let n=0;const ok=(v,m)=>{if(!v)throw Error(m);n++};\n const reject=async(fn,m)=>{let failed=false;try{await fn()}catch{failed=true}ok(failed,m)};\n const d={sha256:'a'.repeat(64),tables:{schema:'pregao-table-candidates-v1',truncated:false,rows:[{page:1,line:1,label:'Receita',raw_line:'Receita  1.234',cells:[{column:10,raw:'1.234',kind:'number',pt:'1234',en:'1.234',ambiguous:true}]}]}};\n const s=PregaoPdfReview.create(d),id='1:1:10',input={mode:'pt',account:'Receita',period:'2025',unit:'BRL',currency:'BRL',scale:'1000',note:''};\n const l=PregaoReviewLibrary.library(indexedDB,'test-library');\n ok((await l.list()).length===0,'empty');\n await reject(()=>l.save(s.snapshot(),'vazia'),'empty review rejected');\n s.set(id,input);\n const a=await l.save(s.snapshot(),'primeira');\n s.set(id,{...input,mode:'en'});\n const b=await l.save(s.snapshot(),'segunda');\n ok(b.id>a.id,'version order');\n const reopened=PregaoReviewLibrary.library(indexedDB,'test-library');\n ok((await reopened.list()).length===2,'persistence after reopening DB');\n const old=await reopened.get(a.id);\n ok(PregaoPdfReview.restore(d,old.snapshot).get(id).value==='1234','old version intact');\n ok(PregaoPdfReview.restore(d,(await reopened.get(b.id)).snapshot).get(id).value==='1.234','new version');\n for(let i=0;i<8;i++)await reopened.save(s.snapshot(),'versao '+i);\n await reject(()=>reopened.save(s.snapshot(),'excesso'),'capacity enforced');\n ok((await reopened.list()).length===10,'no eviction');\n await reopened.remove(a.id);\n await reject(()=>reopened.get(a.id),'deleted unavailable');\n ok((await reopened.list()).length===9,'only one deleted');\n await reopened.save(s.snapshot(),'nova');\n ok((await reopened.list()).length===10,'capacity reused');\n await fetch('/result',{method:'POST',body:JSON.stringify({ok:true,checks:n})});\n})().catch(async e=>{await fetch('/result',{method:'POST',body:JSON.stringify({ok:false,error:String(e)})})});";

const http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pregao-browser-'));
 let browser,timer,server;
 try{
  const result=new Promise((resolve,reject)=>{
   server=http.createServer((req,res)=>{
    if(req.url==='/result'&&req.method==='POST'){let body='';req.on('data',c=>body+=c);req.on('end',()=>{res.end('ok');try{resolve(JSON.parse(body))}catch(e){reject(e)}});return}
    const assets={'/pdf-review.js':'pdf-review.js','/review-library.js':'review-library.js'};
    if(Object.hasOwn(assets,req.url)){res.writeHead(200,{'content-type':'application/javascript'});res.end(fs.readFileSync(path.join(__dirname,'..','UI',assets[req.url])));return}
    if(req.url==='/test.js'){res.writeHead(200,{'content-type':'application/javascript'});res.end(script);return}
    if(req.url==='/'){res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><script src="/pdf-review.js" defer></script><script src="/review-library.js" defer></script><script src="/test.js" defer></script>');return}
    res.writeHead(404);res.end();
   });
   timer=setTimeout(()=>reject(Error('Teste Chromium excedeu 45 segundos')),45000);
  });
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const exe=process.env.PREGAO_CHROME||'google-chrome';
  browser=spawn(exe,['--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--no-first-run','--no-default-browser-check','--user-data-dir='+dir,'http://127.0.0.1:'+server.address().port],{stdio:['ignore','ignore','pipe'],detached:process.platform!=='win32'});
  let diagnostics='';browser.stderr.on('data',b=>{diagnostics=(diagnostics+b.toString()).slice(-8000)});
  const failed=new Promise((_,reject)=>{browser.once('error',reject);browser.once('exit',code=>reject(Error('Chromium encerrou: '+code)))});
  let r;try{r=await Promise.race([result,failed])}catch(e){console.error(diagnostics);throw e}assert.equal(r.ok,true,r.error);console.log('Biblioteca IndexedDB: '+r.checks+' asserções em Chromium real.');
  }finally{
  clearTimeout(timer);
  if(browser?.pid){
   const signal=s=>{try{if(process.platform==='win32')browser.kill(s);else process.kill(-browser.pid,s)}catch(e){if(e.code!=='ESRCH')throw e}};
   // Encerra também subprocessos Chromium que ainda podem escrever no perfil.
   signal('SIGTERM');
   await new Promise(r=>{if(browser.exitCode!==null||browser.signalCode!==null)return r();const t=setTimeout(r,3000);browser.once('exit',()=>{clearTimeout(t);r()})});
   signal('SIGKILL');
  }
  if(server){server.closeAllConnections();await new Promise(r=>server.close(r))}
  await fs.promises.rm(dir,{recursive:true,force:true,maxRetries:15,retryDelay:200});
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
