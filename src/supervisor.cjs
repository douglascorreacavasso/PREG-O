'use strict';
// Iniciador experimental, sem navegador, sem dinheiro real.
const {fork}=require('node:child_process'),{randomBytes}=require('node:crypto');
const path=require('node:path'),fs=require('node:fs');
const {PORTS,VERSION}=require('./routes.cjs');
const ORDER=['sentinela','atalaia','plenario','provador','lente'];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function healthy(role,token){
 try{
  const r=await fetch('http://127.0.0.1:'+PORTS[role]+'/health',{headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(500),redirect:'error'});
  if(!r.ok)return false;const x=await r.json();
  return x.api_version===VERSION&&x.service===role&&x.data?.status==='online'&&x.data?.real_money===false;
 }catch{return false}
}
async function startStack({dataDir,log=console.log,onFailure=()=>{}}={}){
 if(typeof dataDir!=='string'||!dataDir.trim())throw Error('diretório obrigatório');
 // Nenhuma chave gravada em arquivo, log ou argumento de linha de comando.
 fs.mkdirSync(dataDir,{recursive:true,mode:0o700});
 const token=randomBytes(32).toString('hex'),uiToken=randomBytes(32).toString('hex'),children=new Map();
 let stopping=false,stopPromise=null,failure=null,timer=null,checking=false;
 function stop(){
  if(stopPromise)return stopPromise;
  stopping=true;clearInterval(timer);
  stopPromise=(async()=>{
   for(const [role,c] of [...children].reverse()){
    if(c.exitCode!==null||c.signalCode!==null)continue;
    const exited=new Promise(resolve=>{c.once('exit',resolve);c.once('error',resolve)});
    try{if(c.connected)c.send('shutdown',()=>{});else c.kill()}catch{c.kill()}
    let ended=await Promise.race([exited.then(()=>true),sleep(1800).then(()=>false)]);
    if(!ended){try{c.kill('SIGKILL')}catch{}await Promise.race([exited,sleep(1800)])}
    log(role+': encerramento solicitado');
   }
  })();return stopPromise;
 }
 function fail(role,reason){
  if(stopping||failure)return;
  failure=new Error(role+': '+reason);log(failure.message);
  void stop().then(()=>onFailure(failure));
 }
 try{
  for(const role of ORDER){
   if(stopping)throw failure||Error('inicialização cancelada');
   const child=fork(path.join(__dirname,'server.cjs'),[role],{env:{...process.env,PREGAO_TOKEN:token,PREGAO_UI_TOKEN:role==='plenario'?uiToken:'',PREGAO_DATA_DIR:path.resolve(dataDir)},stdio:['ignore','inherit','inherit','ipc']});
   children.set(role,child);
   child.on('error',e=>fail(role,e.code||'falha do processo'));
   child.once('exit',(code,signal)=>fail(role,'processo encerrou ('+(signal||code)+')'));
   const until=Date.now()+10000;let ready=false;
   while(!stopping&&Date.now()<until){if(await healthy(role,token)){ready=true;break}await sleep(150)}
   if(!ready||stopping)throw failure||Error(role+': inicialização não confirmada');
   log(role+': online');
  }
  // Fail closed em caso de processo travado, sem reinícios automáticos ilimitados.
  timer=setInterval(async()=>{
   if(stopping||checking)return;checking=true;
   try{for(const role of ORDER){if(stopping)break;if(!await healthy(role,token)){fail(role,'health indisponível');break}}}finally{checking=false}
  },3000);
  return {token,uiUrl:'http://127.0.0.1:'+PORTS.plenario+'/ui/#'+uiToken,children,stop,get failure(){return failure}};
 }catch(e){await stop();throw e}
}
if(require.main===module){
 const os=require('node:os');const dir=process.env.PREGAO_DATA_DIR||path.join(os.homedir(),'.pregao','data');
 let stack,interrupted=false;
 function interrupt(){interrupted=true;if(stack)void stack.stop()}
 process.on('SIGINT',interrupt);process.on('SIGTERM',interrupt);
 startStack({dataDir:dir,onFailure:()=>{process.exitCode=1}}).then(s=>{stack=s;if(interrupted)return s.stop();console.log('PREGÃO experimental: cinco serviços iniciados. Ctrl+C encerra. Sem dinheiro real.');console.log('Painel local de desenvolvimento (link privado desta sessão): '+s.uiUrl)}).catch(e=>{console.error(e.message);process.exitCode=1});
}
module.exports={startStack,healthy,ORDER};
