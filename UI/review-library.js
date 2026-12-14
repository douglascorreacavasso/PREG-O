'use strict';
(function(root){
 const MAX_BYTES=12*1024*1024,MAX_TOTAL=64*1024*1024,MAX_RECORDS=100,MAX_PER_DOCUMENT=10;
 function check(ok,msg){if(!ok)throw Error(msg)}
 function sha(s){return typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)}
 function prepare(snapshot,title){
  check(snapshot?.schema==='pregao-pdf-review-v1'&&sha(snapshot.document_sha256)&&snapshot.approved===false&&snapshot.real_money===false&&snapshot.requires_review===true,'Revisão incompatível.');
  check(typeof title==='string'&&title.trim().length>0&&title.length<=120&&!/[\x00-\x1f\x7f]/.test(title),'Informe um nome de até 120 caracteres.');
  check(Array.isArray(snapshot.cells)&&snapshot.cells.length===snapshot.total_cells&&snapshot.cells.length<=3600&&Number.isInteger(snapshot.reviewed_cells)&&snapshot.reviewed_cells>0&&snapshot.reviewed_cells<=snapshot.total_cells&&snapshot.pending_cells===snapshot.total_cells-snapshot.reviewed_cells,'Revisão vazia ou incompatível.');
  const body=JSON.stringify(snapshot),bytes=new TextEncoder().encode(body).length;
  check(bytes<=MAX_BYTES,'Revisão acima de 12 MiB.');
  return {body,bytes,document_sha256:snapshot.document_sha256,title:title.trim(),reviewed_cells:snapshot.reviewed_cells,total_cells:snapshot.total_cells};
 }
 function capacity(records,next){
  check(records.length<MAX_RECORDS,'Biblioteca cheia (100 versões). Exclua uma versão conscientemente.');
  check(records.filter(r=>r.document_sha256===next.document_sha256).length<MAX_PER_DOCUMENT,'Limite de 10 versões deste PDF. Exclua uma versão conscientemente.');
  check(records.reduce((s,r)=>s+r.bytes,0)+next.bytes<=MAX_TOTAL,'Biblioteca acima de 64 MiB. Exporte e exclua versões antes de salvar.');
 }
 function open(idb,name){
  return new Promise((resolve,reject)=>{
   if(!idb){reject(Error('Armazenamento local indisponível neste navegador.'));return}
   const req=idb.open(name,1);let blocked=false;
   req.onupgradeneeded=()=>{const db=req.result;db.createObjectStore('meta',{keyPath:'id',autoIncrement:true});db.createObjectStore('data')};
   req.onerror=()=>reject(req.error||Error('Não foi possível abrir a biblioteca.'));
   req.onblocked=()=>{blocked=true;reject(Error('Biblioteca bloqueada por outra janela.'))};
   req.onsuccess=()=>{const db=req.result;if(blocked){db.close();return}db.onversionchange=()=>db.close();resolve(db)};
  });
 }
 async function using(idb,name,mode,work){
  const db=await open(idb,name);
  try{return await new Promise((resolve,reject)=>{
   const tx=db.transaction(['meta','data'],mode),m=tx.objectStore('meta'),d=tx.objectStore('data');
   let value,reason;
   const fail=e=>{reason=e;try{tx.abort()}catch{}};
   tx.oncomplete=()=>resolve(value);
   tx.onabort=()=>reject(reason||tx.error||Error('Operação cancelada.'));
   const set=v=>{value=v};
   try{work(m,d,set,fail)}catch(e){fail(e)}
  })}finally{db.close()}
 }
 function library(idb=root.indexedDB,name='pregao-review-library-v1'){
  const run=(mode,work)=>using(idb,name,mode,work);
  const idCheck=id=>check(Number.isSafeInteger(id)&&id>0,'Versão inválida.');
  return {
   list:()=>run('readonly',(m,d,set)=>{const q=m.getAll();q.onsuccess=()=>set(q.result.sort((a,b)=>b.id-a.id))}),
   async save(snapshot,title){
    const {body,...meta}=prepare(snapshot,title);meta.saved_at=new Date().toISOString();
    return run('readwrite',(m,d,set,fail)=>{
     const all=m.getAll();all.onsuccess=()=>{
      try{capacity(all.result,meta);const add=m.add(meta);add.onsuccess=()=>{const id=add.result;d.add(body,id);set({...meta,id})}}catch(e){fail(e)}
     };
    });
   },
   async get(id){idCheck(id);return run('readonly',(m,d,set,fail)=>{
    const a=m.get(id);a.onsuccess=()=>{
     if(!a.result){fail(Error('Versão não encontrada.'));return}
     const b=d.get(id);b.onsuccess=()=>{try{
      check(typeof b.result==='string','Conteúdo ausente.');
      const snapshot=JSON.parse(b.result),p=prepare(snapshot,a.result.title);
      check(p.bytes===a.result.bytes&&p.document_sha256===a.result.document_sha256&&p.reviewed_cells===a.result.reviewed_cells&&p.total_cells===a.result.total_cells,'Metadados divergentes.');
      set({meta:a.result,snapshot});
     }catch(e){fail(e)}};
    };
   })},
   async remove(id){idCheck(id);return run('readwrite',(m,d,set,fail)=>{const q=m.get(id);q.onsuccess=()=>{if(!q.result){fail(Error('Versão não encontrada.'));return}m.delete(id);d.delete(id);set(true)}})}
  };
 }
 const api={library,prepare,capacity};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PregaoReviewLibrary=api;
})(typeof globalThis!=='undefined'?globalThis:this);
