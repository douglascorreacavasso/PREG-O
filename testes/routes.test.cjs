'use strict';
async function run(core,api,cycles=100000){
 let checks=0;function ok(v,msg){checks++;if(!v)throw Error(msg)}
 async function rejects(f,status){let result;try{await f()}catch(e){result=e.status}ok(result===status,'status esperado '+status+' obtido '+result)}
 const routes={};const peer=async(role,p,b)=>(await routes[role]('POST',p,b)).data;
 const rows=[];const store={put:b=>{rows.push(b);return true},revisions:()=>rows,query:()=>rows};
 for(const role of Object.keys(api.PORTS))routes[role]=api.makeRouter(role,{core,store,peer});
 const date=(d,h)=>new Date(Date.UTC(2026,0,d,h)).toISOString();
 for(let d=1;d<=8;d++){const p=100+d;await routes.atalaia('POST','/v1/bars/put',{instrument:'FICT3',source:'fixture',license:'synthetic',open_at:date(d,10),close_at:date(d,17),known_at:date(d,17),collected_at:date(d,17),open:p,high:p+2,low:p-2,close:p+1,volume:100,synthetic:true})}
 const cfg={instrument:'FICT3',source:'fixture',as_of:date(9,0),period:3,initial_cash:10000};
 const r=await routes.plenario('POST','/v1/study',cfg);
 ok(r.data.proof.trades.length>0&&!r.data.approved&&!r.data.real_money,'estudo via dependências');
 await rejects(()=>routes.plenario('POST','/v1/study',{...cfg,approved:true}),400);
 await rejects(()=>routes.atalaia('POST','/v1/bars/put',{...rows[0],synthetic:false}),400);
 await rejects(()=>routes.lente('POST','/v1/evidence',{text:'a'.repeat(65537)}),400);
 const outage=api.makeRouter('provador',{core,peer:async()=>{throw new api.ApiError(503,'offline')}});
 await rejects(()=>outage('POST','/v1/simulate',cfg),503);
 const fixed=checks;const names=Object.keys(routes);
 for(let i=0;i<cycles;i++){
   const role=names[i%names.length];
   const v=await routes[role]('GET','/health',{});
   ok(v.service===role&&v.api_version===1&&!v.data.real_money,'health');
   await rejects(()=>routes[role]('POST','/v1/invalid-'+i,{}),404);
 }
 return {cycles,checks,fixed,failures:0,scope:'roteamento puro, dependências em memória; sem sockets ou SQLite'};
}
module.exports=run;
if(require.main===module)run(require('../src/pregao-core.cjs'),require('../src/routes.cjs')).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e);process.exitCode=1});
