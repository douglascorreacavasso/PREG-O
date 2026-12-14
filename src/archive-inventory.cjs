'use strict';
// Inventário conservador de ZIP clássico. Nunca extrai nem executa conteúdo.
const MAX_BYTES=100*1024*1024,MAX_ENTRIES=20000,MAX_TOTAL=1024*1024*1024;
function scan(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<22||bytes.length>MAX_BYTES)throw Error('tamanho inválido');
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=p=>d.getUint16(p,true),u32=p=>d.getUint32(p,true);
 let end=bytes.length-22;
 for(;end>=Math.max(0,bytes.length-65557);end--)if(u32(end)===0x06054b50&&end+22+u16(end+20)===bytes.length)break;
 if(end<Math.max(0,bytes.length-65557))throw Error('EOCD ausente');
 const count=u16(end+10),start=u32(end+16),size=u32(end+12);
 if(u16(end+4)||u16(end+6)||u16(end+8)!==count||count>MAX_ENTRIES||count===65535||start+size!==end)throw Error('ZIP multidisco, ZIP64 ou diretório inconsistente');
 let p=start,total=0;const members=[],warnings=[],seen=new Set();
 for(let i=0;i<count;i++){
  if(p+46>end||u32(p)!==0x02014b50)throw Error('diretório inválido');
  const flags=u16(p+8),method=u16(p+10),compressed=u32(p+20),expanded=u32(p+24),n=u16(p+28),extra=u16(p+30),comment=u16(p+32),attr=u32(p+38),local=u32(p+42);
  const next=p+46+n+extra+comment;
  if(!n||next>end||local+30>start||u32(local)!==0x04034b50||compressed===0xffffffff||expanded===0xffffffff)throw Error('entrada inválida ou ZIP64');
  const raw=bytes.subarray(p+46,p+46+n);
  let name;if(raw.every(x=>x<128))name=String.fromCharCode(...raw);
  else if(typeof TextDecoder!=='undefined'&&(flags&2048))name=new TextDecoder('utf-8',{fatal:true}).decode(raw);
  else {name=Array.from(raw,x=>x<128?String.fromCharCode(x):'%'+x.toString(16).padStart(2,'0')).join('');warnings.push('nome não ASCII requer revisão')}
  const normalized=name.replace(/\\/g,'/'),parts=normalized.split('/'),key=normalized.replace(/\/$/,'').toLowerCase();
  if(/^[\\/]|^[A-Za-z]:|:|[\x00-\x1f]/.test(name)||parts.some(x=>x==='..'||x==='.')||parts.slice(0,-1).includes(''))warnings.push('caminho inseguro: '+name);
  if(seen.has(key))warnings.push('nome duplicado: '+name);seen.add(key);
  if(((attr>>>16)&0xf000)===0xa000)warnings.push('link simbólico: '+name);
  if(flags&1)warnings.push('entrada criptografada: '+name);
  if(![0,8].includes(method))warnings.push('compressão não suportada: '+name);
  if(expanded>100*1024*1024||(expanded>1024*1024&&expanded/Math.max(1,compressed)>200))warnings.push('expansão excessiva: '+name);
  const dataStart=local+30+u16(local+26)+u16(local+28);
  if(dataStart+compressed>start)throw Error('dados fora da área local');
  total+=expanded;if(total>MAX_TOTAL)throw Error('expansão total excessiva');
  members.push({name,expanded,compressed,method,license_candidate:/(^|\/)(licen[sc]e|copying|notice)([._-][^/]*)?$/i.test(normalized)});
  p=next;
 }
 if(p!==end)throw Error('tamanho do diretório divergente');
 return {member_count:count,expanded_bytes:total,license_candidates:members.filter(x=>x.license_candidate).map(x=>x.name),warnings,members,status:'quarentena_revisao_manual'};
}
module.exports={scan};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
 const root=path.resolve(__dirname,'..','ORIGEM_D_MY_AI'),report=[];
 function walk(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
  const p=path.join(dir,ent.name);
  if(ent.isSymbolicLink())continue;
  if(ent.isDirectory())walk(p);
  else if(ent.isFile()&&ent.name.toLowerCase().endsWith('.zip')){
   const rel=path.relative(path.resolve(__dirname,'..'),p).split(path.sep).join('/');
   try{if(fs.statSync(p).size>MAX_BYTES)throw Error('arquivo acima do limite');const bytes=fs.readFileSync(p);report.push({path:rel,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),...scan(bytes)})}
   catch(e){report.push({path:rel,status:'quarentena_erro',error:e.message})}
  }
 }}
 walk(root);console.log(JSON.stringify({schema:1,archives:report.length,report},null,2));
}
